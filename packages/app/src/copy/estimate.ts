// T-APP-06 (D-134): the estimate screen's words, in one place for the plain-language review
// (T-APP-09). The standing sentences are SCOPE.md section 8's; a bound is worded as D-62 says.
// No form line numbers until T-SCOPE-04 verifies them (AGENTS.md Always 10).
import type { ConfirmedForm } from '../check.ts';
import type { Amounts } from '../contracts.ts';
import type { Blocker, Headline } from '../estimate.ts';
import { boxName, FORM_FIELDS } from '../forms.ts';
import { amountText, dollarsText } from '../money.ts';
import type { ScreenId } from '../routes.ts';
import { NOT_BUILT } from './about.ts';
import { FORM_NAME } from './check.ts';
import { TO_DEPENDENTS } from './dependents.ts';

export const HEADING = 'Your estimate';
export const WORKING = 'Working out the estimate.';
export const FAILED = 'The estimate could not be worked out.';
export const TRY_AGAIN = 'Try again';

export function headlineText({ way, cents, bound }: Headline): string {
  const amount = dollarsText(cents);
  if (way === 'refund') return bound ? `At least ${amount} refund` : `${amount} refund`;
  if (way === 'owed') return bound ? `At most ${amount} owed` : `${amount} owed`;
  return bound ? 'Nothing owed, and a refund is possible' : 'No refund, and nothing owed';
}

export const TAX_YEAR = '2026 federal income tax, in whole dollars.';
export const BOUND = 'Something that could lower your tax is not calculated, so this is a limit, not an exact amount. See "What is not covered" below.';
/** SCH8812-INSTR-2026-DFT p.2: the wait is for the whole refund (D-113, answer 9). */
export const ACTC_REFUND = 'The IRS cannot issue a refund before mid-February 2027 on a return that claims the additional child tax credit.';
export const STANDING = 'This is an estimate to help you understand and check your federal return. It is not tax advice and not an IRS product.';

export const GIVEN_HEADING = 'What you gave us';
export const GIVEN_FORMS = 'Only these forms are counted:';
export const TWINS = 'Two of these forms hold the same amounts. If they are copies of one form, it is counted twice: remove its document, add it again, and confirm one copy.';
export const UNCHECKED = 'These are your own answers. The app did not check them:';
/** D-113, answer 8. */
export const NUMBERS_NOT_CHECKED = 'That includes whether each person has the Social Security number or other number the credit needs.';
export const CHECK_HEADING = 'Check these on your forms';

export const CALCULATED_HEADING = 'What we calculated';
export const HOW_NOT_SHOWN = 'This version does not yet show how each amount was worked out.';
export const AMOUNT_LABEL: Readonly<Record<keyof Amounts, string>> = {
  wages: 'Wages',
  taxableInterest: 'Taxable interest',
  taxExemptInterest: 'Tax-exempt interest (not in total income)',
  ordinaryDividends: 'Ordinary dividends',
  qualifiedDividends: 'Qualified dividends (part of ordinary dividends)',
  capitalGainDistributions: 'Capital gain distributions',
  totalIncome: 'Total income',
  adjustments: 'Adjustments to income',
  agi: 'Adjusted gross income',
  standardDeduction: 'Standard deduction',
  tipsDeduction: 'Deduction for tips',
  overtimeDeduction: 'Deduction for overtime',
  seniorDeduction: 'Deduction for seniors',
  totalDeductions: 'Total deductions',
  taxableIncome: 'Taxable income',
  taxBeforeCredits: 'Tax before credits',
  nonrefundableChildAndDependentCredits: 'Child tax credit and credit for other dependents',
  totalTax: 'Total tax',
  withholdingW2: 'Federal income tax withheld on Forms W-2',
  withholding1099: 'Federal income tax withheld on Forms 1099',
  additionalChildTaxCredit: 'Additional child tax credit',
  totalPayments: 'Total payments',
  refund: 'Refund',
  amountOwed: 'Amount owed',
};

export const ASSUMED_HEADING = 'What we assumed you do not have';
export const ASSUMED_INTRO = 'You did not tell us of any of these, so each is counted as zero:';

export const NOT_CALCULATED_HEADING = 'What is not covered';
export const NOT_CALCULATED_INTRO = 'These may apply to you, and this version does not calculate them. Leaving them out can only raise the tax or lower the refund:';
/** Its own sentence, so a penalty never reads as something that can only make the result better. */
export const NOT_INCLUDED_INTRO = 'This estimate does not include these:';

export const NEXT_HEADING = 'What to do next';
export const NEXT = 'Compare these amounts with your return. If one is different, compare the boxes you confirmed with your forms, and check your answers here.';
export const TO_DOCUMENTS = 'Go to your documents';
export const TO_ABOUT = 'Go to "About you"';
export const TO_QUESTIONS = 'Go to the questions';

/** "Form W-2, Example Co. (box 1: $50,000.00)", for each confirmed form. */
export function formLabels(confirmed: readonly ConfirmedForm[]): readonly string[] {
  return confirmed.map(({ form, values }) => {
    const [main] = FORM_FIELDS[form];
    if (main === undefined) throw new Error(`${form} has no boxes`);
    const name = values['employerName'] ?? values['payerName'];
    return `${FORM_NAME[form]}${name === undefined ? '' : `, ${String(name)}`} (${boxName(main)}: $${amountText(String(values[main.field]))})`;
  });
}

export const FOUND_ON = 'Found on: ';

export const NOT_YET = 'There is no estimate yet.';
export function blockerText(blocker: Blocker): { readonly text: string; readonly to: ScreenId; readonly link: string } {
  switch (blocker.kind) {
    case 'questions':
      return { text: 'Some of the first questions are not answered.', to: 'questions', link: TO_QUESTIONS };
    case 'noForms':
      return { text: 'No form is confirmed. Add a document and check its boxes.', to: 'documents', link: TO_DOCUMENTS };
    case 'unconfirmed':
      return { text: `No form is confirmed from: ${blocker.names.join(', ')}. Check its boxes, or remove it.`, to: 'documents', link: TO_DOCUMENTS };
    case 'aboutYou':
      return { text: 'Some of the questions about you are not answered.', to: 'aboutYou', link: TO_ABOUT };
    case 'dependents':
      return { text: 'Some of the questions about children and other dependents are not answered.', to: 'dependents', link: TO_DEPENDENTS };
    case 'notBuilt':
      return { text: NOT_BUILT[blocker.item], to: 'aboutYou', link: TO_ABOUT };
  }
}
