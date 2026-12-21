// T-MOB-06: where a kept value is printed. Hand-made words only.
import { describe, expect, it } from 'vitest';
import * as reading from '../src/index.mjs';
import { levelled } from '../src/position.mjs';
import { gridPage, line, listPage, tilted, word } from './words.mjs';

const { keptRegions, pairRegions, readGuard } = reading;
const boxOfText = (words, text, n = 0) => words.filter((w) => w.text === text)[n].box;

describe('keptRegions', () => {
  it("gives one region equal to the word's box on a level grid page", () => {
    const words = gridPage();
    expect(keptRegions('W-2', 'box1', '1234.56', words)).toEqual([boxOfText(words, '1234.56')]);
    expect(keptRegions('W-2', 'box3', '5000.00', words)).toEqual([boxOfText(words, '5000.00')]);
  });

  it("gives only the box's own place when the amount is also printed under another caption", () => {
    const words = gridPage({ box1: '1234.56', box3: '1234.56' });
    expect(keptRegions('W-2', 'box1', '1234.56', words)).toEqual([boxOfText(words, '1234.56', 0)]);
    expect(keptRegions('W-2', 'box3', '1234.56', words)).toEqual([boxOfText(words, '1234.56', 1)]);
  });

  it('takes in both words of a split amount', () => {
    const words = [...line(50, 700, '1', 'Wages,', 'tips,', 'other'), word('$1,234', 100, 680, 36), word('.56', 137, 680, 16)];
    expect(keptRegions('W-2', 'box1', '1234.56', words)).toEqual([[100, 680, 53, 10]]);
  });

  it('gives the raw boxes of a tilted page, not the levelled ones', () => {
    const words = tilted(gridPage(), 4);
    expect(levelled(words)).not.toBe(words);
    expect(keptRegions('W-2', 'box1', '1234.56', words)).toEqual([boxOfText(words, '1234.56')]);
  });

  it('gives every place of the amount on a list page', () => {
    const words = listPage();
    expect(keptRegions('W-2', 'box1', '1234.56', words)).toEqual([boxOfText(words, '1234.56', 0), boxOfText(words, '1234.56', 1)]);
  });

  it('gives every place when the page shows no caption for the box', () => {
    const words = [word('12.00', 10, 10), word('12.00', 10, 100)];
    expect(keptRegions('W-2', 'box1', '12.00', words)).toHaveLength(2);
  });

  it('is never empty for a value the guard keeps', () => {
    for (const words of [gridPage(), listPage(), tilted(gridPage(), 3), [word('12.00', 10, 10)]]) {
      const result = readGuard('W-2', { box1: '1234.56', box3: '5000.00' }, words);
      for (const [key, entry] of Object.entries(result)) {
        if (entry.kept !== undefined && entry.kept !== null) expect(keptRegions('W-2', key, entry.kept, words).length).toBeGreaterThan(0);
      }
    }
  });
});

describe('pairRegions', () => {
  it('gives one region around the code and its amount', () => {
    const words = [word('D', 50, 500, 8), word('1,000.00', 70, 500, 50), word('9,999.00', 70, 400, 50)];
    expect(pairRegions('D', '1000.00', words)).toEqual([[50, 500, 70, 10]]);
    expect(pairRegions('E', '1000.00', words)).toEqual([]);
    expect(pairRegions('D', '9999.00', words)).toEqual([]);
  });

  it('gives the amount alone on a list page', () => {
    const words = [...listPage(), word('D', 50, 500, 8), word('77.00', 400, 500, 30)];
    expect(pairRegions('D', '77.00', words)).toEqual([[400, 500, 30, 10]]);
  });
});

it('index.d.mts names what index.mjs exports', async () => {
  const { readFileSync } = await import('node:fs');
  const declared = readFileSync(new URL('../src/index.d.mts', import.meta.url), 'utf8').match(/^export (?:const|function) (\w+)/gm);
  expect(declared.map((line_) => line_.split(' ')[2]).sort()).toEqual(Object.keys(reading).sort());
});
