// T-ENG-03: the adapter writes every row of closure-inputs.json for a TaxInput. Offline and
// deterministic. Expected amounts come from the T-ENG-01 card's provisional V-01 values (D-65)
// and from the verifier's hand fixtures; none is taken from the engine.
import { readdirSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { validateTaxInput } from '../../contracts/src/index.ts';
import { AdapterError, graphForTaxInput, inputRulePaths, jobId, table } from '../src/adapter.ts';
import { getFact } from '../src/facts.ts';
import { loadEngine } from '../src/load.ts';
import { MoneyError } from '../src/money.ts';
import { closureInputs } from '../scripts/closure-inputs.mjs';
import { readDictionary } from '../scripts/read-dictionary.mjs';
import { provisionalV01 } from './cases.mjs';
import { engineCents } from './irs-uat/checks.ts';

let engine;
beforeAll(() => { engine = loadEngine(readDictionary()); });

const filer = (extra = {}) => ({ age65OrOlder: false, blind: false, claimedOnAnotherReturn: false, hasValidSsn: true, ...extra });
const noBox13 = { statutoryEmployee: false, retirementPlan: false, thirdPartySickPay: false };
// Synthetic W-2s; boxes 4 and 6 are written out as literals (no arithmetic on money, D-58).
const w2 = (id, owner, box1, box4, box6, box12 = []) => ({
  id, owner, box1Wages: box1, box2FederalWithheld: 0, box3SsWages: box1, box4SsWithheld: box4,
  box5MedicareWages: box1, box6MedicareWithheld: box6, box12, box13: noBox13,
});
const base = (extra) => ({
  schemaVersion: 1, taxYear: 2026, filingStatus: 'single', primary: filer(),
  dependents: { childTaxCreditChildren: 0, otherDependents: 0 }, w2s: [], f1099Int: [], f1099Div: [], ...extra,
});

/** The spike cases (tests/cases.mjs) written as TaxInput. */
const spikeInputs = {
  A: base({ f1099Int: [{ id: 'int-a', owner: 'primary', box1Interest: 6000000 }] }),
  B: base({ w2s: [w2('w2-b', 'primary', 8500000, 527000, 123250)] }),
  C: base({
    filingStatus: 'marriedFilingJointly', spouse: filer(), dependents: { childTaxCreditChildren: 2, otherDependents: 0 },
    w2s: [w2('w2-c1', 'primary', 6000000, 372000, 87000), w2('w2-c2', 'spouse', 4000000, 248000, 58000)],
  }),
  'E-correct': base({
    w2s: [w2('w2-e', 'primary', 4000000, 248000, 58000)],
    f1099Div: [{ id: 'div-e', owner: 'primary', box1aOrdinary: 500000, box1bQualified: 500000 }],
  }),
  G: base({ primary: filer({ age65OrOlder: true, seniorDeductionEligible: true }), w2s: [w2('w2-g', 'primary', 4000000, 248000, 58000)] }),
};

const fixtures = readdirSync(new URL('../../../tests/fixtures/hand/', import.meta.url)).filter((n) => /^H\d+\.json$/.test(n)).sort()
  .map((n) => JSON.parse(readFileSync(new URL(`../../../tests/fixtures/hand/${n}`, import.meta.url), 'utf8')));
// One adapted graph per fixture, built on first use and shared by the checks below.
const adapted = new Map();
const fixtureGraph = (fixture) => {
  if (!adapted.has(fixture.fixtureId)) adapted.set(fixture.fixtureId, graphForTaxInput(engine, fixture.input));
  return adapted.get(fixture.fixtureId);
};
const refusedNow = (input) => input.w2s.some((w) => w.box12.some((b) => b.code === 'TP' || b.code === 'TT'))
  || input.f1099Div.some((d) => (d.box2aCapGainDistributions ?? 0) > 0);
const value = (graph, path) => getFact(graph, path).value;

describe('the adapter and closure-inputs.json', () => {
  it('has a rule for exactly the input rows of the table', () => {
    expect(inputRulePaths).toEqual(table.rows.filter((r) => r.kind === 'input').map((r) => r.path).sort());
  });
});

describe('spike cases written as TaxInput (D-65)', () => {
  it.each(Object.keys(spikeInputs))('%s gives the provisional V-01 values', (id) => {
    expect(validateTaxInput(spikeInputs[id])).toEqual([]);
    const { graph } = graphForTaxInput(engine, spikeInputs[id]);
    for (const [path, expected] of Object.entries(provisionalV01[id])) expect(value(graph, path), `${id} ${path}`).toBe(expected);
  });
  it('D and F cannot be written while D-45 refuses codes TP and TT: tips and overtime stay zero', () => {
    const input = base({ w2s: [w2('w2-d', 'primary', 5000000, 310000, 72500, [{ code: 'TP', amount: 1000000 }, { code: 'TT', amount: 200000 }])] });
    input.w2s[0].box14b = ['101'];
    input.w2s[0].tipsQualify = true;
    input.w2s[0].overtimeQualifies = true;
    expect(validateTaxInput(input)).toEqual([]);
    const { graph, jobIds } = graphForTaxInput(engine, input);
    expect(value(graph, `/jobs/#${jobIds['w2-d']}/qualifiedTipIncome`)).toBe('0.00');
    expect(value(graph, `/jobs/#${jobIds['w2-d']}/overtimeCompensationTotal`)).toBe('0.00');
    expect([value(graph, '/qualifiedTipDeduction'), value(graph, '/overtimeCompensationDeduction')]).toEqual(['0.00', '0.00']);
  });
});

describe('completeness: every closure input and every total has a final value', () => {
  const inputs = closureInputs(readDictionary());
  const cases = [...Object.entries(spikeInputs).map(([id, input]) => [id, { fixtureId: `spike ${id}`, input }]), ...fixtures.map((f) => [f.fixtureId, f])];
  it.each(cases)('%s', (_, fixture) => {
    const { graph, jobIds } = fixtureGraph(fixture);
    const ids = Object.values(jobIds);
    for (const { path } of inputs) {
      const row = table.rows.find((r) => r.path === path);
      if (row.kind === 'absent') continue;
      const paths = path.startsWith('/jobs/*/') ? ids.map((id) => path.replace('/jobs/*/', `/jobs/#${id}/`)) : [path];
      for (const p of paths) expect(getFact(graph, p).complete, p).toBe(true);
    }
    for (const total of ['/totalTax', '/totalOwed', '/totalRefund', '/returnOverpayment', '/returnAmountOwed']) expect(getFact(graph, total).complete, total).toBe(true);
  });
});

describe("the verifier's fixtures the guard would not refuse", () => {
  const inScope = fixtures.filter((f) => !refusedNow(f.input));
  const AMOUNTS = {
    wages: ['/jobsIncomeTotal'], taxableInterest: ['/taxableInterestIncome'], taxExemptInterest: ['/taxExemptInterestIncome'],
    ordinaryDividends: ['/ordinaryDividendsIncome', '/qualifiedDividendsIncome'], qualifiedDividends: ['/qualifiedDividendsIncome'],
    totalIncome: ['/incomeTotal'], agi: ['/agi'], standardDeduction: ['/standardDeduction'], tipsDeduction: ['/qualifiedTipDeduction'],
    overtimeDeduction: ['/overtimeCompensationDeduction'], seniorDeduction: ['/seniorDeduction'], totalDeductions: ['/totalDeductions'],
    taxableIncome: ['/taxableIncome'], nonrefundableChildAndDependentCredits: ['/totalCtcAndOdc'], totalTax: ['/totalTax'],
  };
  it('are every fixture except the nine the verifier tagged scopePending (codes TP, TT, 1099-DIV box 2a)', () => {
    expect(fixtures).toHaveLength(68);
    expect(fixtures.filter((f) => refusedNow(f.input)).map((f) => f.fixtureId))
      .toEqual(fixtures.filter((f) => f.tags.includes('scopePending')).map((f) => f.fixtureId));
    expect(inScope).toHaveLength(59);
  });
  // The rounding fixtures (coverage row G) have cents in income boxes. Since T-ENG-05 the adapter
  // writes lines 2a, 2b, 3a and 3b as a filer who rounds writes them (D-105). Line 1a keeps the
  // cents of W-2 box 1 in the engine and is rounded by the output mapping (D-104), so for these
  // fixtures it is checked in compute.test.mjs; every other amount is checked here.
  const rounding = (f) => f.coverageRows.includes('G');
  it('the rounding fixtures are H64 to H66', () => {
    expect(inScope.filter(rounding).map((f) => f.fixtureId)).toEqual(['H64', 'H65', 'H66']);
  });
  it.each(inScope.map((f) => [f.fixtureId, f]))('%s: income, deductions, taxable income, credits and total tax', (_, fixture) => {
    const { graph } = fixtureGraph(fixture);
    for (const [field, paths] of Object.entries(AMOUNTS)) {
      if (rounding(fixture) && field === 'wages') continue;
      const cents = paths.reduce((total, path) => total + engineCents(value(graph, path)), 0n);
      expect(cents, `${field} (${paths.join(' + ')})`).toBe(BigInt(fixture.expected[field]));
    }
  });
});

describe('rules the adapter applies', () => {
  it('spouse answers reach the engine only on a joint return (D-96 b)', () => {
    const spouse = filer({ age65OrOlder: true, blind: true, claimedOnAnotherReturn: true, seniorDeductionEligible: true });
    const joint = graphForTaxInput(engine, base({ filingStatus: 'marriedFilingJointly', spouse })).graph;
    const hoh = graphForTaxInput(engine, base({ filingStatus: 'headOfHousehold' })).graph;
    const paths = ['/secondaryFilerAge65OrOlder', '/secondaryFilerIsBlind', '/secondaryFilerIsClaimedOnAnotherReturn', '/secondaryTaxpayerElectsForSeniorDeduction'];
    expect(paths.map((p) => value(joint, p))).toEqual(['true', 'true', 'true', 'true']);
    expect(paths.map((p) => value(hoh, p))).toEqual(['false', 'false', 'false', 'false']);
  });
  it('the senior election needs the answer and a valid SSN (D-101 b)', () => {
    const elects = (primary) => value(graphForTaxInput(engine, base({ primary })).graph, '/primaryTaxpayerElectsForSeniorDeduction');
    expect(elects(filer({ age65OrOlder: true, seniorDeductionEligible: true }))).toBe('true');
    expect(elects(filer({ age65OrOlder: true, seniorDeductionEligible: true, hasValidSsn: false }))).toBe('false');
    expect(elects(filer({ age65OrOlder: true, seniorDeductionEligible: false }))).toBe('false');
    expect(elects(filer())).toBe('false');
  });
  it('each W-2 is one job owned by self or spouse, with box 1 as its income', () => {
    const { graph, jobIds } = graphForTaxInput(engine, spikeInputs.C);
    expect(jobIds).toEqual({ 'w2-c1': jobId(0), 'w2-c2': jobId(1) });
    expect(value(graph, `/jobs/#${jobId(0)}/filerAssignment`)).toBe('self');
    expect(value(graph, `/jobs/#${jobId(1)}/filerAssignment`)).toBe('spouse');
    expect(value(graph, `/jobs/#${jobId(1)}/yearToDateIncome`)).toBe('40000.00');
    expect(value(graph, `/jobs/#${jobId(1)}/income`)).toBe('40000.00');
  });
  it('lines 2a, 2b, 3a and 3b: the boxes added with their cents, only the total rounded (D-105); ordinary is line 3b minus line 3a', () => {
    // Each box alone would round down; the totals round up, so adding before rounding shows.
    const { graph } = graphForTaxInput(engine, base({
      f1099Int: [{ id: 'i', owner: 'primary', box1Interest: 10030, box3TreasuryInterest: 2030, box8TaxExemptInterest: 330 }],
      f1099Div: [{ id: 'd', owner: 'primary', box1aOrdinary: 50050, box1bQualified: 20050, box12ExemptInterestDividends: 430 }],
    }));
    expect(['/taxableInterestIncome', '/taxExemptInterestIncome', '/ordinaryDividendsIncome', '/qualifiedDividendsIncome', '/totalOrdinaryDividends'].map((p) => value(graph, p)))
      .toEqual(['121.00', '8.00', '300.00', '201.00', '501.00']);
  });
  it('stops on money that is not whole, non-negative, safe cents, naming the field', () => {
    const bad = (box1) => () => graphForTaxInput(engine, base({ w2s: [w2('w', 'primary', box1, 0, 0)] }));
    expect(bad(-1)).toThrow(MoneyError);
    expect(bad(-1)).toThrow(expect.objectContaining({ code: 'BAD_MONEY', field: '/w2s/0/box1Wages' }));
    expect(bad(1.5)).toThrow(MoneyError);
    expect(bad(Number.MAX_SAFE_INTEGER + 1)).toThrow(MoneyError);
  });
  it('stops when 1099-DIV box 1b is above box 1a, naming the field', () => {
    const input = base({ f1099Div: [{ id: 'd', owner: 'primary', box1aOrdinary: 100, box1bQualified: 101 }] });
    expect(() => graphForTaxInput(engine, input)).toThrow(AdapterError);
    expect(() => graphForTaxInput(engine, input)).toThrow(expect.objectContaining({ field: '/f1099Div/0/box1bQualified' }));
  });
});
