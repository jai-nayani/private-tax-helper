// T-INT-06: the crop the confirm screen shows. Hand-made words only.
import { describe, expect, it } from 'vitest';
import { captionView, keptRegions, pairView, valueView } from '../src/index.mjs';
import { gridPage, line, listPage, tilted, word } from './words.mjs';

const PAGE = { width: 612, height: 792 };
const boxOfText = (words, text, n = 0) => words.filter((w) => w.text === text)[n].box;
const holds = ([x, y, width, height], [bx, by, bwidth, bheight]) => bx >= x - 0.01 && by >= y - 0.01 && bx + bwidth <= x + width + 0.01 && by + bheight <= y + height + 0.01;
const inPage = ([x, y, width, height]) => x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= PAGE.width + 0.01 && y + height <= PAGE.height + 0.01;

describe('valueView', () => {
  it('shows the amount with all of its caption', () => {
    const words = gridPage();
    const view = valueView('W-2', 'box1', '1234.56', words, PAGE);
    expect(view.region).toEqual(boxOfText(words, '1234.56'));
    for (const text of ['Wages,', 'tips,', 'other', '1234.56']) expect(holds(view.crop, boxOfText(words, text))).toBe(true);
    expect(holds(view.crop, boxOfText(words, '5000.00'))).toBe(false);
  });

  it('shows each box its own place, on a grid page and on a list page', () => {
    for (const words of [gridPage({ box1: '1234.56', box3: '1234.56' }), listPage()]) {
      const first = valueView('W-2', 'box1', '1234.56', words, PAGE);
      const third = valueView('W-2', 'box3', '1234.56', words, PAGE);
      expect(first.region).toEqual(boxOfText(words, '1234.56', 0));
      expect(third.region).toEqual(boxOfText(words, '1234.56', 1));
    }
  });

  it('gives raw boxes on a tilted page, the region being one of keptRegions', () => {
    const words = tilted(gridPage(), 4);
    const view = valueView('W-2', 'box1', '1234.56', words, PAGE);
    expect(view.region).toEqual(boxOfText(words, '1234.56'));
    expect(keptRegions('W-2', 'box1', '1234.56', words)).toContainEqual(view.region);
  });

  it('uses a fixed margin when the page has no caption for the box', () => {
    const words = [word('12.00', 300, 400, 30)];
    expect(valueView('W-2', 'box1', '12.00', words, PAGE)).toEqual({ region: [300, 400, 30, 10], crop: [180, 380, 210, 70] });
  });

  it('is null when the amount is not printed', () => {
    expect(valueView('W-2', 'box1', '77.00', gridPage(), PAGE)).toBeNull();
  });

  it('keeps the crop inside the page', () => {
    const words = [word('12.00', 2, 785, 30, 6)];
    expect(inPage(valueView('W-2', 'box1', '12.00', words, PAGE).crop)).toBe(true);
  });
});

describe('captionView', () => {
  it('stops at the next caption of the row, and runs to the page edge when there is none', () => {
    const words = [
      ...line(50, 700, '1', 'Wages,', 'tips,', 'other'),
      ...line(350, 700, '2', 'Federal', 'income', 'tax'),
    ];
    const first = captionView('W-2', 'box1', words, PAGE).crop;
    // The next caption begins at its first word after the box number.
    expect(first[0] + first[2]).toBeCloseTo(boxOfText(words, 'Federal')[0], 5);
    const second = captionView('W-2', 'box2', words, PAGE).crop;
    expect(second[0] + second[2]).toBe(PAGE.width);
    expect(inPage(first)).toBe(true);
  });

  it('is wide on a list page, and null without a caption', () => {
    const words = listPage();
    const crop = captionView('W-2', 'box3', words, PAGE).crop;
    expect(crop[0] + crop[2]).toBe(PAGE.width);
    expect(holds(crop, boxOfText(words, '1234.56', 1))).toBe(true);
    expect(captionView('W-2', 'box6', words, PAGE)).toBeNull();
  });
});

describe('pairView', () => {
  it('shows the row around a pair', () => {
    const words = [word('D', 100, 500, 8), word('1,000.00', 120, 500, 50)];
    expect(pairView('D', '1000.00', words, PAGE)).toEqual({ region: [100, 500, 70, 10], crop: [20, 480, 180, 50] });
    expect(pairView('E', '1000.00', words, PAGE)).toBeNull();
  });

  it('shows the whole line of a list page', () => {
    const words = [...listPage(), word('D', 50, 500, 8), word('77.00', 400, 500, 30)];
    expect(pairView('D', '77.00', words, PAGE).crop).toEqual([0, 470, PAGE.width, 70]);
  });
});
