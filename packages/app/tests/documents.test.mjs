// @vitest-environment happy-dom
// T-APP-01: the add-documents screen and the in-memory state behind it. The files are synthetic.
import { afterEach, describe, expect, it } from 'vitest';
import { NOT_READ, sizeText, UNSUPPORTED } from '../src/screens/Documents.tsx';
import { INITIAL_STATE, kindOf, reducer } from '../src/state.tsx';
import { choose, click, mountApp } from './dom.mjs';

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
