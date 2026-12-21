// T-MOB-03 (D-120 a): the page's side of the bridge to the iPhone app. In the app, native code
// scans or picks a document and reads it; the page never reads a file (the source scan forbids
// it) and only asks, over window.webkit.messageHandlers.native, and is told what was found. In a
// browser there is no bridge, and findBridge() is null. Every reply is checked before it is used:
// a reply that is not exactly what the app promises is an error, and nothing from it is kept.

export type RefusalCode = 'FILE_TOO_LARGE' | 'FILE_NOT_SUPPORTED' | 'FILE_UNREADABLE' | 'PDF_LOCKED' | 'TOO_MANY_PAGES' | 'NO_PAGES';

/** What was found on one page, without the words. */
export interface PageSummary {
  readonly page: number;
  readonly width: number;
  readonly height: number;
  /** "pt": PDF points. "px": pixels of a photo or a scan. */
  readonly unit: 'pt' | 'px';
  /** Where the words came from: the PDF's text layer, or text recognition on a picture. */
  readonly source: 'pdf-text' | 'vision';
  readonly words: number;
}

export interface DocumentSummary {
  readonly id: string;
  readonly name: string;
  readonly kind: 'pdf' | 'image' | 'scan';
  readonly pages: readonly PageSummary[];
  /** Why the file could not be read, or null. A refused document has no pages. */
  readonly refused: { readonly code: RefusalCode } | null;
}

export interface Word {
  readonly text: string;
  /** [x, y, width, height] in the page's unit, from the bottom-left corner of the page as displayed. */
  readonly bbox: readonly [number, number, number, number];
  readonly confidence: number;
}

export interface PageText {
  readonly page: number;
  readonly width: number;
  readonly height: number;
  readonly unit: 'pt' | 'px';
  readonly source: 'pdf-text' | 'vision';
  readonly words: readonly Word[];
}

/** One page to be read by the model in the app (T-MOB-06). The app puts the page's text where {{TEXT}} is. */
export interface ReadPageRequest {
  readonly id: string;
  readonly page: number;
  readonly system: string;
  readonly user: string;
  readonly maxTokens: number;
  /** How the page's words are written for the model (packages/reading TEXT_LAYOUT). */
  readonly layout: string;
}

const STOP_REASONS = ['end-of-text', 'end-of-answer', 'max-tokens', 'cancelled'] as const;

/** The model's answer to one page: its text, which only the reading guard may look at, and why it stopped. */
export interface ReadPageReply {
  readonly text: string;
  readonly stopReason: (typeof STOP_REASONS)[number];
}

export interface NativeBridge {
  hello(): Promise<{ platform: string; bridge: number }>;
  /** Scans a document with the camera. Rejects with DOCUMENT_SCAN_UNAVAILABLE where there is no camera. */
  scanDocument(): Promise<DocumentSummary>;
  /** Lets the user choose files. An empty list when the user chooses none. */
  pickDocuments(): Promise<DocumentSummary[]>;
  documentText(id: string, page: number): Promise<PageText>;
  /** Reads one page with the model. Rejects with the app's code (MODEL_..., DOCUMENT_...). */
  readPage(request: ReadPageRequest): Promise<ReadPageReply>;
  removeDocument(id: string): Promise<void>;
}

interface MessageHandler {
  postMessage(message: unknown): Promise<unknown>;
}

interface WebKitWindow {
  readonly webkit?: { readonly messageHandlers?: { readonly native?: MessageHandler } };
}

/** The app's message handler, or null when the page is not running inside the app. */
function messageHandler(): MessageHandler | null {
  return (window as unknown as WebKitWindow).webkit?.messageHandlers?.native ?? null;
}

/** The bridge to the app, or null in a browser. */
export function findBridge(): NativeBridge | null {
  const native = messageHandler();
  if (native === null) return null;
  return {
    async hello() {
      return parseHello(await native.postMessage({ type: 'hello' }));
    },
    async scanDocument() {
      return parseSummary(await native.postMessage({ type: 'scanDocument' }));
    },
    async pickDocuments() {
      const reply = await native.postMessage({ type: 'pickDocuments' });
      if (!Array.isArray(reply)) return bad('the documents chosen must be a list');
      return reply.map((summary: unknown) => parseSummary(summary));
    },
    async documentText(id: string, page: number) {
      return parsePageText(await native.postMessage({ type: 'documentText', id, page }));
    },
    async readPage({ id, page, system, user, maxTokens, layout }: ReadPageRequest) {
      return parseReadPage(await native.postMessage({ type: 'readPage', id, page, system, user, maxTokens, layout }));
    },
    async removeDocument(id: string) {
      const reply = await native.postMessage({ type: 'removeDocument', id });
      if (reply !== 'removed') bad('the answer to removing a document must be "removed"');
    },
  };
}

// MARK: Checking replies

const DOCUMENT_ID = /^d[1-9][0-9]*$/;
const REFUSAL_CODES: readonly RefusalCode[] = ['FILE_TOO_LARGE', 'FILE_NOT_SUPPORTED', 'FILE_UNREADABLE', 'PDF_LOCKED', 'TOO_MANY_PAGES', 'NO_PAGES'];
const KINDS = ['pdf', 'image', 'scan'] as const;
const UNITS = ['pt', 'px'] as const;
const SOURCES = ['pdf-text', 'vision'] as const;

