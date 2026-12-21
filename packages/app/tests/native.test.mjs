// @vitest-environment happy-dom
// T-MOB-03: the page's side of the bridge to the iPhone app (src/native.ts). It finds the bridge
// only inside the app, sends the exact messages ios/App/Bridge.swift accepts, and checks every
// reply: one that is not exactly what the app promises is an error, never a half-used value.
import { afterEach, describe, expect, it } from 'vitest';
import { findBridge, parsePageText, parseSummary } from '../src/native.ts';

const pageSummary = { page: 1, width: 612, height: 792, unit: 'pt', source: 'pdf-text', words: 214 };
const summary = { id: 'd1', name: 'w2.pdf', kind: 'pdf', pages: [pageSummary], refused: null };
const word = { text: '82,965.02', bbox: [391.52, 694.7, 44.48, 10], confidence: 1 };
const pageText = { page: 1, width: 612, height: 792, unit: 'pt', source: 'pdf-text', words: [word] };

const withChange = (base, changes) => ({ ...base, ...changes });
const without = (base, key) => Object.fromEntries(Object.entries(base).filter(([name]) => name !== key));
const BAD_REPLY = /^BRIDGE_BAD_REPLY: /;

/** Installs the handler the app puts in the page, answering each message with `answer(message)`. */
function installBridge(answer) {
  const posted = [];
  window.webkit = {
    messageHandlers: {
      native: {
        postMessage: async (message) => {
          posted.push(message);
          return answer(message);
        },
      },
    },
  };
  return posted;
}

afterEach(() => {
  delete window.webkit;
});

describe('finding the bridge', () => {
  it('is null in a browser, whatever else window has', () => {
    expect(findBridge()).toBeNull();
    window.webkit = {};
    expect(findBridge()).toBeNull();
    window.webkit = { messageHandlers: {} };
    expect(findBridge()).toBeNull();
    window.webkit = { messageHandlers: { other: { postMessage: async () => null } } };
    expect(findBridge()).toBeNull();
  });

  it('is there when the app installed its handler', () => {
    installBridge(() => null);
    const bridge = findBridge();
    expect(bridge).not.toBeNull();
    expect(Object.keys(bridge).sort()).toEqual(['documentText', 'hello', 'pickDocuments', 'readPage', 'removeDocument', 'scanDocument']);
  });
});

