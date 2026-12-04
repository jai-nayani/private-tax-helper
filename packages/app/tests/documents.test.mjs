// @vitest-environment happy-dom
// T-APP-01: the add-documents screen and the in-memory state behind it. The files are synthetic.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { APP_INTRO, BUSY, FAILED, NO_TEXT, NOTHING_ADDED, READING, REFUSAL, SCAN_UNAVAILABLE, TEXT_FOUND, pagesText, textFoundOn } from '../src/copy/documents.ts';
import { parseSummary } from '../src/native.ts';
import { NOT_READ, noticeFor, sizeText, statusOf, UNSUPPORTED } from '../src/screens/Documents.tsx';
import { INITIAL_STATE, kindOf, reducer } from '../src/state.tsx';
import { choose, click, mountApp, settle } from './dom.mjs';

const pdf = (name, bytes = 10) => new File(['%PDF-1.7 '.padEnd(bytes, 'x')], name, { type: 'application/pdf' });

let app;
afterEach(async () => {
  await app?.unmount();
  app = undefined;
});

function rows(container) {
  return [...container.querySelectorAll('.documents li')].map((row) => ({
    name: row.querySelector('.document-name').textContent,
    size: row.querySelector('.document-size').textContent,
    status: row.querySelector('.document-status').textContent,
  }));
}

function storageIsEmpty() {
  return window.localStorage.length === 0 && window.sessionStorage.length === 0 && document.cookie === '';
}

describe('the state', () => {
  it('reads only PDFs, by type or by name', () => {
    expect(kindOf(new File(['x'], 'w2.pdf', { type: 'application/pdf' }))).toBe('pdf');
    expect(kindOf(new File(['x'], 'W2-COPY-B.PDF', { type: '' }))).toBe('pdf');
    expect(kindOf(new File(['x'], 'statement', { type: 'application/pdf' }))).toBe('pdf');
    expect(kindOf(new File(['x'], 'w2.jpg', { type: 'image/jpeg' }))).toBe('unsupported');
    expect(kindOf(new File(['x'], 'scan.png', { type: 'image/png' }))).toBe('unsupported');
    expect(kindOf(new File(['x'], 'notes.txt', { type: 'text/plain' }))).toBe('unsupported');
  });

  it('gives every document its own id, and removes only the one asked for', () => {
    let state = reducer(INITIAL_STATE, { type: 'add', files: [pdf('a.pdf'), pdf('b.pdf')] });
    state = reducer(state, { type: 'add', files: [pdf('c.pdf')] });
    expect(state.documents.map((document) => [document.id, document.file.name])).toEqual([[1, 'a.pdf'], [2, 'b.pdf'], [3, 'c.pdf']]);
    state = reducer(state, { type: 'remove', id: 2 });
    expect(state.documents.map((document) => document.file.name)).toEqual(['a.pdf', 'c.pdf']);
    state = reducer(state, { type: 'add', files: [pdf('b.pdf')] });
    expect(state.documents.map((document) => document.id)).toEqual([1, 3, 4]);
  });

  it('writes sizes in words', () => {
    expect([0, 1, 1023, 1024, 1025, 1024 * 1024 - 1, 1024 * 1024, 1024 * 1024 * 1.5].map(sizeText)).toEqual([
      '0 bytes', '1 byte', '1,023 bytes', '1 KB', '2 KB', '1,024 KB', '1.0 MB', '1.5 MB',
    ]);
  });
});

