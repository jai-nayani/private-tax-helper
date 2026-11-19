// T-ENG-05: the engine's amounts are those of a filer who rounds to whole dollars (D-97, D-105).
// Offline and deterministic. Every expected value comes from the verifier's whole-dollar return,
// tests/fixtures/hand/tools/rules.mjs work() (T-VER-01), never from the engine.
import { describe, expect, it } from 'vitest';
import { work } from '../../../tests/fixtures/hand/tools/rules.mjs';
import { appendOverlays, applyPatches, loadOverlays, loadPatches } from '../scripts/build-dictionary.mjs';
import { readDictionary, readUpstreamDictionary } from '../scripts/read-dictionary.mjs';
import { CENTS_NOTES, CREDIT_FIELDS, TEST_HOUSEHOLDS, centsIn, compare, readShipped, roundingHousehold, staticInventory } from '../../../tools/audit/rounding.mjs';
import { computeReturn } from '../src/compute.ts';
import { loadEngine } from '../src/load.ts';

const { info } = readShipped();
const passGuard = () => ({ refusals: [], notices: [] });
let shipped;
const engine = () => (shipped ??= loadEngine(readDictionary()));
/** The shipped dictionary without one patch, to show that the patch is what makes the difference. */
const without = (id) => loadEngine(appendOverlays(applyPatches(readUpstreamDictionary(), loadPatches().filter((p) => p.id !== id)).xml, loadOverlays()));

const noBox13 = { statutoryEmployee: false, retirementPlan: false, thirdPartySickPay: false };
const w2 = (box1) => ({ id: 'w', owner: 'primary', box1Wages: box1, box2FederalWithheld: 0, box3SsWages: box1, box4SsWithheld: 0, box5MedicareWages: box1, box6MedicareWithheld: 0, box12: [], box13: noBox13 });
const single = (primary, w2s, f1099Int = []) => ({
  schemaVersion: 1, taxYear: 2026, filingStatus: 'single', primary: { blind: false, claimedOnAnotherReturn: false, hasValidSsn: true, ...primary },
  dependents: { childTaxCreditChildren: 0, otherDependents: 0 }, w2s, f1099Int, f1099Div: [],
});

describe('two lines that both round up (T-ENG-10 finding; the adapter writes whole-dollar lines, D-105)', () => {
  // Line 1a 30,000.50 and line 2b 100.50: a filer who rounds enters 30,001 and 101.
  const input = single({ age65OrOlder: false }, [w2(3_000_050)], [{ id: 'i', owner: 'primary', box1Interest: 10_050 }]);
  it('total income, AGI and taxable income are those of the verifier\'s return', () => {
    const { x } = work(input);
    const { amounts } = computeReturn(engine(), input, info, passGuard);
    for (const field of ['wages', 'taxableInterest', 'totalIncome', 'agi', 'taxableIncome', 'taxBeforeCredits', 'totalTax']) expect(amounts[field], field).toBe(x[field]);
  });
});

describe('Schedule 1-A line 40 that ends in exactly 50 cents (patch P-02)', () => {
  // A senior with MAGI $25 over the $75,000 threshold: line 40 is 6% of $25 = $1.50.
  const input = single({ age65OrOlder: true, seniorDeductionEligible: true }, [w2(7_502_500)]);
  it('the senior deduction is that of the verifier\'s return', () => {
    const { x, L } = work(input);
    expect(L.senior.l39).toBe(2_500);
    const { amounts } = computeReturn(engine(), input, info, passGuard);
    for (const field of ['seniorDeduction', 'totalDeductions', 'taxableIncome', 'totalTax']) expect(amounts[field], field).toBe(x[field]);
  });
  it('without P-02 it is a dollar more', () => {
    const { x } = work(input);
    const { amounts } = computeReturn(without('P-02'), input, info, passGuard);
    expect(amounts.seniorDeduction - x.seniorDeduction).toBe(100);
  });
});

describe(`${TEST_HOUSEHOLDS} seeded households with cents, against the verifier's return`, () => {
  const seeds = Array.from({ length: TEST_HOUSEHOLDS }, (_, i) => i + 1);
  const results = new Map();
  const result = (seed) => {
    if (!results.has(seed)) results.set(seed, compare(engine(), info, roundingHousehold(seed)));
    return results.get(seed);
  };
  it.each(seeds)('seed %i: every amount compared agrees', (seed) => {
    const r = result(seed);
    if (r.outside) return;
    // In the line 20 class (Schedule 8812 line 20 with cents in the verifier's return) the four
    // amounts the credit moves are left out, never given a tolerance. Part II-B households are
    // compared on all 24 since patch P-03 (T-ENG-15).
    expect(r.fields).toBe(r.cls === null ? 24 : 24 - CREDIT_FIELDS.length);
    expect(r.diffs).toEqual([]);
  });
  it('cover what the audit is about: lines with cents, two or more at once, and every class', () => {
    const rows = seeds.map((seed) => ({ ...result(seed), cents: centsIn(roundingHousehold(seed)) })).filter((r) => !r.outside);
    expect(rows.length).toBeGreaterThan(TEST_HOUSEHOLDS * 0.9);
    expect(rows.filter((r) => r.cls === null).length).toBeGreaterThan(TEST_HOUSEHOLDS / 2);
    expect(rows.filter((r) => r.cls === 'line-20-cents').length).toBeGreaterThan(0);
    expect(rows.filter((r) => r.partIIB && r.cls === null).length).toBeGreaterThan(0);
    for (const line of ['wages', 'interest', 'dividends']) expect(rows.filter((r) => r.cents[line]).length, line).toBeGreaterThan(TEST_HOUSEHOLDS / 2);
    expect(rows.filter((r) => Object.values(r.cents).filter(Boolean).length >= 2).length).toBeGreaterThan(TEST_HOUSEHOLDS / 2);
  });
});

describe('where cents can still reach an amount', () => {
  it('every such fact has a reviewed note, and every note names such a fact', () => {
    const { unrounded, sources } = staticInventory(readDictionary());
    expect(sources).toEqual([
      '/jobs/*/yearToDateIncome', '/jobs/*/w2FederalIncomeTaxWithheld', '/jobs/*/w2SocialSecurityTaxWithheld', '/jobs/*/w2MedicareTaxWithheld',
      '/interestFormsFederalIncomeTaxWithheld', '/dividendFormsFederalIncomeTaxWithheld',
    ]);
    expect(unrounded.map((u) => u.path).sort()).toEqual(CENTS_NOTES.flatMap((g) => g.facts).sort());
    // The only output amounts among them are lines 1a and 12e, which the output mapping rounds.
    expect(unrounded.filter((u) => u.amount).map((u) => u.path)).toEqual(['/jobsIncomeTotal', '/standardDeduction']);
  });
});