describe('checking a document summary', () => {
  it('accepts what the app sends', () => {
    expect(parseSummary(summary)).toStrictEqual(summary);
    const photo = { id: 'd27', name: 'Scan 1', kind: 'scan', pages: [{ ...pageSummary, unit: 'px', source: 'vision', words: 0 }, { ...pageSummary, page: 2, width: 1600.5, height: 2100 }], refused: null };
    expect(parseSummary(photo)).toStrictEqual(photo);
  });

  it('accepts a refused document, with each reason the app gives', () => {
    for (const code of ['FILE_TOO_LARGE', 'FILE_NOT_SUPPORTED', 'FILE_UNREADABLE', 'PDF_LOCKED', 'TOO_MANY_PAGES', 'NO_PAGES']) {
      const refused = { id: 'd2', name: 'x.pdf', kind: 'image', pages: [], refused: { code } };
      expect(parseSummary(refused)).toStrictEqual(refused);
    }
  });

  it('refuses anything that is not exactly a summary', () => {
    const wrong = [
      ['not an object', 'd1'], ['null', null], ['a list', [summary]],
      ['a missing key', without(summary, 'refused')], ['an extra key', withChange(summary, { words: [] })],
      ['an id that is not d and a number', withChange(summary, { id: 'x' })], ['id d0', withChange(summary, { id: 'd0' })],
      ['id d01', withChange(summary, { id: 'd01' })], ['an id that is a number', withChange(summary, { id: 1 })],
      ['a name that is not text', withChange(summary, { name: 7 })], ['a kind that is not listed', withChange(summary, { kind: 'doc' })],
      ['pages that are not a list', withChange(summary, { pages: {} })],
      ['a page numbered 0', withChange(summary, { pages: [{ ...pageSummary, page: 0 }] })],
      ['a page numbered 1.5', withChange(summary, { pages: [{ ...pageSummary, page: 1.5 }] })],
      ['a page of width 0', withChange(summary, { pages: [{ ...pageSummary, width: 0 }] })],
      ['a page of negative height', withChange(summary, { pages: [{ ...pageSummary, height: -1 }] })],
      ['a page of width NaN', withChange(summary, { pages: [{ ...pageSummary, width: Number.NaN }] })],
      ['a unit that is not listed', withChange(summary, { pages: [{ ...pageSummary, unit: 'in' }] })],
      ['a source that is not listed', withChange(summary, { pages: [{ ...pageSummary, source: 'ocr' }] })],
      ['-1 words', withChange(summary, { pages: [{ ...pageSummary, words: -1 }] })],
      ['1.5 words', withChange(summary, { pages: [{ ...pageSummary, words: 1.5 }] })],
      ['a page summary with an extra key', withChange(summary, { pages: [{ ...pageSummary, text: 'x' }] })],
      ['a page summary missing a key', withChange(summary, { pages: [without(pageSummary, 'unit')] })],
      ['refused undefined', withChange(summary, { refused: undefined })], ['refused text', withChange(summary, { refused: 'PDF_LOCKED' })],
      ['refused without a code', withChange(summary, { refused: {} })],
      ['a refusal that is not listed', withChange(summary, { refused: { code: 'LOCKED' } })],
      ['a refusal with an extra key', withChange(summary, { refused: { code: 'PDF_LOCKED', why: 'x' } })],
    ];
    for (const [what, value] of wrong) {
      expect(() => parseSummary(value), what).toThrow(BAD_REPLY);
    }
  });
});

describe('checking a page of words', () => {
  it('accepts what the app sends', () => {
    expect(parsePageText(pageText)).toStrictEqual(pageText);
    const empty = withChange(pageText, { unit: 'px', source: 'vision', words: [] });
    expect(parsePageText(empty)).toStrictEqual(empty);
    const edge = withChange(pageText, { words: [{ text: '', bbox: [0, 0, 0, 0], confidence: 0 }, { ...word, confidence: 0.988 }] });
    expect(parsePageText(edge)).toStrictEqual(edge);
  });

  it('refuses anything that is not exactly a page text', () => {
    const wrong = [
      ['not an object', 'x'], ['a missing key', without(pageText, 'source')], ['an extra key', withChange(pageText, { name: 'x' })],
      ['page 0', withChange(pageText, { page: 0 })], ['a width of 0', withChange(pageText, { width: 0 })],
      ['a unit that is not listed', withChange(pageText, { unit: 'mm' })], ['a source that is not listed', withChange(pageText, { source: 'guess' })],
      ['words that are not a list', withChange(pageText, { words: 'x' })],
      ['a word that is not an object', withChange(pageText, { words: ['x'] })],
      ['a word with a number for its text', withChange(pageText, { words: [{ ...word, text: 82 }] })],
      ['a word with an extra key', withChange(pageText, { words: [{ ...word, page: 1 }] })],
      ['a word missing its confidence', withChange(pageText, { words: [without(word, 'confidence')] })],
      ['a bbox of 3 numbers', withChange(pageText, { words: [{ ...word, bbox: [1, 2, 3] }] })],
      ['a bbox of 5 numbers', withChange(pageText, { words: [{ ...word, bbox: [1, 2, 3, 4, 5] }] })],
      ['a bbox with text in it', withChange(pageText, { words: [{ ...word, bbox: [1, 2, 3, '4'] }] })],
      ['a bbox with NaN in it', withChange(pageText, { words: [{ ...word, bbox: [1, 2, Number.NaN, 4] }] })],
      ['a bbox with Infinity in it', withChange(pageText, { words: [{ ...word, bbox: [1, 2, 3, Number.POSITIVE_INFINITY] }] })],
      ['a bbox that is not a list', withChange(pageText, { words: [{ ...word, bbox: '1,2,3,4' }] })],
      ['a confidence of 2', withChange(pageText, { words: [{ ...word, confidence: 2 }] })],
      ['a confidence below 0', withChange(pageText, { words: [{ ...word, confidence: -0.1 }] })],
      ['a confidence of NaN', withChange(pageText, { words: [{ ...word, confidence: Number.NaN }] })],
      ['a confidence in text', withChange(pageText, { words: [{ ...word, confidence: '1' }] })],
    ];
    for (const [what, value] of wrong) {
      expect(() => parsePageText(value), what).toThrow(BAD_REPLY);
    }
  });
});

