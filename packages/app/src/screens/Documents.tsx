// Screen 3 (BLUEPRINT 12): add documents. Each chosen file is listed and can be removed; none is
// dropped. In a browser, a PDF waits to be read (T-INT-03, T-INT-04); any other file is listed with
// the reason it cannot be read, and file contents are not read here. T-MOB-03: in the iPhone app,
// the user scans a document with the camera or chooses PDFs and photos in Files, native code reads
// them, and each is listed with what was found (or why it could not be read). "Type it in" leads
// to typed entry (T-INT-02). T-INT-06: a document with text is checked box by box, and the list
// says which forms of it are confirmed.
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { ConfirmedForm } from '../check.ts';
import { CHECK_BUTTON, checkButtonLabel, confirmedText, NOT_CONFIRMED } from '../copy/check.ts';
import {
  APP_INTRO, BUSY, FAILED, FILES_BUTTON, NO_TEXT, NOTHING_ADDED, READING, REFUSAL, SCAN_BUTTON, SCAN_UNAVAILABLE, TEXT_FOUND, pagesText, textFoundOn,
} from '../copy/documents.ts';
import { findBridge, type DocumentSummary, type NativeBridge } from '../native.ts';
import { hashOf } from '../routes.ts';
import { useAppDispatch, useAppState, type ChosenDocument } from '../state.tsx';
import { ScreenHeading } from './Screen.tsx';

const NUMBER = new Intl.NumberFormat('en-US');

/** A file size in words: bytes below 1 KB, whole KB (rounded up) below 1 MB, then MB to one decimal. */
export function sizeText(bytes: number): string {
  if (bytes < 1024) return `${NUMBER.format(bytes)} ${bytes === 1 ? 'byte' : 'bytes'}`;
  if (bytes < 1024 * 1024) return `${NUMBER.format(Math.ceil(bytes / 1024))} KB`;
  return `${(Math.ceil((bytes * 10) / (1024 * 1024)) / 10).toFixed(1)} MB`;
}

export const NOT_READ = 'Not read yet.';
export const UNSUPPORTED = 'Only PDF files can be read. Remove it, and type the boxes in instead.';

function count(n: number): string {
  return `${n} ${n === 1 ? 'document' : 'documents'}`;
}

/** What the app said went wrong, as a sentence. The app answers with a code; anything else is "could not be read". */
export function noticeFor(reason: unknown): string {
  const code = reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : '';
  if (code.includes('DOCUMENT_SCAN_UNAVAILABLE')) return SCAN_UNAVAILABLE;
  if (code.includes('DOCUMENT_CANCELLED')) return NOTHING_ADDED;
  if (code.includes('DOCUMENT_BUSY')) return BUSY;
  return FAILED;
}

/** What was found in a document the app read, or why it could not be read. */
export function statusOf(document: DocumentSummary): string {
  if (document.refused !== null) return REFUSAL[document.refused.code];
  const found = document.pages.filter((page) => page.words > 0).length;
  if (found === 0) return NO_TEXT;
  return found === document.pages.length ? TEXT_FOUND : textFoundOn(found, document.pages.length);
}

function DocumentRow({ document, onRemove }: { readonly document: ChosenDocument; readonly onRemove: (document: ChosenDocument) => void }) {
  return (
    <li className={document.kind === 'pdf' ? 'document' : 'document unsupported'}>
      <span className="document-name">{document.file.name}</span>
      <span className="document-size">{sizeText(document.file.size)}</span>
      <span className="document-status">{document.kind === 'pdf' ? NOT_READ : UNSUPPORTED}</span>
      <button type="button" className="secondary" aria-label={`Remove ${document.file.name}`} onClick={() => onRemove(document)}>
        Remove
      </button>
    </li>
  );
}

function NativeRow({ document, confirmed, onCheck, onRemove }: {
  readonly document: DocumentSummary;
  readonly confirmed: readonly ConfirmedForm[];
  readonly onCheck: (document: DocumentSummary, page: number) => void;
  readonly onRemove: (document: DocumentSummary) => void;
}) {
  const unread = document.refused !== null || document.pages.every((page) => page.words === 0);
  const firstWithText = document.refused === null ? document.pages.find((page) => page.words > 0)?.page : undefined;
  const forms = [...confirmed].sort((a, b) => a.page - b.page).map((each) => each.form);
  return (
    <li className={unread ? 'document unsupported' : 'document'}>
      <span className="document-name">{document.name}</span>
      {/* A refused file was not read, so it has no page count to give, only its reason. */}
      {document.refused === null ? <span className="document-size">{pagesText(document.pages.length)}</span> : null}
      <span className="document-status">{statusOf(document)}</span>
      {firstWithText === undefined ? null : <span className="document-confirmed">{forms.length === 0 ? NOT_CONFIRMED : confirmedText(forms)}</span>}
      <span className="document-actions">
        {firstWithText === undefined ? null : (
          <button type="button" aria-label={checkButtonLabel(document.name)} onClick={() => onCheck(document, firstWithText)}>
            {CHECK_BUTTON}
          </button>
        )}
        <button type="button" className="secondary" aria-label={`Remove ${document.name}`} onClick={() => onRemove(document)}>
          Remove
        </button>
      </span>
    </li>
  );
}