function bad(detail: string): never {
  throw new Error(`BRIDGE_BAD_REPLY: ${detail}`);
}

type UnknownRecord = Readonly<Record<string, unknown>>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function record(value: unknown, what: string): UnknownRecord {
  if (!isRecord(value)) return bad(`${what} must be an object`);
  return value;
}

/** The object has these keys and no others. */
function hasExactly(value: UnknownRecord, keys: readonly string[], what: string): void {
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) {
    bad(`${what} has the keys ${actual.join(', ')} and not ${expected.join(', ')}`);
  }
}

function stringValue(value: unknown, what: string): string {
  if (typeof value !== 'string') return bad(`${what} must be text`);
  return value;
}

function wholeNumber(value: unknown, what: string, minimum: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < minimum) return bad(`${what} must be a whole number, at least ${minimum}`);
  return value;
}

function positiveNumber(value: unknown, what: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return bad(`${what} must be a number above 0`);
  return value;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], what: string): T {
  const found = allowed.find((candidate) => candidate === value);
  if (found === undefined) return bad(`${what} must be one of ${allowed.join(', ')}`);
  return found;
}

function documentId(value: unknown): string {
  if (typeof value !== 'string' || !DOCUMENT_ID.test(value)) return bad('a document id must be d and a number from 1');
  return value;
}

function list(value: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(value)) return bad(`${what} must be a list`);
  return value;
}

function parseHello(value: unknown): { platform: string; bridge: number } {
  const reply = record(value, 'the answer to hello');
  hasExactly(reply, ['platform', 'bridge'], 'the answer to hello');
  return { platform: stringValue(reply['platform'], 'platform'), bridge: wholeNumber(reply['bridge'], 'bridge', 0) };
}

function parsePageSummary(value: unknown): PageSummary {
  const page = record(value, 'a page summary');
  hasExactly(page, ['page', 'width', 'height', 'unit', 'source', 'words'], 'a page summary');
  return {
    page: wholeNumber(page['page'], 'page', 1),
    width: positiveNumber(page['width'], 'width'),
    height: positiveNumber(page['height'], 'height'),
    unit: oneOf(page['unit'], UNITS, 'unit'),
    source: oneOf(page['source'], SOURCES, 'source'),
    words: wholeNumber(page['words'], 'words', 0),
  };
}

/** A document's summary, checked: exactly its keys, ids and numbers in range, and names from the lists. */
export function parseSummary(value: unknown): DocumentSummary {
  const summary = record(value, 'a document summary');
  hasExactly(summary, ['id', 'name', 'kind', 'pages', 'refused'], 'a document summary');
  const refused = summary['refused'];
  let refusal: DocumentSummary['refused'] = null;
  if (refused !== null) {
    const reason = record(refused, 'refused');
    hasExactly(reason, ['code'], 'refused');
    refusal = { code: oneOf(reason['code'], REFUSAL_CODES, 'the refusal code') };
  }
  return {
    id: documentId(summary['id']),
    name: stringValue(summary['name'], 'name'),
    kind: oneOf(summary['kind'], KINDS, 'kind'),
    pages: list(summary['pages'], 'pages').map((page) => parsePageSummary(page)),
    refused: refusal,
  };
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function boundingBox(value: unknown): readonly [number, number, number, number] {
  const box = list(value, 'bbox');
  const [x, y, width, height] = box;
  if (box.length === 4 && isFiniteNumber(x) && isFiniteNumber(y) && isFiniteNumber(width) && isFiniteNumber(height)) {
    return [x, y, width, height];
  }
  return bad('bbox must be four finite numbers');
}

function parseWord(value: unknown): Word {
  const word = record(value, 'a word');
  hasExactly(word, ['text', 'bbox', 'confidence'], 'a word');
  const confidence = word['confidence'];
  if (!isFiniteNumber(confidence) || confidence < 0 || confidence > 1) return bad('confidence must be a number from 0 to 1');
  return { text: stringValue(word['text'], 'text'), bbox: boundingBox(word['bbox']), confidence };
}

/** One page's words, checked. */
export function parsePageText(value: unknown): PageText {
  const page = record(value, 'a page text');
  hasExactly(page, ['page', 'width', 'height', 'unit', 'source', 'words'], 'a page text');
  return {
    page: wholeNumber(page['page'], 'page', 1),
    width: positiveNumber(page['width'], 'width'),
    height: positiveNumber(page['height'], 'height'),
    unit: oneOf(page['unit'], UNITS, 'unit'),
    source: oneOf(page['source'], SOURCES, 'source'),
    words: list(page['words'], 'words').map((word) => parseWord(word)),
  };
}

/** The model's answer to a page, checked. */
export function parseReadPage(value: unknown): ReadPageReply {
  const reply = record(value, 'the answer to reading a page');
  hasExactly(reply, ['text', 'stopReason'], 'the answer to reading a page');
  return { text: stringValue(reply['text'], 'text'), stopReason: oneOf(reply['stopReason'], STOP_REASONS, 'stopReason') };
}