describe('the add-documents screen', () => {
  it('lists each PDF chosen as not read yet', async () => {
    app = await mountApp('#/documents');
    expect(app.text()).toContain('No documents yet.');
    await choose(app.container.querySelector('#choose-files'), [pdf('w2-acme.pdf', 2048), pdf('1099-int-bank.pdf', 10)]);
    expect(rows(app.container)).toEqual([
      { name: 'w2-acme.pdf', size: '2 KB', status: NOT_READ },
      { name: '1099-int-bank.pdf', size: '10 bytes', status: NOT_READ },
    ]);
    expect(app.container.querySelector('[role="status"]').textContent).toBe('2 documents added.');
  });

  it('lists a photo with the reason it cannot be read, and never drops it', async () => {
    app = await mountApp('#/documents');
    await choose(app.container.querySelector('#choose-files'), [new File(['x'], 'w2-photo.jpg', { type: 'image/jpeg' }), pdf('w2.pdf')]);
    expect(rows(app.container)).toEqual([
      { name: 'w2-photo.jpg', size: '1 byte', status: UNSUPPORTED },
      { name: 'w2.pdf', size: '10 bytes', status: NOT_READ },
    ]);
    expect(app.container.querySelector('.documents li').className).toBe('document unsupported');
  });

  it('removes only the file asked for, and gives focus back to the file input', async () => {
    app = await mountApp('#/documents');
    const input = app.container.querySelector('#choose-files');
    await choose(input, [pdf('a.pdf'), pdf('b.pdf'), pdf('c.pdf')]);
    await click(app.container.querySelector('button[aria-label="Remove b.pdf"]'));
    expect(rows(app.container).map((row) => row.name)).toEqual(['a.pdf', 'c.pdf']);
    expect(document.activeElement).toBe(input);
    expect(app.container.querySelector('[role="status"]').textContent).toBe('b.pdf removed.');
  });

  it('adds the same file again when it is chosen again', async () => {
    app = await mountApp('#/documents');
    const input = app.container.querySelector('#choose-files');
    const file = pdf('w2.pdf');
    await choose(input, [file]);
    await choose(input, [file]);
    expect(rows(app.container).map((row) => row.name)).toEqual(['w2.pdf', 'w2.pdf']);
  });

  it('keeps the list while moving between screens, and stores nothing', async () => {
    app = await mountApp('#/documents');
    await choose(app.container.querySelector('#choose-files'), [pdf('w2.pdf')]);
    await app.go('#/');
    await app.go('#/documents');
    expect(rows(app.container).map((row) => row.name)).toEqual(['w2.pdf']);
    expect(storageIsEmpty()).toBe(true);
  });

  it('offers typed entry for each form, and Continue', async () => {
    app = await mountApp('#/documents');
    const links = Object.fromEntries([...app.container.querySelectorAll('main a')].map((link) => [link.textContent, link.getAttribute('href')]));
    expect(links).toEqual({
      'Form W-2': '#/documents/type/w2',
      'Form 1099-INT': '#/documents/type/1099-int',
      'Form 1099-DIV': '#/documents/type/1099-div',
      Continue: '#/about-you',
    });
  });
});

// T-MOB-03: inside the iPhone app. The page does not read files there: it asks the app, which
// scans or lets the user choose, reads, and tells the page what it found. The fake below is the
// handler the app installs (window.webkit.messageHandlers.native); its replies are synthetic.
const HELLO = { platform: 'ios', bridge: 2 };
const pageSummary = (words = 5) => ({ page: 1, width: 612, height: 792, unit: 'pt', source: 'pdf-text', words });
const summaryOf = (id, name, pages = [pageSummary()], more = {}) => ({ id, name, kind: 'pdf', pages, refused: null, ...more });

/**
 * Installs the app's handler. `reply(message)` answers each message other than hello; throwing in
 * it rejects the message, as the app does with an error code. Returns the messages posted.
 */
function installApp(reply = () => { throw new Error('a message nobody expected'); }, hello = () => HELLO) {
  const posted = [];
  window.webkit = {
    messageHandlers: {
      native: {
        postMessage: async (message) => {
          posted.push(message);
          return message.type === 'hello' ? hello() : reply(message);
        },
      },
    },
  };
  return posted;
}

const buttons = (container) => [...container.querySelectorAll('main button')];
const buttonNamed = (container, text) => buttons(container).find((button) => button.textContent === text);
const announcement = (container) => container.querySelector('[role="status"]').textContent;
const noticeText = (container) => container.querySelector('.notice')?.textContent ?? null;
const rowsOf = (container) => [...container.querySelectorAll('.documents li')].map((row) => ({
  name: row.querySelector('.document-name').textContent,
  pages: row.querySelector('.document-size')?.textContent ?? null,
  status: row.querySelector('.document-status').textContent,
  className: row.className,
}));

