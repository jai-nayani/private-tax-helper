// T-INT-06 (D-132): the amount boxes of each form the confirm screen shows: every amount of the
// contract (packages/contracts, W2, F1099Int and F1099Div), in its order, with the words the screen
// uses for it, from the contract's own descriptions. tests/forms.test.mjs checks both lists against
// the schema. `readKey` is the box's key when the model is asked for it (D-120 e), else null.
import { READ_BOXES } from '../../reading/src/index.mjs';
import type { ReadForm } from './reading.ts';

export interface FormField {
  /** The TaxInput field. */
  readonly field: string;
  readonly label: string;
  /** The contract requires it: the screen does not let it be left empty. */
  readonly required: boolean;
  readonly readKey: string | null;
}

export const FORMS: readonly ReadForm[] = ['W-2', '1099-INT', '1099-DIV'];

/** The contract definition of each form, and the end of its document ids. */
export const CONTRACT: Readonly<Record<ReadForm, { readonly definition: string; readonly suffix: string }>> = {
  'W-2': { definition: 'W2', suffix: 'w2' },
  '1099-INT': { definition: 'F1099Int', suffix: 'int' },
  '1099-DIV': { definition: 'F1099Div', suffix: 'div' },
};

/** The contract's other properties of each form: names, the W-2's other boxes, and what the app adds. */
export const OTHER_FIELDS: Readonly<Record<ReadForm, readonly string[]>> = {
  'W-2': ['id', 'owner', 'employerName', 'box12', 'box13', 'box14b', 'tipsQualify', 'overtimeQualifies', 'provenance'],
  '1099-INT': ['id', 'owner', 'payerName', 'provenance'],
  '1099-DIV': ['id', 'owner', 'payerName', 'provenance'],
};

type Row = readonly [field: string, label: string, required?: true];

const ROWS: Readonly<Record<ReadForm, readonly Row[]>> = {
  'W-2': [
    ['box1Wages', 'Box 1: Wages, tips, other compensation', true],
    ['box2FederalWithheld', 'Box 2: Federal income tax withheld', true],
    ['box3SsWages', 'Box 3: Social security wages', true],
    ['box4SsWithheld', 'Box 4: Social security tax withheld', true],
    ['box5MedicareWages', 'Box 5: Medicare wages and tips', true],
    ['box6MedicareWithheld', 'Box 6: Medicare tax withheld', true],
    ['box7SsTips', 'Box 7: Social security tips'],
    ['box8AllocatedTips', 'Box 8: Allocated tips'],
    ['box10DependentCare', 'Box 10: Dependent care benefits'],
    ['box11Nonqualified', 'Box 11: Nonqualified plans'],
  ],
  '1099-INT': [
    ['box1Interest', 'Box 1: Interest income', true],
    ['box2EarlyWithdrawalPenalty', 'Box 2: Early withdrawal penalty'],
    ['box3TreasuryInterest', 'Box 3: Interest on U.S. Savings Bonds and Treasury obligations'],
    ['box4FederalWithheld', 'Box 4: Federal income tax withheld'],
    ['box5InvestmentExpenses', 'Box 5: Investment expenses'],
    ['box6ForeignTax', 'Box 6: Foreign tax paid'],
    ['box8TaxExemptInterest', 'Box 8: Tax-exempt interest'],
    ['box9PrivateActivityBond', 'Box 9: Specified private activity bond interest'],
    ['box10MarketDiscount', 'Box 10: Market discount'],
    ['box11BondPremium', 'Box 11: Bond premium'],
    ['box12TreasuryBondPremium', 'Box 12: Bond premium on Treasury obligations'],
    ['box13TaxExemptBondPremium', 'Box 13: Bond premium on tax-exempt bond'],
  ],
  '1099-DIV': [
    ['box1aOrdinary', 'Box 1a: Total ordinary dividends', true],
    ['box1bQualified', 'Box 1b: Qualified dividends', true],
    ['box2aCapGainDistributions', 'Box 2a: Total capital gain distributions'],
    ['box2bUnrecapturedSection1250Gain', 'Box 2b: Unrecaptured section 1250 gain'],
    ['box2cSection1202Gain', 'Box 2c: Section 1202 gain'],
    ['box2dCollectiblesGain', 'Box 2d: Collectibles (28%) gain'],
    ['box2eSection897OrdinaryDividends', 'Box 2e: Section 897 ordinary dividends'],
    ['box2fSection897CapitalGain', 'Box 2f: Section 897 capital gain'],
    ['box3Nondividend', 'Box 3: Nondividend distributions'],
    ['box4FederalWithheld', 'Box 4: Federal income tax withheld'],
    ['box5Section199A', 'Box 5: Section 199A dividends'],
    ['box6InvestmentExpenses', 'Box 6: Investment expenses'],
    ['box7ForeignTax', 'Box 7: Foreign tax paid'],
    ['box9CashLiquidation', 'Box 9: Cash liquidation distributions'],
    ['box10NoncashLiquidation', 'Box 10: Noncash liquidation distributions'],
    ['box12ExemptInterestDividends', 'Box 12: Exempt-interest dividends'],
    ['box13PrivateActivityBond', 'Box 13: Specified private activity bond interest dividends'],
  ],
};

function fieldsOf(form: ReadForm): readonly FormField[] {
  return ROWS[form].map(([field, label, required]) => ({
    field,
    label,
    required: required === true,
    readKey: READ_BOXES[form].find((box) => box.field === field)?.key ?? null,
  }));
}

export const FORM_FIELDS: Readonly<Record<ReadForm, readonly FormField[]>> = {
  'W-2': fieldsOf('W-2'),
  '1099-INT': fieldsOf('1099-INT'),
  '1099-DIV': fieldsOf('1099-DIV'),
};

/** "box 1a", from the field's label, for the words about a picture. */
export function boxName(field: FormField): string {
  return field.label.slice(0, field.label.indexOf(':')).toLowerCase();
}
