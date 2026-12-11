// T-MOB-05b: the scorer (tools/g-rt/score.mjs) on a result made here from the synthetic documents.
// A single-page W-2 is read with one box wrong, one left out and one filled though not printed; the
// counts must say so. Offline. Synthetic data only.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { centsToString } from '../../audit/households.mjs';
import { loadManifest, setJson } from '../build.mjs';
import { READ_BOXES } from '../boxes.mjs';
import { cleanAmount, toCents } from '../read-guard.mjs';
import { judgeRecord, renderReport, score, tally } from '../score.mjs';

const text = setJson();
const set = JSON.parse(text);
const setSha256 = createHash('sha256').update(text).digest('hex');
const manifest = loadManifest();
const catalog = JSON.parse(readFileSync(new URL('../../../ios/models/models.json', import.meta.url), 'utf8'));
const printedOn = (form, field) => Array.isArray(form.regions[field]) && form.regions[field].length > 0;

/** A single-page W-2 with at least three printed amount boxes and one that is not printed. */
function pickW2() {
  for (const doc of manifest.documents) {
    if (doc.kind !== 'pdf' || doc.pages !== 1 || doc.forms.length !== 1 || doc.forms[0].form !== 'W-2') continue;
    const form = doc.forms[0];
    const boxes = READ_BOXES['W-2'].filter((box) => box.pairs !== true);
    const printedKeys = boxes.filter((box) => printedOn(form, box.field)).map((box) => box.key);
    const unprinted = boxes.filter((box) => !printedOn(form, box.field)).map((box) => box.key);
    if (printedKeys.length >= 3 && unprinted.length >= 1) return { doc, form, printedKeys, unprinted };
  }
  throw new Error('no single-page W-2 with an unprinted box in the set');
}

