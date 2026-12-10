// T-MOB-05b: the reading guard and the parsing of the model's answer (tools/g-rt/read-guard.mjs).
// Offline. Synthetic data only.
import { describe, expect, it } from 'vitest';
import { W2_BOX12_CODES_2026 } from '../../../packages/contracts/src/index.ts';
import { canonical, cleanAmount, parseReading, readGuard, toCents } from '../read-guard.mjs';

/** A word on a line at height y, with its box as the app saves it: [x, y, width, height]. */
const word = (text, x, y = 0) => ({ text, box: [x, y, 40, 10] });

describe('parsing the answer', () => {
  it('keeps a number as its source text, so 87908.29 stays 87908.29', () => {
    const parsed = parseReading('Here: {"box1": 87908.29, "box2": "16702.58"} done');
    expect(parsed.box1).toBe('87908.29');
    expect(typeof parsed.box1).toBe('string');
    expect(parsed.box2).toBe('16702.58');
  });

  it('gives null when there is no object in the text', () => {
    expect(parseReading('no answer here')).toBeNull();
    expect(parseReading('[1, 2]')).toBeNull();
    expect(parseReading('{"box1": }')).toBeNull();
  });
});

describe('the amounts', () => {
  it('keeps an amount printed as "$" and "82,965.02" in two words on one line', () => {
    const words = [word('$', 300), word('82,965.02', 310)];
    expect(readGuard('W-2', { box1: '82965.02' }, words).box1).toEqual({ proposed: '82965.02', kept: '82965.02', reason: null });
    expect(readGuard('W-2', { box1: '$82,965.02' }, words).box1.kept).toBe('82965.02');
  });

  it('keeps a number from the parsed answer that is printed on the page', () => {
    const reading = parseReading('{"box1": 87908.29}');
    expect(readGuard('W-2', reading, [word('87908.29', 0)]).box1.kept).toBe('87908.29');
  });

  it('refuses a value that is not printed on the page', () => {
    expect(readGuard('W-2', { box1: '1234.56' }, [word('87908.29', 0)]).box1).toEqual({ proposed: '1234.56', kept: null, reason: 'NOT_IN_TEXT' });
  });

  it('refuses a value that is not an amount, keeping the raw text as proposed', () => {
    expect(readGuard('W-2', { box1: '1,234.567' }, [word('1,234.567', 0)]).box1).toEqual({ proposed: '1,234.567', kept: null, reason: 'FORMAT' });
  });

  it('proposes nothing for an empty or missing box', () => {
    expect(readGuard('W-2', {}, []).box1).toEqual({ proposed: null, kept: null, reason: null });
    expect(readGuard('W-2', { box1: null }, []).box1).toEqual({ proposed: null, kept: null, reason: null });
    expect(readGuard('W-2', { box1: '  ' }, []).box1).toEqual({ proposed: null, kept: null, reason: null });
  });

  it('gives NOT_JSON for every box when there is no answer', () => {
    const guarded = readGuard('1099-INT', null, []);
    expect(guarded.box1).toEqual({ proposed: null, kept: null, reason: 'NOT_JSON' });
    expect(guarded.box8.reason).toBe('NOT_JSON');
  });
});

describe('the W-2 box 12 pairs', () => {
  const code = W2_BOX12_CODES_2026[0];

  it('refuses a code that is not one of the 2026 codes', () => {
    const guarded = readGuard('W-2', { box12: [{ code: 'ZZ', amount: '1.00' }] }, [word('1.00', 0)]);
    expect(guarded.box12.pairs[0].reason).toBe('CODE');
    expect(guarded.box12.pairs[0].kept).toBeNull();
  });

  it('refuses a valid code that is not printed on the page', () => {
    const guarded = readGuard('W-2', { box12: [{ code, amount: '1.00' }] }, [word('1.00', 0)]);
    expect(guarded.box12.pairs[0].reason).toBe('CODE_NOT_IN_TEXT');
  });

  it('keeps a pair whose code and amount are printed', () => {
    const guarded = readGuard('W-2', { box12: [{ code: code.toLowerCase(), amount: '1.00' }] }, [word(code, 0), word('1.00', 50)]);
    expect(guarded.box12.pairs[0].kept).toEqual({ code, amount: '1.00' });
  });
});

describe('the cents and the canonical decimal', () => {
  it('turns an amount into cents with integers only', () => {
    expect(toCents('82965.02')).toBe(8_296_502n);
    expect(toCents('5')).toBe(500n);
    expect(toCents('0.5')).toBe(50n);
    expect(() => toCents('1.234')).toThrow('NOT_AN_AMOUNT');
  });

  it('writes a decimal in one canonical form', () => {
    expect(canonical('0082.50')).toBe('82.5');
    expect(canonical('0.00')).toBe('0');
    expect(canonical('1200')).toBe('1200');
    expect(cleanAmount('$ 1,234.56')).toBe('1234.56');
  });
});