describe('the add-documents screen in the iPhone app', () => {
  afterEach(() => {
    delete window.webkit;
  });

  async function mountInApp(reply, hello) {
    const posted = installApp(reply, hello);
    app = await mountApp('#/documents');
    await settle();
    return posted;
  }

  it('asks the app who it is once, then shows the two buttons and no file input', async () => {
    const posted = await mountInApp();
    expect(posted).toStrictEqual([{ type: 'hello' }]);
    expect(app.container.querySelector('input[type="file"]')).toBeNull();
    expect(buttons(app.container).map((button) => button.textContent)).toEqual(['Scan with the camera', 'Choose from Files']);
    expect(app.text()).toContain(APP_INTRO);
    expect(app.text()).toContain('No documents yet.');
    expect(noticeText(app.container)).toBeNull();
  });

  it('shows only the introduction while the app has not answered', async () => {
    await mountInApp(undefined, () => new Promise(() => {}));
    expect(app.text()).toContain(APP_INTRO);
    expect(buttons(app.container)).toEqual([]);
    expect(app.container.querySelector('input[type="file"]')).toBeNull();
    expect(app.text()).not.toContain('No documents yet.');
  });

  it('lists a scan with its name, its pages and what was found', async () => {
    const posted = await mountInApp(() => summaryOf('d1', 'Scan 1', [pageSummary(5)], { kind: 'scan' }));
    await click(buttonNamed(app.container, 'Scan with the camera'));
    await settle();
    expect(posted).toStrictEqual([{ type: 'hello' }, { type: 'scanDocument' }]);
    expect(rowsOf(app.container)).toEqual([{ name: 'Scan 1', pages: '1 page', status: TEXT_FOUND, className: 'document' }]);
    expect(announcement(app.container)).toBe('1 document added.');
    expect(noticeText(app.container)).toBeNull();
  });

  it('says how many pages had text when only some did, and when none did', async () => {
    const answers = [
      summaryOf('d1', 'some.pdf', [pageSummary(5), pageSummary(0)]),
      summaryOf('d2', 'none.pdf', [pageSummary(0)]),
      summaryOf('d3', 'all.pdf', [pageSummary(5), pageSummary(9), pageSummary(1)]),
    ];
    await mountInApp(() => answers);
    await click(buttonNamed(app.container, 'Choose from Files'));
    await settle();
    expect(rowsOf(app.container)).toEqual([
      { name: 'some.pdf', pages: '2 pages', status: textFoundOn(1, 2), className: 'document' },
      { name: 'none.pdf', pages: '1 page', status: NO_TEXT, className: 'document unsupported' },
      { name: 'all.pdf', pages: '3 pages', status: TEXT_FOUND, className: 'document' },
    ]);
    expect(announcement(app.container)).toBe('3 documents added.');
  });

  it('lists a refused file with the reason, and never drops it', async () => {
    const refused = Object.keys(REFUSAL).map((code, index) => summaryOf(`d${index + 1}`, `file${index + 1}.pdf`, [], { refused: { code } }));
    await mountInApp(() => refused);
    await click(buttonNamed(app.container, 'Choose from Files'));
    await settle();
    expect(rowsOf(app.container).map((row) => row.status)).toEqual(Object.values(REFUSAL));
    expect(rowsOf(app.container).every((row) => row.className === 'document unsupported')).toBe(true);
    // A refused file was not read: no page count beside its reason.
    expect(rowsOf(app.container).every((row) => row.pages === null)).toBe(true);
    expect(new Set(Object.values(REFUSAL)).size).toBe(6);
  });

  it('has a sentence for every reason the iPhone app gives for refusing a file, and for no other', () => {
    // The reasons are the raw values of `enum Refusal` in the app's Swift.
    const swift = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../../ios/App/Documents/DocumentModel.swift'), 'utf8');
    const body = swift.match(/^enum Refusal\b[^{]*\{([^}]*)\}/m);
    expect(body, 'enum Refusal not found in DocumentModel.swift').not.toBeNull();
    const codes = [...body[1].matchAll(/^\s*case \w+ = "([A-Z_]+)"$/gm)].map((match) => match[1]);
    expect(codes.length).toBe(body[1].split('\n').filter((line) => line.trim().startsWith('case ')).length);
    expect(Object.keys(REFUSAL).sort()).toEqual([...codes].sort());
    for (const code of codes) {
      expect(parseSummary(summaryOf('d1', 'x.pdf', [], { refused: { code } })).refused).toEqual({ code });
    }
  });

  it('says so when the user chooses nothing', async () => {
    const posted = await mountInApp(() => []);
    await click(buttonNamed(app.container, 'Choose from Files'));
    await settle();
    expect(posted.at(-1)).toStrictEqual({ type: 'pickDocuments' });
    expect(noticeText(app.container)).toBe(NOTHING_ADDED);
    expect(announcement(app.container)).toBe(NOTHING_ADDED);
    expect(rowsOf(app.container)).toEqual([]);
    expect(app.text()).toContain('No documents yet.');
  });

  it.each([
    ['DOCUMENT_SCAN_UNAVAILABLE', SCAN_UNAVAILABLE],
    ['DOCUMENT_CANCELLED', NOTHING_ADDED],
    ['DOCUMENT_BUSY', BUSY],
    ['DOCUMENT_SCAN_FAILED', FAILED],
    ['DOCUMENT_NO_WINDOW', FAILED],
  ])('shows the sentence for %s, adds nothing, and can try again', async (code, sentence) => {
    await mountInApp(() => { throw new Error(code); });
    await click(buttonNamed(app.container, 'Scan with the camera'));
    await settle();
    expect(noticeText(app.container)).toBe(sentence);
    expect(announcement(app.container)).toBe(sentence);
    expect(rowsOf(app.container)).toEqual([]);
    expect(buttonNamed(app.container, 'Scan with the camera').disabled).toBe(false);
    expect(buttonNamed(app.container, 'Choose from Files').disabled).toBe(false);
  });

  it('shows the same sentences when the error comes as text, and "could not be read" for anything else', () => {
    expect(noticeFor('DOCUMENT_SCAN_UNAVAILABLE')).toBe(SCAN_UNAVAILABLE);
    expect(noticeFor(new Error('Error: DOCUMENT_BUSY'))).toBe(BUSY);
    expect(noticeFor(new Error('BRIDGE_BAD_REPLY: the answer was wrong'))).toBe(FAILED);
    expect(noticeFor(undefined)).toBe(FAILED);
    expect(noticeFor({ code: 'DOCUMENT_BUSY' })).toBe(FAILED);
  });

  it('refuses a reply that is not what the app promises, and adds nothing from it', async () => {
    await mountInApp(() => ({ id: 'd1', name: 'w2.pdf', kind: 'pdf', pages: [pageSummary()] }));
    await click(buttonNamed(app.container, 'Scan with the camera'));
    await settle();
    expect(noticeText(app.container)).toBe(FAILED);
    expect(rowsOf(app.container)).toEqual([]);

    // One bad summary among good ones adds none of them.
    installApp(() => [summaryOf('d1', 'good.pdf'), summaryOf('x', 'bad.pdf')]);
    await click(buttonNamed(app.container, 'Choose from Files'));
    await settle();
    expect(noticeText(app.container)).toBe(FAILED);
    expect(rowsOf(app.container)).toEqual([]);
  });

  it('keeps both buttons off while the app is reading, and says so', async () => {
    let finish;
    await mountInApp(() => new Promise((resolve) => { finish = resolve; }));
    const scan = buttonNamed(app.container, 'Scan with the camera');
    await click(scan);
    expect(scan.disabled).toBe(true);
    expect(buttonNamed(app.container, 'Choose from Files').disabled).toBe(true);
    expect(app.text()).toContain(READING);
    expect(announcement(app.container)).toBe(READING);

    await act(async () => finish(summaryOf('d1', 'Scan 1', [pageSummary()], { kind: 'scan' })));
    await settle();
    expect(scan.disabled).toBe(false);
    expect(app.text()).not.toContain(READING);
    expect(rowsOf(app.container).map((row) => row.name)).toEqual(['Scan 1']);
  });

  it('removes only the document asked for, tells the app, and moves focus to the first button', async () => {
    const posted = await mountInApp((message) => (message.type === 'pickDocuments'
      ? [summaryOf('d1', 'a.pdf'), summaryOf('d2', 'b.pdf'), summaryOf('d3', 'c.pdf')]
      : 'removed'));
    await click(buttonNamed(app.container, 'Choose from Files'));
    await settle();
    await click(app.container.querySelector('button[aria-label="Remove b.pdf"]'));
    await settle();
    expect(posted.at(-1)).toStrictEqual({ type: 'removeDocument', id: 'd2' });
    expect(rowsOf(app.container).map((row) => row.name)).toEqual(['a.pdf', 'c.pdf']);
    expect(announcement(app.container)).toBe('b.pdf removed.');
    expect(document.activeElement).toBe(buttonNamed(app.container, 'Scan with the camera'));
  });

  it('keeps a document the app did not remove, and says so', async () => {
    await mountInApp((message) => {
      if (message.type === 'pickDocuments') return [summaryOf('d1', 'a.pdf')];
      throw new Error('DOCUMENT_NOT_FOUND');
    });
    await click(buttonNamed(app.container, 'Choose from Files'));
    await settle();
    await click(app.container.querySelector('button[aria-label="Remove a.pdf"]'));
    await settle();
    expect(rowsOf(app.container).map((row) => row.name)).toEqual(['a.pdf']);
    expect(noticeText(app.container)).toBe(FAILED);
  });

  it('keeps the list while moving between screens, and stores nothing', async () => {
    await mountInApp(() => [summaryOf('d1', 'a.pdf')]);
    await click(buttonNamed(app.container, 'Choose from Files'));
    await settle();
    await app.go('#/');
    await app.go('#/documents');
    expect(rowsOf(app.container).map((row) => row.name)).toEqual(['a.pdf']);
    expect(storageIsEmpty()).toBe(true);
  });

  it.each([
    ['the app does not answer hello', () => { throw new Error('BRIDGE_UNKNOWN_TYPE: hello'); }],
    ['it is not the iPhone app', () => ({ platform: 'android', bridge: 2 })],
    ['it has no document messages', () => ({ platform: 'ios', bridge: 1 })],
    ['its answer is not what hello gives', () => ({ platform: 'ios' })],
  ])('falls back to choosing PDFs in the page, with the reason, when %s', async (_what, hello) => {
    await mountInApp(undefined, hello);
    expect(noticeText(app.container)).toBe(FAILED);
    expect(buttons(app.container).filter((button) => ['Scan with the camera', 'Choose from Files'].includes(button.textContent))).toEqual([]);
    await choose(app.container.querySelector('#choose-files'), [pdf('w2.pdf', 20)]);
    expect(rowsOf(app.container)).toEqual([{ name: 'w2.pdf', pages: '20 bytes', status: NOT_READ, className: 'document' }]);
  });
});

