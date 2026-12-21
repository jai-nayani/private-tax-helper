// T-INT-06: typed money. Strings in, strings out.
import { describe, expect, it } from 'vitest';
import { amountText, typedCents, dollarsText } from '../src/money.ts';

describe('typedCents', () => {
  it('takes dollars, with or without commas, a dollar sign and cents', () => {
    const cases = {
      0: '0', '0.00': '0', '0.05': '5', 7: '700', '12.34': '1234', '1234.56': '123456', '1,234.56': '123456', '$1,234.56': '123456',
      ' $ 99 ': '9900', '9999999999.99': '999999999999', '9,999,999,999.99': '999999999999', '007.00': '700',
    };
    for (const [text, cents] of Object.entries(cases)) expect([text, typedCents(text)]).toEqual([text, cents]);
  });

  it('takes nothing else', () => {
    for (const text of ['', ' ', '$', '-1', '+1', '1.2', '1.234', '1.', '.50', '1,23', '12,34.00', '1,234,56', '1 234', '1e3', 'abc', '12.34.56', '10000000000', '10,000,000,000.00', '1$']) {
      expect([text, typedCents(text)]).toEqual([text, null]);
    }
  });
});

describe('amountText', () => {
  it('writes cents with commas and two decimals', () => {
    const cases = { 0: '0.00', 5: '0.05', 100: '1.00', 123456: '1,234.56', 99999: '999.99', 100000000: '1,000,000.00', 999999999999: '9,999,999,999.99' };
    for (const [cents, text] of Object.entries(cases)) expect(amountText(cents)).toBe(text);
  });

  it('writes what typedCents reads back', () => {
    for (let digits = 1; digits <= 12; digits += 1) {
      const cents = '123456789012'.slice(0, digits);
      expect(typedCents(amountText(cents))).toBe(cents);
    }
  });
});

describe('dollarsText', () => {
  it('shows a whole-dollar amount of the engine, and nothing else', () => {
    expect([0, 100, 123400, 123456700].map(dollarsText)).toEqual(['$0', '$1', '$1,234', '$1,234,567']);
    for (const wrong of [1, 150, -100, 0.5, Number.NaN]) expect(() => dollarsText(wrong)).toThrow('whole dollars');
  });
});
