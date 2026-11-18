// Dynamic part of the patch tests (T-ENG-16 for P-01, T-ENG-05 for P-02): the 300 seeded
// synthetic households of the T-ENG-04 audit run through the upstream dictionary and through the
// upstream dictionary with one patch applied, so each patch is measured on its own. Run with
// `corepack pnpm test:audit`. Offline and deterministic. It checks where a patch may change an
// amount, and in which direction; it takes no expected value from the engine.
import { describe, expect, it } from 'vitest';
import { AMOUNTS, HOUSEHOLDS } from '../../../tools/audit/audit.mjs';
import { buildHousehold, household, loadPlan, readAll } from '../../../tools/audit/households.mjs';
import { applyPatches, loadPatches } from '../scripts/build-dictionary.mjs';
import { readUpstreamDictionary } from '../scripts/read-dictionary.mjs';
import { loadEngine } from '../src/load.ts';
import { engineCents } from './irs-uat/checks.ts';

const cents = (text) => engineCents(text);
/** The upstream rules with one patch applied. */
const withOnly = (id) => loadEngine(applyPatches(readUpstreamDictionary(), loadPatches().filter((p) => p.id === id)).xml);

describe('P-01 over the T-ENG-04 synthetic households', () => {
  const plan = loadPlan();
  const shipped = withOnly('P-01');
  const upstream = loadEngine(readUpstreamDictionary());
  const probes = ['/treatFilersAsDependents', '/incomeTotal', '/earnedIncomeTotal'];
  const rows = [];
  for (let seed = 1; seed <= HOUSEHOLDS; seed += 1) {
    const hh = household(seed);
    const after = readAll(buildHousehold(shipped, plan, hh), [...AMOUNTS, ...probes]);
    const before = readAll(buildHousehold(upstream, plan, hh), AMOUNTS);
    const exposed = after.get('/treatFilersAsDependents') === 'true' && after.get('/incomeTotal') !== after.get('/earnedIncomeTotal');
    rows.push({ seed, exposed, after, before });
  }
  const exposed = rows.filter((r) => r.exposed);
  const changed = rows.filter((r) => AMOUNTS.some((p) => r.after.get(p) !== r.before.get(p)));

  it('every amount is complete with the patch', () => {
    for (const { seed, after } of rows) {
      for (const path of AMOUNTS) expect(after.get(path), `seed ${seed} ${path}`).toMatch(/^-?\d+\.\d{2}$/);
    }
  });
  it('no amount changes unless the filer is treated as a dependent and has income other than earned income', () => {
    expect(changed.filter((r) => !r.exposed).map((r) => r.seed)).toEqual([]);
  });
  it('where amounts change, the deduction is lower and taxable income and total tax are not lower; AGI is unchanged', () => {
    for (const { seed, after, before } of changed) {
      expect(cents(after.get('/standardDeduction')) < cents(before.get('/standardDeduction')), `seed ${seed}`).toBe(true);
      expect(cents(after.get('/taxableIncome')) >= cents(before.get('/taxableIncome')), `seed ${seed}`).toBe(true);
      expect(cents(after.get('/totalTax')) >= cents(before.get('/totalTax')), `seed ${seed}`).toBe(true);
      expect(after.get('/agi'), `seed ${seed}`).toBe(before.get('/agi'));
      expect(after.get('/incomeTotal'), `seed ${seed}`).toBe(before.get('/incomeTotal'));
    }
  });
  it('the households exercise the patch', () => {
    console.log(`P-01: ${exposed.length} of ${rows.length} households are dependent filers with unearned income; amounts change in ${changed.length}`);
    expect(changed.length).toBeGreaterThan(0);
  });
});

describe('P-02 over the T-ENG-04 synthetic households', () => {
  const plan = loadPlan();
  const patched = withOnly('P-02');
  const upstream = loadEngine(readUpstreamDictionary());
  const probes = ['/eligibleTaxpayersForSeniorDeduction', '/excessOverThresholdSeniorDeduction'];
  const rows = [];
  for (let seed = 1; seed <= HOUSEHOLDS; seed += 1) {
    const hh = household(seed);
    const after = readAll(buildHousehold(patched, plan, hh), [...AMOUNTS, ...probes]);
    const before = readAll(buildHousehold(upstream, plan, hh), AMOUNTS);
    const exposed = after.get('/eligibleTaxpayersForSeniorDeduction') !== '0' && cents(after.get('/excessOverThresholdSeniorDeduction')) > 0n;
    rows.push({ seed, exposed, after, before });
  }
  const exposed = rows.filter((r) => r.exposed);
  const changed = rows.filter((r) => AMOUNTS.some((p) => r.after.get(p) !== r.before.get(p)));

  it('every amount is complete with the patch', () => {
    for (const { seed, after } of rows) {
      for (const path of AMOUNTS) expect(after.get(path), `seed ${seed} ${path}`).toMatch(/^-?\d+\.\d{2}$/);
    }
  });
  it('no amount changes unless a senior is eligible and the income is over the threshold', () => {
    expect(changed.filter((r) => !r.exposed).map((r) => r.seed)).toEqual([]);
  });
  it('where amounts change, the senior deduction is at most a dollar lower, taxable income and total tax are not lower, and AGI is unchanged', () => {
    for (const { seed, after, before } of changed) {
      const drop = cents(before.get('/seniorDeduction')) - cents(after.get('/seniorDeduction'));
      expect(drop === 100n, `seed ${seed}`).toBe(true);
      expect(cents(after.get('/taxableIncome')) >= cents(before.get('/taxableIncome')), `seed ${seed}`).toBe(true);
      expect(cents(after.get('/totalTax')) >= cents(before.get('/totalTax')), `seed ${seed}`).toBe(true);
      expect(after.get('/agi'), `seed ${seed}`).toBe(before.get('/agi'));
    }
  });
  it('the households reach the phase-out', () => {
    console.log(`P-02: ${exposed.length} of ${rows.length} households have an eligible senior over the threshold; amounts change in ${changed.length}`);
    expect(exposed.length).toBeGreaterThan(0);
  });
});
