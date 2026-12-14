// D-130 (s): the box 12 pair test of the position check (tools/g-rt/position.mjs) leaves list pages alone.
// A list stands the code and the amount a page's width apart, and a tilted photo puts them a line off.
// Offline. Synthetic data only: made-up words, nothing read from a document.
import { describe, expect, it } from 'vitest';
import { pairInPlace } from '../position.mjs';

const H = 20;
/** The words of a caption, one after the other from x, on the line at height y. */
function caption(text, x, y) {
  return text.split(' ').map((part, index) => ({ text: part, box: [x + index * 60, y, 50, H] }));
}
const CAPTIONS = ['1 Wages, tips, other compensation', '2 Federal income tax withheld', '3 Social security wages'];
/** A page with the three captions at the given left edges, and a code and an amount `rise` above the code's line. */
function page(lefts, rises, rise) {
  const words = CAPTIONS.flatMap((text, index) => caption(text, lefts[index], rises[index]));
  words.push({ text: 'DD', box: [500, 500, 30, H] }, { text: '$1,234.56', box: [1200, 500 + rise, 120, H] });
  return words;
}
const LIST = page([100, 100, 100], [900, 850, 800], 0);
const GRID = page([100, 700, 1300], [900, 900, 900], 0);

describe('the box 12 pair test', () => {
  it('keeps a pair printed on one line, on a list and on a grid', () => {
    expect(pairInPlace('DD', '1234.56', LIST)).toBe(true);
    expect(pairInPlace('DD', '1234.56', GRID)).toBe(true);
  });

  it('refuses a pair whose amount is a line and a half off on a grid', () => {
    expect(pairInPlace('DD', '1234.56', page([100, 700, 1300], [900, 900, 900], 1.5 * H))).toBe(false);
  });

  it('does not refuse that pair on a list page (the captions stand one under the other)', () => {
    expect(pairInPlace('DD', '1234.56', page([100, 100, 100], [900, 850, 800], 1.5 * H))).toBe(true);
  });

  it('still refuses a code that is not printed on the page, on a grid', () => {
    expect(pairInPlace('BB', '1234.56', GRID)).toBe(false);
  });
});
