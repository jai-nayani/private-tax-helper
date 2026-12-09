// T-MOB-05b (D-120 i): the 30 synthetic households whose results the model explains. Seeded and
// deterministic: the same inputs on every call. Every value is invented. Money is written in cents,
// and every amount a household has is a whole number of dollars (the explanation sheet shows whole
// dollars), except the W-2 boxes 4 and 6, which the sheet never shows.
//
// A household is drawn again (with the next seed) when its nonrefundable credits are larger than its
// tax on taxable income: the sheet has no sentence for that case, and the engine then reports a total
// tax of zero, which the sheet would otherwise have to explain in words the architect has not
// approved. Every other problem is an error, never a redraw.
import { validateTaxInput } from '../../packages/contracts/src/index.ts';
import { NO_SCREENING } from '../../tests/support/screening.mjs';
import { prng } from '../audit/households.mjs';
import { computeShipped } from './engine.mjs';

export const SEED = 20261209;
export const COUNT = 30;
const MAX_DRAWS = 200;
const SOCIAL_SECURITY_BASE_CENTS = 18_450_000;

/** Single filers for 1 to 10, married filing jointly for 11 to 20, head of household for 21 to 30. */
const statusOf = (index) => (index < 10 ? 'single' : index < 20 ? 'marriedFilingJointly' : 'headOfHousehold');
/** Single filers aged 65 or older who elect the senior deduction (their total income is at most 70,000 dollars). */
const SENIORS = new Set([2, 5, 8]);
/** Twelve households with two W-2s. */
const hasTwoW2 = (index) => index % 5 < 2;
/** Twelve households with one 1099-INT. */
const hasInterest = (index) => index % 5 === 2 || index % 5 === 3;
/** Ten households with one 1099-DIV. */
const hasDividends = (index) => index % 3 === 0;

/** A W-2 with whole-dollar boxes 1, 2, 3 and 5; boxes 4 and 6 follow box 3 and box 1 as in tests/properties/generate.mjs. */
function w2Dollars(id, owner, dollars, withheldDollars) {
  const box1 = dollars * 100;
  const box3 = Math.min(box1, SOCIAL_SECURITY_BASE_CENTS);
  return {
    id,
    owner,
    box1Wages: box1,
    box2FederalWithheld: withheldDollars * 100,
    box3SsWages: box3,
    box4SsWithheld: Math.floor((box3 * 62 + 500) / 1000),
    box5MedicareWages: box1,
    box6MedicareWithheld: Math.floor((box1 * 145 + 5000) / 10000),
    box12: [],
    box13: { statutoryEmployee: false, retirementPlan: false, thirdPartySickPay: false },
  };
}

/** One household from the seeded draws `r` (the same draws in the same order every time). */
function household(index, r) {
  const filingStatus = statusOf(index);
  const joint = filingStatus === 'marriedFilingJointly';
  const senior = SENIORS.has(index);
  const total = senior ? r.int(15_000, 60_000) : r.int(15_000, 180_000);
  // Even households are withheld 20 per cent of their wages (most get a refund), odd ones 2 per cent (most owe).
  const percent = index % 2 === 0 ? 20 : 2;
  // Two W-2s split the total in whole dollars, the first between 30 and 70 per cent of it.
  const first = hasTwoW2(index) ? Math.floor((total * r.int(30, 70)) / 100) : total;
  const wages = hasTwoW2(index) ? [first, total - first] : [total];
  const w2s = wages.map((dollars, k) => w2Dollars(
    `w${k}`,
    joint && r.chance(50) ? 'spouse' : 'primary',
    dollars,
    Math.floor((dollars * percent) / 100),
  ));
  const f1099Int = hasInterest(index) ? [{ id: 'i0', owner: 'primary', box1Interest: r.int(10, 4_000) * 100 }] : [];
  const ordinary = hasDividends(index) ? r.int(10, 6_000) : 0;
  const qualified = hasDividends(index) ? r.int(0, ordinary) : 0;
  const f1099Div = hasDividends(index)
    ? [{ id: 'd0', owner: 'primary', box1aOrdinary: ordinary * 100, box1bQualified: qualified * 100 }]
    : [];
  const primary = {
    age65OrOlder: senior,
    blind: false,
    claimedOnAnotherReturn: false,
    hasValidSsn: true,
    ...(senior ? { seniorDeductionEligible: true } : {}),
  };
  const spouse = joint ? { age65OrOlder: false, blind: false, claimedOnAnotherReturn: false, hasValidSsn: true } : undefined;
  let children = 0;
  if (filingStatus === 'marriedFilingJointly') children = r.int(0, 3);
  if (filingStatus === 'headOfHousehold') children = r.int(1, 3);
  return {
    schemaVersion: 1,
    taxYear: 2026,
    filingStatus,
    primary,
    ...(spouse === undefined ? {} : { spouse }),
    dependents: { childTaxCreditChildren: children, otherDependents: 0 },
    w2s,
    f1099Int,
    f1099Div,
    screening: { ...NO_SCREENING },
  };
}

/**
 * The 30 households, as { id, input, amounts }: a TaxInput the app accepts, the engine's amounts in
 * cents for it (status ok), and an id from e01 to e30.
 */
export function explainHouseholds() {
  return Array.from({ length: COUNT }, (_, index) => {
    const id = `e${String(index + 1).padStart(2, '0')}`;
    for (let draw = 0; draw < MAX_DRAWS; draw += 1) {
      const input = household(index, prng(SEED + 1000 * index + draw));
      const errors = validateTaxInput(input);
      if (errors.length > 0) throw new Error(`HOUSEHOLD_INVALID: ${id} ${JSON.stringify(errors)}`);
      const output = computeShipped(input);
      if (output.status !== 'ok' || output.amounts === undefined) throw new Error(`HOUSEHOLD_NOT_OK: ${id} ${output.status}`);
      if (output.amounts.nonrefundableChildAndDependentCredits > output.amounts.taxBeforeCredits) continue;
      return { id, input, amounts: output.amounts };
    }
    throw new Error(`NO_HOUSEHOLD: ${id} in ${MAX_DRAWS} draws`);
  });
}
