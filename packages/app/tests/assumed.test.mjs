// T-APP-06 (D-134): every input the engine assumes is zero has words, and an item the user does
// have is never listed as assumed absent.
import { describe, expect, it } from 'vitest';
import { ASSUMED, findingCode, SCOPE_RULES } from '../../engine/src/index.ts';
import { ASSUMPTIONS, assumedText } from '../src/assumed.ts';

describe('what we assumed you do not have', () => {
  it('names every path the engine assumes, once', () => {
    expect(ASSUMPTIONS.flatMap(({ paths }) => paths).sort()).toEqual([...ASSUMED].sort());
    expect(assumedText(ASSUMED, [])).toEqual(ASSUMPTIONS.map(({ text }) => text));
  });

  it('leaves an item out when a notice says the user has it', () => {
    const conservative = new Set(SCOPE_RULES.filter((rule) => rule.class === 'conservative').map((rule) => findingCode(rule.id)));
    for (const { text, named = [] } of ASSUMPTIONS) {
      for (const code of named) {
        expect(conservative, code).toContain(code);
        expect(assumedText(ASSUMED, [code])).not.toContain(text);
      }
    }
  });

  it('refuses a path it has no words for', () => {
    expect(() => assumedText(['/somethingNew'], [])).toThrow('/somethingNew');
    expect(assumedText([], [])).toEqual([]);
  });
});
