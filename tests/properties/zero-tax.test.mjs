// T-ENG-12 P3 (BLUEPRINT L4): zero taxable income means zero tax. On low-income households,
// whenever taxable income is 0, the tax and the total tax are 0. The premise must hold often
// enough for the property to mean something.
import { beforeAll, describe, expect, it } from 'vitest';
import { amountsOf, loadEngine, xml } from './engine.mjs';
import { breathe, PROPERTY_TIMEOUT_MS, RUNS, v1Household, YIELD_EVERY } from './generate.mjs';

const MIN_PREMISE = 300;
let engine;
beforeAll(() => { engine = loadEngine(xml()); });

describe('P3: zero taxable income', () => {
  it(`means zero tax and zero total tax (${RUNS} households, at least ${MIN_PREMISE} with no taxable income)`, async () => {
    let runs = 0;
    let premise = 0;
    for (let seed = 1; seed <= RUNS; seed += 1) {
      if (seed % YIELD_EVERY === 0) await breathe();
      const a = amountsOf(engine, v1Household(310_000 + seed, 'low'));
      if (a.taxableIncome === 0) {
        premise += 1;
        expect([a.taxBeforeCredits, a.totalTax], `seed ${seed}`).toEqual([0, 0]);
      }
      runs += 1;
    }
    expect(runs).toBe(RUNS);
    expect(premise).toBeGreaterThanOrEqual(MIN_PREMISE);
  }, PROPERTY_TIMEOUT_MS);
});
