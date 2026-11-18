// Synthetic spike inputs from docs/SPIKE/run-cases.mjs, and the T-ENG-01 card's provisional
// V-01 values for them (D-65). No locally calculated answer values here.
import { addItem, getFact, setFact } from '../src/facts.ts';
import { NO_SCREENING } from '../../../tests/support/screening.mjs';

const J1 = 'A3006AF1-A040-4235-9D31-68C5830C55FD';
const J2 = '20B48125-6DB6-4719-8FD3-96C9DAA17E57';
export const readPaths = [
  '/incomeTotal', '/agi', '/standardDeduction', '/seniorDeduction', '/qualifiedTipDeduction',
  '/overtimeCompensationDeduction', '/taxableIncome', '/roundedTaxableIncome',
  '/tentativeTaxFromTaxableIncome', '/totalNonRefundableCredits', '/totalRefundableCredits',
  '/totalTax', '/totalPayments', '/totalOwed',
];

function job(graph, id, owner, wages, extra = {}) {
  addItem(graph, '/jobs', id);
  for (const [name, value] of Object.entries({
    filerAssignment: owner,
    writableStartDate: '2026-01-01',
    writableEndDate: '2026-12-31',
    yearToDateIncome: wages,
    ...extra,
  })) setFact(graph, `/jobs/#${id}/${name}`, value);
}

const single = (graph) => {
  setFact(graph, '/filingStatus', 'single');
  setFact(graph, '/primaryFilerIsClaimingDependents', false);
};

export const cases = [
  { id: 'A', setup(graph) {
    single(graph); setFact(graph, '/taxableInterestIncome', '60000');
  } },
  { id: 'B', setup(graph) {
    single(graph); job(graph, J1, 'self', '85000');
  } },
  { id: 'C', setup(graph) {
    setFact(graph, '/filingStatus', 'marriedFilingJointly');
    setFact(graph, '/primaryFilerIsClaimingDependents', true);
    for (const name of ['IsBlind', 'IsClaimedOnAnotherReturn', 'Age65OrOlder']) {
      setFact(graph, `/secondaryFiler${name}`, false);
    }
    job(graph, J1, 'self', '60000'); job(graph, J2, 'spouse', '40000');
    setFact(graph, '/ctcEligibleDependents', 2); setFact(graph, '/odcEligibleDependents', 0);
  } },
  { id: 'D', setup(graph) {
    single(graph);
    job(graph, J1, 'self', '50000', { qualifiedTipIncome: '10000', eligibleForNoTaxOnTips: true });
  } },
  { id: 'E-naive', name: 'upstream behaviour demonstration: double-counts dividends; not a correct return', setup(graph) {
    single(graph); job(graph, J1, 'self', '40000');
    setFact(graph, '/ordinaryDividendsIncome', '5000'); setFact(graph, '/qualifiedDividendsIncome', '5000');
  } },
  { id: 'E-correct', setup(graph) {
    single(graph); job(graph, J1, 'self', '40000');
    setFact(graph, '/ordinaryDividendsIncome', '0'); setFact(graph, '/qualifiedDividendsIncome', '5000');
  } },
  { id: 'F', setup(graph) {
    single(graph);
    job(graph, J1, 'self', '60000', {
      overtimeCompensationTotal: '6000', overtimeCompensationRate: 'onePointFive', eligibleForNoTaxOnOvertime: true,
    });
  } },
  { id: 'G', setup(graph) {
    single(graph); setFact(graph, '/primaryFilerAge65OrOlder', true);
    setFact(graph, '/primaryTaxpayerElectsForSeniorDeduction', true);
    job(graph, J1, 'self', '40000');
  } },
];

export function caseGraph(engine, scenario) {
  const graph = engine.newGraph();
  for (const name of ['IsBlind', 'IsClaimedOnAnotherReturn', 'Age65OrOlder']) {
    setFact(graph, `/primaryFiler${name}`, false);
  }
  scenario.setup(graph);
  return graph;
}

// Only the card's provisional V-01 figures, never locally calculated answers (D-65).
export const provisionalV01 = {
  A: { '/taxableIncome': '43900.00', '/roundedTaxableIncome': '43925.00', '/totalTax': '5023.00' },
  B: { '/taxableIncome': '68900.00', '/roundedTaxableIncome': '68925.00', '/totalTax': '9876.00' },
  C: { '/taxableIncome': '67800.00', '/roundedTaxableIncome': '67825.00', '/tentativeTaxFromTaxableIncome': '7643.00', '/totalNonRefundableCredits': '4400.00', '/totalTax': '3243.00' },
  D: { '/qualifiedTipDeduction': '10000.00', '/taxableIncome': '23900.00', '/roundedTaxableIncome': '23925.00', '/totalTax': '2623.00' },
  'E-naive': { '/incomeTotal': '50000.00', '/totalTax': '3223.00' },
  'E-correct': { '/incomeTotal': '45000.00', '/taxableIncome': '28900.00', '/totalTax': '2623.00' },
  F: { '/overtimeCompensationDeduction': '2000.00', '/taxableIncome': '41900.00', '/roundedTaxableIncome': '41925.00', '/totalTax': '4783.00' },
  G: { '/standardDeduction': '18150.00', '/seniorDeduction': '6000.00', '/taxableIncome': '15850.00', '/roundedTaxableIncome': '15875.00', '/totalTax': '1657.00' },
};

// The spike cases written as TaxInput (T-ENG-03), shared by the adapter and trace tests.
export const filer = (extra = {}) => ({ age65OrOlder: false, blind: false, claimedOnAnotherReturn: false, hasValidSsn: true, ...extra });
export const noBox13 = { statutoryEmployee: false, retirementPlan: false, thirdPartySickPay: false };
// Synthetic W-2s; boxes 4 and 6 are written out as literals (no arithmetic on money, D-58).
export const w2 = (id, owner, box1, box4, box6, box12 = []) => ({
  id, owner, box1Wages: box1, box2FederalWithheld: 0, box3SsWages: box1, box4SsWithheld: box4,
  box5MedicareWages: box1, box6MedicareWithheld: box6, box12, box13: noBox13,
});
export const base = (extra) => ({
  schemaVersion: 1, taxYear: 2026, filingStatus: 'single', primary: filer(),
  dependents: { childTaxCreditChildren: 0, otherDependents: 0 }, w2s: [], f1099Int: [], f1099Div: [], screening: { ...NO_SCREENING }, ...extra,
});

/** The spike cases (tests/cases.mjs) written as TaxInput. */
export const spikeInputs = {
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

export const snapshotLabel = 'regression snapshot of engine output, not an answer key (D-65)';
export const snapshotUrl = new URL('./fixtures/regression snapshot of engine output, not an answer key (D-65).json', import.meta.url);
export function captureCases(engine) {
  return Object.fromEntries(cases.map((scenario) => {
    const graph = caseGraph(engine, scenario);
    return [scenario.id, Object.fromEntries(readPaths.map((path) => {
      const { value, complete } = getFact(graph, path);
      return [path, { value, complete }];
    }))];
  }));
}
