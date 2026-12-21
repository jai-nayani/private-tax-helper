// T-INT-06: the address of a picture of part of a page, in the form the app accepts.
import { describe, expect, it } from 'vitest';
import { cropUrl } from '../src/crops.ts';

describe('cropUrl', () => {
  it('holds the document, the page and the places, with at most two decimals and no minus sign', () => {
    expect(cropUrl('d2', 3, [0, 100.456, 200.5, 30], null)).toBe('/page-crop?document=d2&page=3&crop=0,100.46,200.5,30');
    expect(cropUrl('d1', 1, [-0.001, -5, 10.0001, 20], [1.005, 2, 3, 4])).toBe('/page-crop?document=d1&page=1&crop=0,0,10,20&mark=1,2,3,4');
  });
});