describe('the state for the iPhone app', () => {
  const summary = (id) => summaryOf(id, `${id}.pdf`);

  it('starts as a browser with no documents from the app', () => {
    expect(INITIAL_STATE.mode).toBe('browser');
    expect(INITIAL_STATE.nativeDocuments).toEqual([]);
  });

  it('changes the mode, and adds and removes the documents the app added', () => {
    let state = reducer(INITIAL_STATE, { type: 'setMode', mode: 'app' });
    expect(state.mode).toBe('app');
    state = reducer(state, { type: 'addNative', documents: [summary('d1'), summary('d2')] });
    state = reducer(state, { type: 'addNative', documents: [summary('d3')] });
    expect(state.nativeDocuments.map((document) => document.id)).toEqual(['d1', 'd2', 'd3']);
    state = reducer(state, { type: 'removeNative', id: 'd2' });
    expect(state.nativeDocuments.map((document) => document.id)).toEqual(['d1', 'd3']);
    expect(state.mode).toBe('app');
  });

  it('keeps what the other actions set', () => {
    let state = reducer(INITIAL_STATE, { type: 'addNative', documents: [summary('d1')] });
    state = reducer(state, { type: 'setMode', mode: 'bridgeFailed' });
    state = reducer(state, { type: 'add', files: [pdf('a.pdf')] });
    expect(state.mode).toBe('bridgeFailed');
    expect(state.nativeDocuments.map((document) => document.id)).toEqual(['d1']);
    expect(state.documents.map((document) => document.file.name)).toEqual(['a.pdf']);
    state = reducer(state, { type: 'remove', id: 1 });
    expect(state.nativeDocuments).toHaveLength(1);
  });

  it('words each status from what was found', () => {
    expect(statusOf(summaryOf('d1', 'a', [pageSummary(1)]))).toBe(TEXT_FOUND);
    expect(statusOf(summaryOf('d1', 'a', [pageSummary(1), pageSummary(0)]))).toBe(textFoundOn(1, 2));
    expect(statusOf(summaryOf('d1', 'a', [pageSummary(0)]))).toBe(NO_TEXT);
    expect(statusOf(summaryOf('d1', 'a', []))).toBe(NO_TEXT);
    expect(statusOf(summaryOf('d1', 'a', [], { refused: { code: 'PDF_LOCKED' } }))).toBe(REFUSAL.PDF_LOCKED);
    expect([0, 1, 2].map(pagesText)).toEqual(['0 pages', '1 page', '2 pages']);
  });
});