/** In a browser: choose PDF files in the page. Also what the page falls back to when the app's bridge cannot be used. */
function BrowserAdd({ failed, announce }: { readonly failed: boolean; readonly announce: (message: string) => void }) {
  const { documents } = useAppState();
  const dispatch = useAppDispatch();
  const input = useRef<HTMLInputElement>(null);

  function onChoose(event: ChangeEvent<HTMLInputElement>): void {
    const files = Array.from(event.currentTarget.files ?? []);
    // Clear the input, so choosing the same file again is a change too.
    event.currentTarget.value = '';
    if (files.length === 0) return;
    dispatch({ type: 'add', files });
    announce(`${count(files.length)} added.`);
  }

  function onRemove(document: ChosenDocument): void {
    dispatch({ type: 'remove', id: document.id });
    announce(`${document.file.name} removed.`);
    input.current?.focus();
  }

  return (
    <>
      <p>Add your 2026 Forms W-2, 1099-INT and 1099-DIV as PDF files. They stay on this device.</p>
      {failed ? <p className="notice">{FAILED}</p> : null}
      <p>
        <label htmlFor="choose-files">Choose PDF files</label>
        <input id="choose-files" ref={input} type="file" multiple accept=".pdf,application/pdf" onChange={onChoose} />
      </p>
      <section aria-labelledby="added">
        <h2 id="added">Documents added</h2>
        {documents.length === 0 ? (
          <p>No documents yet.</p>
        ) : (
          <ul className="documents">
            {documents.map((document) => (
              <DocumentRow key={document.id} document={document} onRemove={onRemove} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/**
 * In the iPhone app: scan with the camera or choose from Files. The page asks and is told what was
 * found; it never reads a file. While the app has not answered hello, only the introduction shows.
 */
function AppAdd({ checking, announce }: { readonly checking: boolean; readonly announce: (message: string) => void }) {
  const { nativeDocuments, confirmed } = useAppState();
  const dispatch = useAppDispatch();
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState('');
  const scanButton = useRef<HTMLButtonElement>(null);

  /** Says something to the user in the screen and to a screen reader. */
  function say(message: string): void {
    setNotice(message);
    announce(message);
  }

  async function add(ask: (bridge: NativeBridge) => Promise<readonly DocumentSummary[]>): Promise<void> {
    const bridge = findBridge();
    if (bridge === null) {
      say(FAILED);
      return;
    }
    setRunning(true);
    setNotice('');
    announce(READING);
    try {
      const added = await ask(bridge);
      if (added.length === 0) {
        say(NOTHING_ADDED);
        return;
      }
      dispatch({ type: 'addNative', documents: added });
      announce(`${count(added.length)} added.`);
    } catch (reason: unknown) {
      say(noticeFor(reason));
    } finally {
      setRunning(false);
    }
  }

  async function onRemove(document: DocumentSummary): Promise<void> {
    const bridge = findBridge();
    if (bridge === null) {
      say(FAILED);
      return;
    }
    try {
      await bridge.removeDocument(document.id);
      dispatch({ type: 'removeNative', id: document.id });
      setNotice('');
      announce(`${document.name} removed.`);
      // The Remove button that had focus is gone: focus goes to the first button of the screen.
      scanButton.current?.focus();
    } catch (reason: unknown) {
      say(noticeFor(reason));
    }
  }

  function onCheck(document: DocumentSummary, page: number): void {
    dispatch({ type: 'startChecking', documentId: document.id, page });
    window.location.hash = hashOf('check');
  }

  return (
    <>
      <p>{APP_INTRO}</p>
      {checking ? null : (
        <>
          <p className="actions">
            <button ref={scanButton} type="button" disabled={running} onClick={() => void add((bridge) => bridge.scanDocument().then((summary) => [summary]))}>
              {SCAN_BUTTON}
            </button>{' '}
            <button type="button" disabled={running} onClick={() => void add((bridge) => bridge.pickDocuments())}>
              {FILES_BUTTON}
            </button>
          </p>
          {running ? <p>{READING}</p> : null}
          {notice === '' ? null : <p className="notice">{notice}</p>}
          <section aria-labelledby="added">
            <h2 id="added">Documents added</h2>
            {nativeDocuments.length === 0 ? (
              <p>No documents yet.</p>
            ) : (
              <ul className="documents">
                {nativeDocuments.map((document) => (
                  <NativeRow
                    key={document.id}
                    document={document}
                    confirmed={confirmed.filter((each) => each.documentId === document.id)}
                    onCheck={onCheck}
                    onRemove={(row) => void onRemove(row)}
                  />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}

export function Documents() {
  const { mode, notice } = useAppState();
  const dispatch = useAppDispatch();
  const [announcement, setAnnouncement] = useState('');

  // Said after the status line is there, so a screen reader hears it.
  useEffect(() => {
    if (notice === '') return;
    setAnnouncement(notice);
    dispatch({ type: 'noticeSaid' });
  }, [notice, dispatch]);

  return (
    <>
      <ScreenHeading>Add your documents</ScreenHeading>
      {mode === 'browser' || mode === 'bridgeFailed' ? (
        <BrowserAdd failed={mode === 'bridgeFailed'} announce={setAnnouncement} />
      ) : (
        <AppAdd checking={mode === 'checking'} announce={setAnnouncement} />
      )}
      <section aria-labelledby="type-in">
        <h2 id="type-in">Or type the boxes in</h2>
        <ul className="choices">
          <li>
            <a href={hashOf('typeW2')}>Form W-2</a>
          </li>
          <li>
            <a href={hashOf('type1099Int')}>Form 1099-INT</a>
          </li>
          <li>
            <a href={hashOf('type1099Div')}>Form 1099-DIV</a>
          </li>
        </ul>
      </section>
      <p>
        <a className="button" href={hashOf('aboutYou')}>
          Continue
        </a>
      </p>
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
    </>
  );
}
