// T-ENG-12 P1 (BLUEPRINT L4): more withholding never lowers the refund. Withholding is a
// payment, so raising it can change only the two withholding amounts, total payments, the refund
// and the amount owed. The engine is compared with itself; no expected value is involved.
import { beforeAll, describe, expect, it } from 'vitest';
import { AMOUNT_FACTS } from '../../packages/engine/src/index.ts';
import { prng } from '../../tools/audit/households.mjs';
import { amountsOf, loadEngine, xml } from './engine.mjs';
import { breathe, PROPERTY_TIMEOUT_MS, RUNS, v1Household, YIELD_EVERY } from './generate.mjs';

const PAYMENTS = ['withholdingW2', 'withholding1099', 'totalPayments', 'refund', 'amountOwed'];
const BEFORE_PAYMENTS = Object.keys(AMOUNT_FACTS).filter((field) => !PAYMENTS.includes(field));
let engine;
beforeAll(() => { engine = loadEngine(xml()); });

describe('P1: more withholding', () => {
  it(`never lowers the refund or raises the amount owed, and changes nothing before the payments (${RUNS} households)`, async () => {
    let runs = 0;
    for (let seed = 1; seed <= RUNS; seed += 1) {
      if (seed % YIELD_EVERY === 0) await breathe();
      const base = v1Household(110_000 + seed);
      const more = structuredClone(base);
      const r = prng(120_000 + seed);
      const [doc, box] = r.pick([
        ...more.w2s.map((d) => [d, 'box2FederalWithheld']),
        ...more.f1099Int.map((d) => [d, 'box4FederalWithheld']),
        ...more.f1099Div.map((d) => [d, 'box4FederalWithheld']),
      ]);
      doc[box] = (doc[box] ?? 0) + r.int(1, 500_000);
      const [a, b] = [amountsOf(engine, base), amountsOf(engine, more)];
      const where = `seed ${seed}: ${doc.id} ${box}`;
      expect(b.refund >= a.refund, `${where}: refund ${a.refund} -> ${b.refund}`).toBe(true);
      expect(b.amountOwed <= a.amountOwed, `${where}: amount owed ${a.amountOwed} -> ${b.amountOwed}`).toBe(true);
      for (const field of BEFORE_PAYMENTS) expect(b[field], `${where}: ${field}`).toBe(a[field]);
      runs += 1;
    }
    expect(runs).toBe(RUNS);
  }, PROPERTY_TIMEOUT_MS);
});
