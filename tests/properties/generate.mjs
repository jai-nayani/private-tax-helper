// T-ENG-12: seeded inputs for the property tests (BLUEPRINT L4). Deterministic: a seed always
// gives the same TaxInput. Synthetic and obviously fake (AGENTS.md Never 11). Nothing here is an
// expected value: the properties compare the engine with itself.
import { SCREENING_KEYS, validateTaxInput, W2_BOX12_CODES_2026 } from '../../packages/contracts/src/index.ts';
import { NO_SCREENING } from '../support/screening.mjs';
import { prng } from '../../tools/audit/households.mjs';

export const RUNS = 1000;
/**
 * Time allowed for one property's 1,000 households: each is one or two full computes (about 12 ms
 * alone, 20 ms or more while other test files run), so a property takes 20 to 70 s. Vitest's
 * default of 5 s is for unit tests. This is a time budget, not a tolerance on any value.
 */
export const PROPERTY_TIMEOUT_MS = 300_000;
/**
 * A property awaits breathe() every YIELD_EVERY households (T-SET-04). A worker that computes for
 * a minute without yielding cannot answer Vitest's own messages, which then time out ("Timeout
 * calling onTaskUpdate") although every assertion passed. Yielding changes no household, no
 * assertion and no time budget.
 */
export const YIELD_EVERY = 25;
export const breathe = () => new Promise((resolve) => { setImmediate(resolve); });
export const passGuard = () => ({ refusals: [], notices: [] });
const NO_BOX13 = Object.freeze({ statutoryEmployee: false, retirementPlan: false, thirdPartySickPay: false });

/** Per-W-2 box 1 ranges in cents: "any" spans v1's range, "low" stays near the standard deduction. */
const SCALES = { any: [300_000, 2_000_000, 6_000_000, 9_000_000], low: [150_000, 400_000, 700_000] };

function checked(input, seed, kind) {
  const errors = validateTaxInput(input);
  if (errors.length > 0) throw new Error(`${kind}(${seed}) is not a valid TaxInput: ${JSON.stringify(errors)}`);
  return input;
}

/**
 * A household of the kind v1 accepts, the shape of tools/audit/rounding.mjs roundingHousehold:
 * single, joint or head of household; one to three W-2s; 1099-INT and 1099-DIV with cents; no
 * tips or overtime codes, no box 2a, no box 12 entries (D-45, D-101); a filer who can be claimed
 * as a dependent has no 1099s (SCOPE.md section 3).
 */
export function v1Household(seed, scale = 'any') {
  const r = prng(seed);
  const filingStatus = r.pick(['single', 'marriedFilingJointly', 'headOfHousehold']);
  const joint = filingStatus === 'marriedFilingJointly';
  const filer = () => {
    const age = r.chance(20);
    return { age65OrOlder: age, blind: r.chance(5), claimedOnAnotherReturn: false, hasValidSsn: true, ...(age ? { seniorDeductionEligible: r.chance(85) } : {}) };
  };
  const primary = filer();
  const spouse = joint ? filer() : undefined;
  const children = filingStatus === 'headOfHousehold' ? r.int(1, 3) : r.int(0, 3);
  const dependents = { childTaxCreditChildren: children, otherDependents: r.chance(30) ? r.int(1, 2) : 0 };
  const dependentFiler = filingStatus === 'single' && children + dependents.otherDependents === 0 && r.chance(15);
  if (dependentFiler) primary.claimedOnAnotherReturn = true;
  const top = r.pick(SCALES[scale]);
  const w2s = Array.from({ length: r.int(1, 3) }, (_, i) => w2(r, `w${i}`, joint && r.chance(50) ? 'spouse' : 'primary', r.int(0, top)));
  const forms = dependentFiler ? 0 : 2;
  const small = scale === 'low' ? 4 : 1;
  const f1099Int = Array.from({ length: r.int(0, forms) }, (_, i) => ({
    id: `i${i}`, owner: joint ? r.pick(['primary', 'spouse', 'joint']) : 'primary', box1Interest: r.int(0, 400_000 / small),
    ...(r.chance(25) ? { box3TreasuryInterest: r.int(0, 100_000 / small) } : {}),
    ...(r.chance(25) ? { box8TaxExemptInterest: r.int(0, 100_000) } : {}),
    ...(r.chance(20) ? { box4FederalWithheld: r.int(0, 5_000) } : {}),
  }));
  const f1099Div = Array.from({ length: r.int(0, forms) }, (_, i) => {
    const box1a = r.int(0, 800_000 / small);
    return {
      id: `d${i}`, owner: joint ? r.pick(['primary', 'spouse', 'joint']) : 'primary', box1aOrdinary: box1a, box1bQualified: r.chance(50) ? r.int(0, box1a) : 0,
      ...(r.chance(20) ? { box12ExemptInterestDividends: r.int(0, 50_000) } : {}),
      ...(r.chance(20) ? { box4FederalWithheld: r.int(0, 5_000) } : {}),
    };
  });
  const input = { schemaVersion: 1, taxYear: 2026, filingStatus, primary, ...(spouse ? { spouse } : {}), dependents, w2s, f1099Int, f1099Div, screening: { ...NO_SCREENING } };
  return checked(input, seed, 'v1Household');
}