describe('scoring one read', () => {
  const { doc, form, printedKeys, unprinted } = pickW2();
  const field = (key) => READ_BOXES['W-2'].find((box) => box.key === key).field;
  const words = Object.values(form.regions).flat().filter((place) => place.page === 1)
    .map((place) => ({ text: place.text, box: place.bbox }));
  const amountWords = words.map((entry) => cleanAmount(entry.text)).filter((value) => /^\d{1,10}(\.\d{1,2})?$/.test(value));
  const truthOf = (key) => BigInt(form.values[field(key)]);
  const wrongKey = printedKeys[0];
  const emptyKey = printedKeys[1];
  const extraKey = unprinted[0];
  const wrongValue = amountWords.find((value) => toCents(value) !== truthOf(wrongKey));
  const answer = {};
  for (const key of printedKeys) answer[key] = centsToString(form.values[field(key)]);
  answer[wrongKey] = wrongValue;
  answer[emptyKey] = null;
  answer[extraKey] = amountWords[0];
  const pairsPrinted = (Array.isArray(form.values.box12) ? form.values.box12 : [])
    .filter((_, index) => printedOn(form, `box12.${index}.code`) && printedOn(form, `box12.${index}.amount`)).length;
  const record = {
    option: 'A',
    document: doc.id,
    kind: doc.kind,
    page: 1,
    form: 'W-2',
    textMs: 1,
    pageSize: [612, 792],
    unit: 'pt',
    source: 'pdf-text',
    words: words.map((entry) => ({ text: entry.text, box: entry.box, confidence: 1 })),
    imagePixels: null,
    afterLoad: true,
    availableBefore: 1,
    thermal: 'nominal',
    report: { text: JSON.stringify(answer), promptTokens: 1, promptMs: 1, firstTokenMs: 1, generatedTokens: 1, generateMs: 1, stopReason: 'end-of-text', footprintPeak: 1 },
    error: null,
  };

  it('counts the printed boxes, one wrong, one empty, and one filled that is not printed', () => {
    const { after, before } = judgeRecord(record, manifest);
    const printedBoxes = printedKeys.length + pairsPrinted;
    const expected = { printed: printedBoxes, correct: printedKeys.length - 2, wrong: 1, empty: 1 + pairsPrinted, extra: 1 };
    expect(tally(after)).toEqual(expected);
    expect(tally(before)).toEqual(expected);
  });

  it('names the wrong box and the extra box in the rows', () => {
    const { after } = judgeRecord(record, manifest);
    expect(after.find((row) => row.box === wrongKey).outcome).toBe('wrong');
    expect(after.find((row) => row.box === emptyKey).outcome).toBe('empty');
    expect(after.find((row) => row.box === extraKey).outcome).toBe('extra');
  });

  it('judges a whole result, and rejects a result made with another set', () => {
    const result = {
      device: 'test', iOS: 'test', modelID: 'test-model', promptVersion: 'v1', setSha256, started: '2026-12-09T00:00:00Z',
      finished: true, limit: null, load: null, error: null, explain: [], read: [record],
    };
    const report = score({ result, set, setSha256, manifest, catalog });
    expect(report.options.A.criteria.map((row) => row.id)).toEqual(['1 Size', '2 Survives', '3 Reads', '4 Speed', '5 Explains']);
    expect(report.options.A.criteria[1].met).toBe('not met');
    expect(report.options.A.criteria[4].met).toBe('not met');
    expect(renderReport(report)).toContain('# T-MOB-05b: G-RT measurement, test-model');
    expect(() => score({ result: { ...result, setSha256: 'other' }, set, setSha256, manifest, catalog })).toThrow('SET_CHANGED');
  });

  it('counts an explanation with no first word as waiting for the whole answer, and marks one cut off', () => {
    const report0 = { text: '', promptTokens: 1, promptMs: 4_000, firstTokenMs: null, generatedTokens: 0, generateMs: 2_000, stopReason: 'end-of-text', footprintPeak: 1 };
    const report1 = { ...report0, text: 'Plain words', firstTokenMs: 1_000, stopReason: 'max-tokens' };
    const explain = [
      { id: 'e01', afterLoad: true, availableBefore: 1, thermal: 'nominal', report: report0, error: null },
      { id: 'e02', afterLoad: false, availableBefore: 1, thermal: 'nominal', report: report1, error: null },
    ];
    const result = { device: 'test', iOS: 'test', modelID: 'test-model', setSha256, finished: true, explain, read: [record] };
    const report = score({ result, set, setSha256, manifest, catalog });
    expect(report.explanationTimes.firstWord.max).toBe(6_000);
    expect(report.explanations[0].guard).toEqual({ ok: false, reason: 'EMPTY' });
    expect(renderReport(report)).toContain('Model text (cut off at the token limit): Plain words');
  });

  it('does not meet the survival criterion when the run did not finish', () => {
    const result = { device: 'test', iOS: 'test', modelID: 'test-model', setSha256, finished: false, explain: [], read: [record] };
    const report = score({ result, set, setSha256, manifest, catalog });
    expect(report.options.A.criteria[1].met).toBe('not met');
  });

  it('reports end-of-answer on the read and explanation paths without counting it as a cutoff', () => {
    const stopped = { ...record.report, stopReason: 'end-of-answer' };
    const read = { ...record, report: stopped };
    expect(judgeRecord(read, manifest)).toEqual(judgeRecord(record, manifest));
    const result = {
      device: 'test', iOS: 'test', modelID: 'test-model', setSha256, finished: true,
      read: [read], explain: [{ id: 'e01', report: { ...stopped, text: 'Plain words' } }],
    };
    const report = score({ result, set, setSha256, manifest, catalog });
    expect(report.explanations[0].stop).toBe('end-of-answer');
    expect(report.options.A.endedAtAnswer).toBe(1);
    expect(renderReport(report)).toContain('Reads with stop reason end-of-answer: 1.');
    expect(renderReport(report)).toContain('Model text (end-of-answer): Plain words');
    expect(renderReport(report)).not.toContain('cut off at the token limit');
  });

  describe('a run with the reading adapter (T-MOB-05d)', () => {
    const qwen = catalog.models.find((entry) => entry.id === 'qwen3.5-0.8b');
    const pinned = qwen.readingAdapter;
    const adapter = { file: pinned.file, bytes: pinned.bytes, sha256: pinned.sha256 };
    const modelBytes = qwen.files.find((file) => file.role === 'model').bytes;
    const pictured = { ...record, option: 'B', imagePixels: [1, 1] };
    const resultOf = (extra) => ({
      device: 'test', iOS: 'test', modelID: 'qwen3.5-0.8b', promptVersion: 'v1', setSha256, started: '2026-12-09T00:00:00Z',
      finished: true, limit: null, load: null, error: null, explain: [], read: [record, pictured], ...extra,
    });

    it('scores option A alone, with the adapter\'s size added to the model\'s', () => {
      const report = score({ result: resultOf({ readingAdapter: adapter }), set, setSha256, manifest, catalog });
      expect(Object.keys(report.options)).toEqual(['A']);
      expect(report.options.A.bytes).toBe(modelBytes + adapter.bytes);
      expect(report.options.A.criteria[0].met).toBe('met');
      expect(report.readingAdapter).toEqual(adapter);
      // The same result without the adapter scores both options, and A carries the model's size alone.
      const plain = score({ result: resultOf({}), set, setSha256, manifest, catalog });
      expect(Object.keys(plain.options)).toEqual(['A', 'B']);
      expect(plain.options.A.bytes).toBe(modelBytes);
    });

    it('names the adapter in the title and the SHA-256 in the report', () => {
      const text = renderReport(score({ result: resultOf({ readingAdapter: adapter }), set, setSha256, manifest, catalog }));
      expect(text).toContain(`# T-MOB-05b: G-RT measurement, qwen3.5-0.8b with reading adapter ${adapter.file}`);
      expect(text).toContain(adapter.sha256);
    });

    it('refuses an adapter whose SHA-256, size or file is not the one the catalogue pins', () => {
      for (const changed of [{ sha256: '0'.repeat(64) }, { bytes: adapter.bytes + 1 }, { file: 'other.gguf' }]) {
        const result = resultOf({ readingAdapter: { ...adapter, ...changed } });
        expect(() => score({ result, set, setSha256, manifest, catalog })).toThrow('ADAPTER_CHANGED');
      }
    });

    it('refuses an adapter for a model the catalogue gives none, or that it does not have at all', () => {
      const other = catalog.models.find((entry) => entry.readingAdapter === undefined).id;
      expect(() => score({ result: resultOf({ modelID: other, readingAdapter: adapter }), set, setSha256, manifest, catalog })).toThrow('ADAPTER_CHANGED');
      expect(() => score({ result: resultOf({ modelID: 'test-model', readingAdapter: adapter }), set, setSha256, manifest, catalog })).toThrow('ADAPTER_CHANGED');
    });

    it('scores a result without the field exactly as before', () => {
      const old = {
        device: 'test', iOS: 'test', modelID: 'test-model', promptVersion: 'v1', setSha256, started: '2026-12-09T00:00:00Z',
        finished: true, limit: null, load: null, error: null, explain: [], read: [record],
      };
      const report = score({ result: old, set, setSha256, manifest, catalog });
      expect(report).not.toHaveProperty('readingAdapter');
      expect(Object.keys(report.options)).toEqual(['A']);
      expect(report.options.A.criteria[0].measured).toBe('no model entry');
      expect(score({ result: { ...old, readingAdapter: null }, set, setSha256, manifest, catalog })).toEqual(report);
      expect(renderReport(report)).toContain('# T-MOB-05b: G-RT measurement, test-model\n');
      expect(renderReport(report)).not.toContain('reading adapter');
    });
  });
});
