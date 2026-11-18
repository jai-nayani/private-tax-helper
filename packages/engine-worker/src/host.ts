// T-ENG-11 (D-108): the Worker side. It fetches the dictionary from our own origin, loads the
// engine once, posts ready (or failed), and answers each request in the order it came,
// including those sent while the engine was loading. Nothing leaves the Worker but replies to
// the page; the only fetches are the two dictionary files next to the code (D-22).
import { engineInfoFromMeta, loadEngine, loadTraceDictionary } from '../../engine/src/index.ts';
import type { DictionaryGraph, DictionaryMeta, Guard } from '../../engine/src/index.ts';
import packageJson from '../package.json' with { type: 'json' };
import { handle, idOf } from './handler.ts';
import type { HandlerContext } from './handler.ts';
import type { LoadTimings, WorkerFailure, WorkerReply } from './protocol.ts';

/** What the host needs of the Worker's global scope; tests pass their own. */
export interface HostScope {
  postMessage(message: WorkerReply): void;
  addEventListener(type: 'message', listener: (event: { data: unknown }) => void): void;
}

export interface HostOptions {
  /** Only the benchmark and tests pass one; the shipped Worker always uses the engine's scope guard. */
  guard?: Guard;
  /** The folder holding dictionary.xml and dictionary.meta.json. */
  base?: URL;
  fetch?: (url: URL, init?: RequestInit) => Promise<Response>;
  now?: () => number;
  /** Where a defect goes after its request has been answered INTERNAL (default: reportError). */
  report?: (error: unknown) => void;
}

class LoadError extends Error {
  readonly code: 'NO_DICTIONARY' | 'BAD_DICTIONARY_META' | 'ENGINE_LOAD';
  constructor(code: 'NO_DICTIONARY' | 'BAD_DICTIONARY_META' | 'ENGINE_LOAD', message: string) {
    super(`${code}: ${message}`);
    this.name = 'LoadError';
    this.code = code;
  }
}

const describe = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** The Subresource Integrity value for a SHA-256 given in hex. */
export function integrityOf(sha256Hex: string): string {
  if (!/^[0-9a-f]{64}$/.test(sha256Hex)) throw new LoadError('BAD_DICTIONARY_META', `sha256 "${sha256Hex}" is not 64 hex digits`);
  const bytes = sha256Hex.match(/../g)?.map((pair) => Number.parseInt(pair, 16)) ?? [];
  return `sha256-${btoa(String.fromCharCode(...bytes))}`;
}

function asMeta(value: unknown): DictionaryMeta {
  const meta = value as Partial<DictionaryMeta> | null;
  const ok = typeof meta === 'object' && meta !== null && typeof meta.upstreamCommit === 'string' && typeof meta.sha256 === 'string'
    && typeof meta.upstreamSha256 === 'string' && Array.isArray(meta.patches) && meta.patches.every((p) => typeof p?.id === 'string');
  if (!ok) throw new LoadError('BAD_DICTIONARY_META', 'dictionary.meta.json lacks upstreamCommit, sha256, upstreamSha256 or patches');
  return meta as DictionaryMeta;
}

async function load(options: HostOptions, now: () => number): Promise<{ context: HandlerContext; timings: Omit<LoadTimings, 'importMs'> }> {
  const base = options.base ?? new URL('../../engine/dist/', import.meta.url);
  const get = options.fetch ?? ((url: URL, init?: RequestInit) => fetch(url, init));
  const fetchText = async (name: string, init: RequestInit): Promise<string> => {
    let response: Response;
    let text: string;
    try {
      response = await get(new URL(name, base), init);
      text = await response.text();
    } catch (cause: unknown) {
      // A network failure and a body that does not match its integrity value look the same here.
      throw new LoadError('NO_DICTIONARY', `${name} could not be fetched, or does not match dictionary.meta.json: ${describe(cause)}`);
    }
    if (!response.ok) throw new LoadError('NO_DICTIONARY', `${name}: HTTP ${response.status}`);
    return text;
  };
  const t0 = now();
  let metaValue: unknown;
  const metaText = await fetchText('dictionary.meta.json', {});
  try {
    metaValue = JSON.parse(metaText);
  } catch (cause: unknown) {
    throw new LoadError('BAD_DICTIONARY_META', `dictionary.meta.json is not JSON: ${describe(cause)}`);
  }
  const meta = asMeta(metaValue);
  const t1 = now();
  // The browser refuses a dictionary whose SHA-256 differs from the metadata's, so the engine
  // info in every output names the rules that were loaded.
  const xml = await fetchText('dictionary.xml', { integrity: integrityOf(meta.sha256) });
  const t2 = now();
  let engine: HandlerContext['engine'];
  try {
    engine = loadEngine(xml);
  } catch (cause: unknown) {
    throw new LoadError('ENGINE_LOAD', describe(cause));
  }
  const t3 = now();
  let traceDictionary: DictionaryGraph | undefined;
  const context: HandlerContext = {
    engine,
    traceDictionary: () => (traceDictionary ??= loadTraceDictionary(xml)),
    info: engineInfoFromMeta(meta, packageJson.version),
  };
  return { context, timings: { metaMs: t1 - t0, dictionaryMs: t2 - t1, engineMs: t3 - t2 } };
}

const loadFailure = (error: unknown): WorkerFailure =>
  (error instanceof LoadError ? { code: error.code, message: error.message } : { code: 'ENGINE_LOAD', message: describe(error) });

/** Start serving requests on `scope`. Resolves once ready or failed has been posted. */
export function startHost(scope: HostScope, options: HostOptions = {}): Promise<void> {
  const now = options.now ?? (() => performance.now());
  // In a Worker the clock starts with the Worker, so this is the time to fetch and run the code.
  const importMs = now();
  const report = options.report ?? ((error: unknown) => reportError(error));
  const handleOptions = options.guard === undefined ? { now } : { now, guard: options.guard };
  const loading = load(options, now);
  // Registered before any request's reaction, so ready (or failed) is posted first.
  const announced = loading.then(
    ({ context, timings }) => scope.postMessage({ kind: 'ready', engine: context.info, timings: { importMs, ...timings } }),
    (error: unknown) => scope.postMessage({ kind: 'failed', error: loadFailure(error) }),
  );
  scope.addEventListener('message', (event) => {
    const data = event.data;
    void loading.then(
      ({ context }) => {
        let reply: WorkerReply;
        try {
          reply = handle(context, data, handleOptions);
        } catch (error: unknown) {
          // A defect: the request is answered, and the error itself is reported, not dropped.
          scope.postMessage({ kind: 'error', id: idOf(data), error: { code: 'INTERNAL', message: describe(error) }, ms: 0 });
          report(error);
          return;
        }
        scope.postMessage(reply);
      },
      (error: unknown) => scope.postMessage({ kind: 'error', id: idOf(data), error: loadFailure(error), ms: 0 }),
    );
  });
  return announced;
}

