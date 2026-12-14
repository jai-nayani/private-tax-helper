import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEFAULT_SEED } from '../documents/values.mjs';
import { READ_MAX_TOKENS, READ_SYSTEM, readUserTemplate } from '../g-rt/prompts.mjs';
import { parseReading, toCents } from '../g-rt/read-guard.mjs';
import { chatPrompt } from './chat.mjs';
import { makeExamples, preparePages } from './examples.mjs';
import { renderValidation, scoreValidation } from './score-validation.mjs';

const place = (text, page = 1) => [{ page, text, bbox: [10, 20, 30, 9] }];
const truth = {
  form: 'W-2',
  values: { box1Wages: 123456, box12: [{ code: 'D', amount: 999 }, { code: 'DD', amount: 5070 }] },
  regions: {
    box1Wages: place('$1,234.56'),
    'box12.1.code': place('DD'),
    'box12.1.amount': place('$50.70'),
  },
};
const pdf = (id, layout = 'w2-grid') => ({
  id, layout, kind: 'pdf', pages: 1, sha256: '1'.repeat(64), forms: [structuredClone(truth)],
});
const picture = (id, kind, source) => ({
  id, kind, source, page: 1, sha256: (kind === 'photo' ? '3' : '4').repeat(64),
});
const excerpt = (document, layout = 'w2-grid', kind = 'pdf') => ({
  document, layout, kind, page: 1, pageSize: [612, 792], source: kind === 'pdf' ? 'pdf-text' : 'vision',
  text: '1 Wages\n$1,234.56\nDD $50.70',
  // The code DD and its amount are printed on one line, as on a page (the position check, D-130 n).
  words: [['$1,234.56', 10, 20], ['DD', 10, 40], ['$50.70', 50, 40], ['2.00', 10, 60]].map(([text, x, y]) => ({
    text, box: [x, y, 30, 10], confidence: 1,
  })),
});
const manifest = (documents, extra = {}) => ({
  seed: DEFAULT_SEED + 1, split: 'train', count: documents.length, documents, ...extra,
});
const dev = { documents: [{ sha256: '2'.repeat(64) }] };

