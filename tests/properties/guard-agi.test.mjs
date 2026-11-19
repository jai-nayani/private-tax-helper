// T-ENG-07 (D-112): the scope guard's AGI is the engine's. The guard compares AGI with the D-60
// ceiling before the engine runs, so it forms AGI itself (guardAgiCents); on 1,000 seeded v1
// households it must equal the engine's own `agi`. On those households, which have no screening
// answer yes and no box 12 entry, the guard may refuse only for the income ceiling (H-01).
// Compares the guard with the engine, so no expected value is involved (AGENTS.md Never 12).
import { beforeAll, describe, expect, it } from 'vitest';
import { guardAgiCents, scopeGuard } from '../../packages/engine/src/index.ts';
import { amountsOf, loadEngine, xml } from './engine.mjs';
import { breathe, PROPERTY_TIMEOUT_MS, RUNS, v1Household, YIELD_EVERY } from './generate.mjs';

// The refusal branch must be exercised: 7 of these 1,000 households are over the ceiling.
const MIN_REFUSED = 5;
let engine;
beforeAll(() => { engine = loadEngine(xml()); });

describe('the guard\'s AGI (T-ENG-07)', () => {
  it(`equals the engine's on ${RUNS} households, and the guard refuses them only for the income ceiling (at least ${MIN_REFUSED} times)`, async () => {
    let runs = 0;
    let refused = 0;
    for (let seed = 1; seed <= RUNS; seed += 1) {
      if (seed % YIELD_EVERY === 0) await breathe();
      const input = v1Household(710_000 + seed);
      expect([seed, guardAgiCents(input)]).toEqual([seed, amountsOf(engine, input).agi]);
      const codes = scopeGuard(input).refusals.map((finding) => finding.code);
      if (codes.length > 0) refused += 1;
      for (const code of codes) expect([seed, code]).toEqual([seed, expect.stringMatching(/^H-01-(AGI|BOX5|BOX5JOINT)$/)]);
      runs += 1;
    }
    expect(runs).toBe(RUNS);
    expect(refused).toBeGreaterThanOrEqual(MIN_REFUSED);
  }, PROPERTY_TIMEOUT_MS);
});