describe('the bridge', () => {
  it('says hello and checks who answers', async () => {
    const posted = installBridge(() => ({ platform: 'ios', bridge: 2 }));
    await expect(findBridge().hello()).resolves.toStrictEqual({ platform: 'ios', bridge: 2 });
    expect(posted).toStrictEqual([{ type: 'hello' }]);

    for (const reply of [null, 'ios', { platform: 'ios' }, { platform: 'ios', bridge: '2' }, { platform: 'ios', bridge: 2, extra: 1 }, { platform: 2, bridge: 2 }]) {
      installBridge(() => reply);
      await expect(findBridge().hello()).rejects.toThrow(BAD_REPLY);
    }
  });

  it('scans a document with exactly one message and checks the summary', async () => {
    const posted = installBridge(() => summary);
    await expect(findBridge().scanDocument()).resolves.toStrictEqual(summary);
    expect(posted).toStrictEqual([{ type: 'scanDocument' }]);

    installBridge(() => withChange(summary, { id: 'x' }));
    await expect(findBridge().scanDocument()).rejects.toThrow(BAD_REPLY);
  });

  it('picks documents with exactly one message and checks each summary', async () => {
    const posted = installBridge(() => [summary, withChange(summary, { id: 'd2' })]);
    const picked = await findBridge().pickDocuments();
    expect(picked.map((document) => document.id)).toEqual(['d1', 'd2']);
    expect(posted).toStrictEqual([{ type: 'pickDocuments' }]);

    installBridge(() => []);
    await expect(findBridge().pickDocuments()).resolves.toStrictEqual([]);
    installBridge(() => summary);
    await expect(findBridge().pickDocuments()).rejects.toThrow(BAD_REPLY);
    installBridge(() => [summary, { id: 'd2' }]);
    await expect(findBridge().pickDocuments()).rejects.toThrow(BAD_REPLY);
  });

  it('asks for a page of words with the document and the page, and checks the answer', async () => {
    const posted = installBridge(() => pageText);
    await expect(findBridge().documentText('d3', 2)).resolves.toStrictEqual(pageText);
    expect(posted).toStrictEqual([{ type: 'documentText', id: 'd3', page: 2 }]);

    installBridge(() => withChange(pageText, { page: 0 }));
    await expect(findBridge().documentText('d3', 2)).rejects.toThrow(BAD_REPLY);
  });

  it('removes a document with the document and accepts only the answer "removed"', async () => {
    const posted = installBridge(() => 'removed');
    await expect(findBridge().removeDocument('d4')).resolves.toBeUndefined();
    expect(posted).toStrictEqual([{ type: 'removeDocument', id: 'd4' }]);

    installBridge(() => 'ok');
    await expect(findBridge().removeDocument('d4')).rejects.toThrow(BAD_REPLY);
  });

  it('passes the error of a rejected message on unchanged', async () => {
    const error = new Error('DOCUMENT_SCAN_UNAVAILABLE');
    window.webkit = { messageHandlers: { native: { postMessage: async () => { throw error; } } } };
    const bridge = findBridge();
    await expect(bridge.scanDocument()).rejects.toBe(error);
    await expect(bridge.pickDocuments()).rejects.toBe(error);
    await expect(bridge.documentText('d1', 1)).rejects.toBe(error);
    await expect(bridge.removeDocument('d1')).rejects.toBe(error);
    await expect(bridge.hello()).rejects.toBe(error);
  });
});