describe('v3 prompt and examples', () => {
  it('uses the exact ChatML turns and catalog prefix', () => {
    const catalog = JSON.parse(readFileSync(new URL('../../ios/models/models.json', import.meta.url), 'utf8'));
    const { assistantPrefix } = catalog.models.find((model) => model.id === 'qwen3.5-0.8b');
    expect(chatPrompt('system words', 'user words')).toBe(
      '<|im_start|>system\nsystem words<|im_end|>\n<|im_start|>user\nuser words<|im_end|>\n<|im_start|>assistant\n' +
      assistantPrefix,
    );
  });

  it('derives answers and prompt from the printed regions and each image source', () => {
    const image = { id: 'b', kind: 'scan', sha256: '3'.repeat(64), source: 'source-b', page: 1 };
    const docs = manifest([image, pdf('a')], { sources: [pdf('source-b')] });
    const page = { ...excerpt('b', 'w2-grid', 'scan'), text: 'OCR literal $& inserted verbatim' };
    const [first, second] = makeExamples(docs, [page, excerpt('a')], dev);
    expect(first.document).toBe('a');
    expect(second).toMatchObject({ document: 'b', page: 1, form: 'W-2', kind: 'scan', split: 'train', maxTokens: READ_MAX_TOKENS });
    expect(second.prompt).toBe(chatPrompt(READ_SYSTEM, readUserTemplate('W-2').replace('{{TEXT}}', () => page.text)));
    const parsed = parseReading(second.target);
    expect(second.target).toBe(`${JSON.stringify(parsed)}<|im_end|>`);
    expect(parsed).toEqual({
      box1: '1234.56', box2: null, box3: null, box4: null, box5: null, box6: null, box10: null, box11: null,
      box12: [{ code: 'DD', amount: '50.70' }],
    });
    expect(toCents(parsed.box1)).toBe(BigInt(truth.values.box1Wages));
    expect(toCents(parsed.box12[0].amount)).toBe(BigInt(truth.values.box12[1].amount));
  });

  it('with visibleOnly answers only the values the reading guard would keep for the words, and without it every printed value', () => {
    const image = { id: 'b', kind: 'scan', sha256: '3'.repeat(64), source: 'source-b', page: 1 };
    const docs = manifest([image], { sources: [pdf('source-b')] });
    // Words one to a line, or all on one line, as the guard sees boxes: [x, y, width, height].
    const wordsOf = (texts, oneLine = false) => texts.map((text, i) => ({
      text, box: [10 + (oneLine ? i * 35 : 0), 20 + (oneLine ? 0 : i * 20), 30, 10], confidence: 1,
    }));
    const answer = (words, options) => parseReading(
      makeExamples(docs, [{ ...excerpt('b', 'w2-grid', 'scan'), words }], dev, options)[0].target);
    const none = { box1: null, box2: null, box3: null, box4: null, box5: null, box6: null, box10: null, box11: null };
    const only = { visibleOnly: true };

    // Both values are on the page: the answer is as without the option.
    expect(answer(wordsOf(['$1,234.56', 'DD', '$50.70']), only)).toEqual({ ...none, box1: '1234.56', box12: [{ code: 'DD', amount: '50.70' }] });
    // The pair's amount is not: the pair is left out, the box stays.
    expect(answer(wordsOf(['$1,234.56', 'DD', '$5O.70']), only)).toEqual({ ...none, box1: '1234.56', box12: [] });
    // The pair's code is not: the pair is left out too.
    expect(answer(wordsOf(['$1,234.56', 'D0', '$50.70']), only)).toEqual({ ...none, box1: '1234.56', box12: [] });
    // Box 1 is not (a longer number ends with its digits): null; the pair stays.
    expect(answer(wordsOf(['$11,234.56', 'DD', '$50.70']), only)).toEqual({ ...none, box12: [{ code: 'DD', amount: '50.70' }] });
    // The guard's own rule: neighbours on one line count as one word.
    expect(answer(wordsOf(['$1,234', '.56', 'DD', '$50.70'], true), only)).toEqual({ ...none, box1: '1234.56', box12: [{ code: 'DD', amount: '50.70' }] });
    // The same neighbours on two lines do not.
    expect(answer(wordsOf(['$1,234', '.56', 'DD', '$50.70']), only)).toEqual({ ...none, box12: [{ code: 'DD', amount: '50.70' }] });
    // No words at all.
    expect(answer([], only)).toEqual({ ...none, box12: [] });
    // Without the option the words do not matter, as before.
    expect(answer([])).toEqual({ ...none, box1: '1234.56', box12: [{ code: 'DD', amount: '50.70' }] });
    expect(answer([], { visibleOnly: false })).toEqual(answer([]));
  });

  it('prepares both pictures of one PDF and validates the emitted entry count', () => {
    const source = pdf('a');
    const documents = [picture('a-photo', 'photo', source.id), picture('a-scan-2', 'scan', source.id)];
    const heavy = manifest(documents, { imageMix: 'heavy', sources: [source] });
    const text = documents.map(({ id, kind }) => excerpt(id, source.layout, kind));
    const { pages, truthManifest } = preparePages(heavy, text, dev);
    expect(pages.map(({ document, kind, form, printedPage }) => [document, kind, form, printedPage])).toEqual([
      ['a-photo', 'photo', 'W-2', 1], ['a-scan-2', 'scan', 'W-2', 1],
    ]);
    expect(truthManifest.documents).toEqual([...documents, source]);
    expect(() => preparePages({ ...heavy, count: 1 }, text, dev)).toThrow('TRAIN_COUNT: manifest length differs');
  });

  it('applies the training size limit to drawn PDFs in a heavy manifest', () => {
    const sources = Array.from({ length: 2501 }, (_, i) => pdf(`w2-${i}`));
    const documents = sources.flatMap(({ id }) => [picture(`${id}-photo`, 'photo', id), picture(`${id}-scan-2`, 'scan', id)]);
    const text = documents.map(({ id, kind }) => excerpt(id, 'w2-grid', kind));
    const { pages } = preparePages(manifest(documents, { imageMix: 'heavy', sources }), text, dev);
    expect(pages).toHaveLength(5002);
  });

  it('uses each consolidated form only on the page where its regions print', () => {
    const doc = { ...pdf('combined', 'consolidated'), pages: 2, forms: [
      { form: '1099-INT', values: { box1Interest: 500 }, regions: { box1Interest: place('5.00') } },
      { form: '1099-DIV', values: { box1aOrdinary: 300 }, regions: { box1aOrdinary: place('3.00', 2) } },
    ] };
    const page = excerpt(doc.id, doc.layout);
    const rows = makeExamples(manifest([doc]), [{ ...page, page: 2 }, page], dev);
    expect(rows.map(({ page, form }) => [page, form])).toEqual([[1, '1099-INT'], [2, '1099-DIV']]);
  });

  it('refuses gate data, training on a held-out layout, and cents that disagree with the text', () => {
    const doc = pdf('a');
    expect(() => makeExamples(manifest([doc], { seed: DEFAULT_SEED }), [excerpt('a')], dev)).toThrow('TRAIN_SEED');
    expect(() => makeExamples(manifest([{ ...doc, sha256: dev.documents[0].sha256 }]), [excerpt('a')], dev)).toThrow('TRAIN_GATE_DOCUMENT');
    expect(() => makeExamples(manifest([pdf('a', 'w2-four-up')]), [excerpt('a', 'w2-four-up')], dev)).toThrow('TRAIN_HELD_OUT');
    doc.forms[0].values.box1Wages += 1;
    expect(() => makeExamples(manifest([doc]), [excerpt('a')], dev)).toThrow('TRAIN_PRINTED_VALUE');
    expect(() => makeExamples(manifest([doc]), [], dev)).toThrow('TRAIN_MISSING_PAGE_TEXT');
  });
});

