// T-MOB-05b: the 30 households of the measurement set (tools/g-rt/households.mjs). Offline and
// deterministic. Synthetic data only.
import { describe, expect, it } from 'vitest';
import { validateTaxInput } from '../../../packages/contracts/src/index.ts';
import { COUNT, explainHouseholds } from '../households.mjs';

const households = explainHouseholds();
const cents = (value) => BigInt(value);
const w2Count = (input) => input.w2s.length;

describe('the thirty households', () => {
  it('are e01 to e30, and the same on every call', () => {
    expect(households.map((household) => household.id)).toEqual(Array.from({ length: COUNT }, (_, index) => `e${String(index + 1).padStart(2, '0')}`));
    const again = explainHouseholds();
    expect(JSON.stringify(again.map(({ id, input, amounts }) => ({ id, input, amounts })))).toBe(JSON.stringify(households.map(({ id, input, amounts }) => ({ id, input, amounts }))));
  });

  it('are valid, screened off, and computed with status ok (amounts present)', () => {
    for (const { input, amounts } of households) {
      expect(validateTaxInput(input)).toEqual([]);
      expect(Object.values(input.screening).every((answer) => answer === false)).toBe(true);
      expect(amounts).toBeDefined();
    }
  });

  it('keep the quotas of the card: filing statuses, two W-2s, interest, dividends, children and seniors', () => {
    const count = (predicate) => households.filter(({ input }) => predicate(input)).length;
    expect(count((input) => input.filingStatus === 'single')).toBe(10);
    expect(count((input) => input.filingStatus === 'marriedFilingJointly')).toBe(10);
    expect(count((input) => input.filingStatus === 'headOfHousehold')).toBe(10);
    expect(count((input) => w2Count(input) === 2)).toBe(12);
    expect(count((input) => input.f1099Int.length === 1)).toBe(12);
    expect(count((input) => input.f1099Div.length === 1)).toBe(10);
    expect(count((input) => input.filingStatus === 'single' && input.primary.seniorDeductionEligible === true)).toBe(3);
    for (const { input } of households) {
      const children = input.dependents.childTaxCreditChildren;
      expect(input.dependents.otherDependents).toBe(0);
      if (input.filingStatus === 'single') expect(children).toBe(0);
      if (input.filingStatus === 'marriedFilingJointly') expect(children >= 0 && children <= 3).toBe(true);
      if (input.filingStatus === 'headOfHousehold') expect(children >= 1 && children <= 3).toBe(true);
    }
  });

  it('have whole dollars in every amount the sheet shows (W-2 boxes 4 and 6 aside)', () => {
    for (const { input } of households) {
      for (const w2 of input.w2s) {
        for (const field of ['box1Wages', 'box2FederalWithheld', 'box3SsWages', 'box5MedicareWages']) expect(cents(w2[field]) % 100n).toBe(0n);
      }
      for (const form of input.f1099Int) expect(cents(form.box1Interest) % 100n).toBe(0n);
      for (const form of input.f1099Div) {
        expect(cents(form.box1aOrdinary) % 100n).toBe(0n);
        expect(cents(form.box1bQualified) % 100n).toBe(0n);
        expect(form.box1bQualified <= form.box1aOrdinary).toBe(true);
      }
    }
  });

  it('keep total wages at 15,000 to 180,000 dollars, and the seniors at 70,000 or less', () => {
    for (const { input } of households) {
      const wages = input.w2s.reduce((total, w2) => total + cents(w2.box1Wages), 0n);
      expect(wages >= 15_000n * 100n && wages <= 180_000n * 100n).toBe(true);
      if (input.primary.seniorDeductionEligible === true) expect(wages <= 60_000n * 100n).toBe(true);
    }
  });

  it('have at least five refunds and at least five amounts owed', () => {
    const refunds = households.filter(({ amounts }) => amounts.refund > 0).length;
    const owed = households.filter(({ amounts }) => amounts.amountOwed > 0).length;
    expect(refunds).toBeGreaterThanOrEqual(5);
    expect(owed).toBeGreaterThanOrEqual(5);
  });
});