/** A W-2 whose boxes 3 to 6 follow box 1 at the 2026 rates (6.2% to the wage base, 1.45%). */
export function w2(r, id, owner, box1) {
  const box3 = Math.min(box1, 18_450_000);
  return {
    id, owner, box1Wages: box1, box2FederalWithheld: r.int(0, Math.floor(box1 / 5)),
    box3SsWages: box3, box4SsWithheld: Math.floor((box3 * 62 + 500) / 1000), box5MedicareWages: box1,
    box6MedicareWithheld: Math.floor((box1 * 145 + 5000) / 10000), box12: [], box13: NO_BOX13,
  };
}

/**
 * Any input the contract accepts, including everything v1 refuses or has not classified: every
 * filing status, box 12 codes (2026 and unknown), tips and the user's answers about them, boxes 7
 * to 11, box 13, capital gain distributions and the other 1099 boxes.
 */
export function anyTaxInput(seed) {
  const r = prng(seed);
  const filingStatus = r.pick(['single', 'marriedFilingJointly', 'marriedFilingSeparately', 'headOfHousehold', 'qualifiedSurvivingSpouse']);
  const joint = filingStatus === 'marriedFilingJointly';
  const filer = () => {
    const age = r.chance(30);
    return { age65OrOlder: age, blind: r.chance(20), claimedOnAnotherReturn: r.chance(20), hasValidSsn: r.chance(90), ...(age ? { seniorDeductionEligible: r.chance(50) } : {}) };
  };
  const cents = (max) => r.int(0, max);
  const maybe = (percent, key, value) => (r.chance(percent) ? { [key]: value() } : {});
  const codes = [...W2_BOX12_CODES_2026, 'TP', 'TT', 'XX', 'Q'];
  const w2s = Array.from({ length: r.int(0, 4) }, (_, i) => ({
    ...w2(r, `w${i}`, joint && r.chance(50) ? 'spouse' : 'primary', cents(30_000_000)),
    box12: Array.from({ length: r.int(0, 4) }, () => ({ code: r.pick(codes), amount: cents(2_000_000) })),
    box13: { statutoryEmployee: r.chance(10), retirementPlan: r.chance(40), thirdPartySickPay: r.chance(10) },
    ...maybe(20, 'box7SsTips', () => cents(1_000_000)), ...maybe(10, 'box8AllocatedTips', () => cents(500_000)),
    ...maybe(10, 'box10DependentCare', () => cents(500_000)), ...maybe(10, 'box11Nonqualified', () => cents(500_000)),
    ...maybe(20, 'box14b', () => (r.chance(50) ? [String(r.int(0, 999)).padStart(3, '0')] : ['101', '000'])),
    ...maybe(20, 'tipsQualify', () => r.chance(50)), ...maybe(20, 'overtimeQualifies', () => r.chance(50)),
    ...maybe(10, 'employerName', () => 'Example Employer (synthetic)'),
  }));
  const owner = () => (joint ? r.pick(['primary', 'spouse', 'joint']) : 'primary');
  const f1099Int = Array.from({ length: r.int(0, 3) }, (_, i) => ({
    id: `i${i}`, owner: owner(), box1Interest: cents(2_000_000),
    ...Object.fromEntries(['box2EarlyWithdrawalPenalty', 'box3TreasuryInterest', 'box4FederalWithheld', 'box5InvestmentExpenses', 'box6ForeignTax',
      'box8TaxExemptInterest', 'box9PrivateActivityBond', 'box10MarketDiscount', 'box11BondPremium', 'box12TreasuryBondPremium', 'box13TaxExemptBondPremium']
      .filter(() => r.chance(15)).map((key) => [key, cents(200_000)])),
  }));
  const f1099Div = Array.from({ length: r.int(0, 3) }, (_, i) => {
    const box1a = cents(2_000_000);
    return {
      id: `d${i}`, owner: owner(), box1aOrdinary: box1a, box1bQualified: r.int(0, box1a),
      ...Object.fromEntries(['box2aCapGainDistributions', 'box2bUnrecapturedSection1250Gain', 'box2cSection1202Gain', 'box2dCollectiblesGain',
        'box2eSection897OrdinaryDividends', 'box2fSection897CapitalGain', 'box3Nondividend', 'box4FederalWithheld', 'box5Section199A',
        'box6InvestmentExpenses', 'box7ForeignTax', 'box9CashLiquidation', 'box10NoncashLiquidation', 'box12ExemptInterestDividends', 'box13PrivateActivityBond']
        .filter(() => r.chance(15)).map((key) => [key, cents(200_000)])),
    };
  });
  const input = {
    schemaVersion: 1, taxYear: 2026, filingStatus, primary: filer(), ...(joint ? { spouse: filer() } : {}),
    dependents: { childTaxCreditChildren: r.int(0, 5), otherDependents: r.int(0, 3) }, w2s, f1099Int, f1099Div,
    // Each screening answer is yes 3 times in 100, so most inputs carry at least one.
    screening: Object.fromEntries(SCREENING_KEYS.map((key) => [key, r.chance(3)])),
  };
  return checked(input, seed, 'anyTaxInput');
}

/** A refusing guard chosen by the seed: one to three refusals, and sometimes notices. */
export function refusingGuard(seed) {
  const r = prng(seed);
  const finding = (code, cls) => ({ code, class: cls, where: '/', what: 'A synthetic finding.', why: 'A property test.' });
  const refusals = Array.from({ length: r.int(1, 3) }, (_, i) => finding(`TEST-REFUSAL-${i}`, 'refuse'));
  const notices = Array.from({ length: r.int(0, 2) }, (_, i) => finding(`TEST-NOTICE-${i}`, r.pick(['conservative', 'informational', 'check'])));
  return () => ({ refusals, notices });
}