describe('validation shares and stop reasons', () => {
  it('counts a perfect, wrong, extra and non-JSON answer with the gate guard', () => {
    const docs = [pdf('a'), pdf('b'), pdf('c', 'w2-four-up'), pdf('d', 'w2-four-up')];
    const prepared = preparePages(manifest(docs, { split: 'validation' }),
      docs.map((doc) => excerpt(doc.id, doc.layout)), dev);
    const good = '{"box1":"1234.56","box12":[{"code":"DD","amount":"50.70"}]}';
    const answers = [good, good.replace('1234.56', '2.00'), good.replace(',"box12"', ',"box2":"2.00","box12"'), 'unfinished'];
    const labels = docs.map(({ id }) => ({ document: id, page: 1, form: 'W-2' }));
    const predictions = labels.map((label, i) => ({ ...label, text: answers[i] }));
    const stops = labels.map((label, i) => ({ ...label, stopReason: ['end-of-answer', 'end-of-text', 'end-of-answer', 'max-tokens'][i] }));
    const report = scoreValidation(prepared, predictions, stops);
    expect(report.get('Overall')).toEqual({ answers: 4, printed: 8, correct: 5, wrong: 1, extra: 1, empty: 2, notJson: 1, tokenLimit: 1 });
    expect(report.get('Trained layouts')).toMatchObject({ printed: 4, correct: 3, wrong: 1 });
    expect(report.get('Held-out layouts')).toMatchObject({ printed: 4, correct: 2, extra: 1 });
    expect(report.get('Kind: pdf')).toEqual(report.get('Overall'));
    expect(renderValidation('sample.jsonl', report)).toContain('| Overall | 4 | 8 | 5 | 1 | 1 | 2 | 62.5% | 25.0% | 1 | 1 |');
    expect(() => scoreValidation(prepared, predictions, stops.slice(1))).toThrow('VALIDATION_MISSING');
  });
});
