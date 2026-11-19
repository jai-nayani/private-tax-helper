// T-ENG-12 P4 (BLUEPRINT L4): the refund and the amount owed are never both positive, and their
// difference is total payments minus total tax. The engine is compared with itself.
import { beforeAll, describe, expect, it } from 'vitest';
import { amountsOf, loadEngine, xml } from './engine.mjs';
import { breathe, PROPERTY_TIMEOUT_MS, RUNS, v1Household, YIELD_EVERY } from './generate.mjs';

let engine;
beforeAll(() => { engine = loadEngine(xml()); });

describe('P4: refund and amount owed', () => {
  it(`are never both positive, and refund - amount owed = total payments - total tax (${RUNS} households)`, async () => {
    let runs = 0;
    let refunds = 0;
    let owed = 0;
    for (let seed = 1; seed <= RUNS; seed += 1) {
      if (seed % YIELD_EVERY === 0) await breathe();
      const a = amountsOf(engine, v1Household(410_000 + seed));
      expect(a.refund > 0 && a.amountOwed > 0, `seed ${seed}: refund ${a.refund}, owed ${a.amountOwed}`).toBe(false);
      expect(a.refund - a.amountOwed, `seed ${seed}`).toBe(a.totalPayments - a.totalTax);
      if (a.refund > 0) refunds += 1;
      if (a.amountOwed > 0) owed += 1;
      runs += 1;
    }
    expect(runs).toBe(RUNS);
    // Both sides of the property are exercised.
    expect([refunds > 100, owed > 100]).toEqual([true, true]);
  }, PROPERTY_TIMEOUT_MS);
});
