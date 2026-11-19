// T-ENG-12 P2 (BLUEPRINT L4): more wages never lowers total income. Raising a W-2's box 1, or
// adding a W-2, never lowers wages or total income. The engine is compared with itself.
import { beforeAll, describe, expect, it } from 'vitest';
import { prng } from '../../tools/audit/households.mjs';
import { amountsOf, loadEngine, xml } from './engine.mjs';
import { breathe, PROPERTY_TIMEOUT_MS, RUNS, v1Household, w2, YIELD_EVERY } from './generate.mjs';

let engine;
beforeAll(() => { engine = loadEngine(xml()); });

describe('P2: more wages', () => {
  it(`never lowers wages or total income (${RUNS} households)`, async () => {
    let runs = 0;
    for (let seed = 1; seed <= RUNS; seed += 1) {
      if (seed % YIELD_EVERY === 0) await breathe();
      const base = v1Household(210_000 + seed);
      const more = structuredClone(base);
      const r = prng(220_000 + seed);
      let change;
      if (r.chance(70)) {
        const doc = r.pick(more.w2s);
        const raise = r.int(1, 3_000_000);
        doc.box1Wages += raise;
        change = `${doc.id} box 1 +${raise}`;
      } else {
        const owner = more.filingStatus === 'marriedFilingJointly' && r.chance(50) ? 'spouse' : 'primary';
        more.w2s.push(w2(r, `w${more.w2s.length}`, owner, r.int(0, 3_000_000)));
        change = `a W-2 added for ${owner}`;
      }
      const [a, b] = [amountsOf(engine, base), amountsOf(engine, more)];
      const where = `seed ${seed}: ${change}`;
      expect(b.wages >= a.wages, `${where}: wages ${a.wages} -> ${b.wages}`).toBe(true);
      expect(b.totalIncome >= a.totalIncome, `${where}: total income ${a.totalIncome} -> ${b.totalIncome}`).toBe(true);
      runs += 1;
    }
    expect(runs).toBe(RUNS);
  }, PROPERTY_TIMEOUT_MS);
});
