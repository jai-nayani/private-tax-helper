// T-MOB-06: the page keeps only what the reading guard keeps of the model's answer. Synthetic only.
import { describe, expect, it } from 'vitest';
import { PROMPT_VERSION, READ_MAX_TOKENS, READ_SYSTEM, TEXT_LAYOUT, readUserTemplate } from '../../reading/src/index.mjs';
import { line, word } from '../../reading/tests/words.mjs';
import { parseReadPage } from '../src/native.ts';
import { guardReading, readForm } from '../src/reading.ts';

/** A small level W-2: boxes 1, 2, 10 and 11 with captions, box 10 blank. */
const words = [
  ...line(50, 700, '1', 'Wages,', 'tips,', 'other', 'compensation'),
  word('82965.02', 100, 680, 50),
  ...line(350, 700, '2', 'Federal', 'income', 'tax', 'withheld'),
  word('9000.00', 400, 680, 50),
  ...line(50, 600, '10', 'Dependent', 'care', 'benefits'),
  ...line(350, 600, '11', 'Nonqualified', 'plans'),
  word('1500.00', 400, 580, 50),
  word('D', 50, 500, 8),
  word('2000.00', 70, 500, 50),
];

const pageText = {
  page: 1, width: 612, height: 792, unit: 'pt', source: 'pdf-text',
  words: words.map(({ text, box }) => ({ text, bbox: box, confidence: 1 })),
};

const guard = (answer, stop = 'end-of-answer', form = 'W-2') => guardReading(form, typeof answer === 'string' ? answer : JSON.stringify(answer), pageText, stop);
const leftReason = (reading, key) => reading.left.find((box) => box.key === key)?.reason;

describe('guardReading', () => {
  it('drops a value that is printed nowhere, one from the wrong place and one wrongly formatted', () => {
    const reading = guard({ box1: '9999.99', box10: '1500.00', box3: '12,34.5x' });
    expect(leftReason(reading, 'box1')).toBe('NOT_IN_TEXT');
    expect(leftReason(reading, 'box10')).toBe('POSITION');
    expect(leftReason(reading, 'box3')).toBe('FORMAT');
    expect(reading.kept).toEqual([]);
  });

  it('keeps a printed value for its own box, with cents as a string and where it is', () => {
    const reading = guard({ box1: '82,965.02', box11: '1500.00' });
    expect(reading.kept).toMatchObject([
      { key: 'box1', field: 'box1Wages', amount: '82965.02', cents: '8296502', regions: [[100, 680, 50, 10]] },
      { key: 'box11', field: 'box11Nonqualified', amount: '1500.00', cents: '150000', regions: [[400, 580, 50, 10]] },
    ]);
    expect(reading.kept.map((box) => box.view.region)).toEqual([[100, 680, 50, 10], [400, 580, 50, 10]]);
    expect(leftReason(reading, 'box2')).toBeNull();
    expect(reading).toMatchObject({ form: 'W-2', page: 1, source: 'pdf-text', unit: 'pt', promptVersion: PROMPT_VERSION, cutShort: false });
  });

  it('keeps a printed box 12 pair with its region, and counts one whose code is not printed', () => {
    const reading = guard({ box12: [{ code: 'D', amount: '2000.00' }, { code: 'E', amount: '2000.00' }] });
    expect(reading.pairs).toMatchObject([{ code: 'D', amount: '2000.00', cents: '200000', regions: [[50, 500, 70, 10]] }]);
    expect(reading.pairs[0].view.region).toEqual([50, 500, 70, 10]);
    expect(reading.pairs[0].view.crop).toEqual([0, 480, 150, 50]);
    expect(reading.pairsLeft).toBe(1);
    expect(guard({ box12: 'none' }).pairsLeft).toBe(1);
    expect(guard({ box12: [] }).pairsLeft).toBe(0);
  });

  it('gives each empty box the part of the page that shows it, when the page has its caption', () => {
    const reading = guard({});
    expect(reading.left.find((box) => box.key === 'box10').crop).not.toBeNull();
    expect(reading.left.find((box) => box.key === 'box6').crop).toBeNull();
  });

  it('keeps nothing of an answer that is not JSON', () => {
    const reading = guard('I could not read this page.');
    expect(reading.kept).toEqual([]);
    expect(reading.pairs).toEqual([]);
    expect(reading.left.length).toBeGreaterThan(0);
    expect(reading.left.every((box) => box.reason === 'NOT_JSON')).toBe(true);
  });

  it('asks box 13 on a W-2 only, and says when the answer was cut short', () => {
    expect(guard({}).askBox13).toBe(true);
    expect(guard({}, 'end-of-text', '1099-INT').askBox13).toBe(false);
    expect(guard({}, 'end-of-text', '1099-DIV').askBox13).toBe(false);
    expect(['end-of-text', 'end-of-answer', 'max-tokens', 'cancelled'].map((stop) => guard({}, stop).cutShort)).toEqual([false, false, true, true]);
  });

  it('copies nothing else of the answer', () => {
    const reading = guard('Sure. Your refund is 4,000 dollars. {"box1": "82965.02", "note": "You owe nothing."} Trust me.');
    const all = JSON.stringify(reading);
    for (const text of ['refund', 'owe', 'Trust', 'Sure', 'note']) expect(all).not.toContain(text);
    expect(reading.kept).toHaveLength(1);
  });
});

describe('readForm', () => {
  it('asks the app for the page with the measured prompt and layout', async () => {
    const asked = [];
    const bridge = {
      async documentText(id, page) {
        asked.push(['documentText', id, page]);
        return pageText;
      },
      async readPage(request) {
        asked.push(['readPage', request]);
        return { text: '{"box1": "82965.02"}', stopReason: 'max-tokens' };
      },
    };
    const reading = await readForm(bridge, 'd3', 1, 'W-2');
    expect(reading.cutShort).toBe(true);
    expect(reading.kept.map((box) => box.key)).toEqual(['box1']);
    expect(asked).toEqual([
      ['documentText', 'd3', 1],
      ['readPage', { id: 'd3', page: 1, system: READ_SYSTEM, user: readUserTemplate('W-2'), maxTokens: READ_MAX_TOKENS, layout: TEXT_LAYOUT }],
    ]);
  });

  it('passes the app’s error on', async () => {
    const bridge = {
      documentText: async () => pageText,
      readPage: async () => {
        throw new Error('MODEL_NOT_BUNDLED');
      },
    };
    await expect(readForm(bridge, 'd1', 1, 'W-2')).rejects.toThrow('MODEL_NOT_BUNDLED');
  });
});

describe('parseReadPage', () => {
  it('accepts exactly text and stopReason', () => {
    expect(parseReadPage({ text: '{}', stopReason: 'end-of-answer' })).toEqual({ text: '{}', stopReason: 'end-of-answer' });
    for (const reply of [null, { text: '{}' }, { stopReason: 'end-of-text' }, { text: 1, stopReason: 'end-of-text' }, { text: '', stopReason: 'done' }, { text: '', stopReason: 'cancelled', x: 1 }]) {
      expect(() => parseReadPage(reply)).toThrow('BRIDGE_BAD_REPLY');
    }
  });
});
