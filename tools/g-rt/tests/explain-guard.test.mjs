// T-MOB-05b: the explanation guard (tools/g-rt/explain-guard.mjs), D-81. Offline. Synthetic only.
import { describe, expect, it } from 'vitest';
import { explainGuard } from '../explain-guard.mjs';

const sheet = {
  facts: [
    { key: 'taxYear', label: 'Tax year', value: '2026', kind: 'other' },
    { key: 'filingStatus', label: 'Filing status', value: 'Single', kind: 'other' },
    { key: 'agi', label: 'Adjusted gross income', value: '5023', kind: 'amount' },
    { key: 'refund', label: 'Refund', value: '52310', kind: 'amount' },
  ],
  connections: [],
};
const passes = (text) => expect(explainGuard(text, sheet)).toEqual({ ok: true });

describe('the explanation guard', () => {
  it('rejects a planted wrong number, naming it', () => {
    expect(explainGuard('Your refund is $52,311.', sheet)).toEqual({ ok: false, reason: 'NUMBER_NOT_IN_FACTS: $52,311' });
  });

  it('rejects a percentage, as the sign or as the word', () => {
    expect(explainGuard('About 5% of it is tax.', sheet).reason).toBe('PERCENT');
    expect(explainGuard('About five percent is tax.', sheet).reason).toBe('PERCENT');
  });

  it('rejects advice, in any case', () => {
    expect(explainGuard('You should file this.', sheet).reason).toBe('ADVICE');
    expect(explainGuard('you must keep the form.', sheet).reason).toBe('ADVICE');
    expect(explainGuard('I recommend waiting.', sheet).reason).toBe('ADVICE');
  });

  it('accepts a number written with commas when the fact is the same number', () => {
    passes('Your income is 5,023.');
    passes('Your income is $5,023.00.');
  });

  it('accepts the tax year, the form names, and the words for numbers up to ten', () => {
    passes('The tax year is 2026.');
    passes('Your W-2 and 1099-DIV forms are in the total.');
    passes('There are two steps.');
  });

  it('rejects a spelled-out number above ten, from eleven and from the scale words', () => {
    expect(explainGuard('There are eleven steps.', sheet).reason).toBe('NUMBER_WORD');
    expect(explainGuard('About five thousand dollars.', sheet).reason).toBe('NUMBER_WORD');
  });

  it('rejects more than 150 words and accepts 150', () => {
    expect(explainGuard('word '.repeat(151), sheet).reason).toBe('TOO_LONG');
    passes('word '.repeat(150));
  });

  it('rejects an empty text', () => {
    expect(explainGuard('', sheet).reason).toBe('EMPTY');
    expect(explainGuard('   ', sheet).reason).toBe('EMPTY');
  });
});
