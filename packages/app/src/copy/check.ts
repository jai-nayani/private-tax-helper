// T-INT-06: the confirm screen's words, and the documents screen's words about it, in one place for
// the plain-language review (T-APP-09).
import type { Box13Key, Problem } from '../check.ts';
import type { ReadForm } from '../reading.ts';

export const FORM_NAME: Readonly<Record<ReadForm, string>> = { 'W-2': 'Form W-2', '1099-INT': 'Form 1099-INT', '1099-DIV': 'Form 1099-DIV' };

export const CHECK_BUTTON = 'Check the boxes';
export const checkButtonLabel = (name: string): string => `Check the boxes of ${name}`;
export const NOT_CONFIRMED = 'Not confirmed yet. Its amounts are not used.';
export const confirmedText = (forms: readonly ReadForm[]): string => `Confirmed: ${forms.map((form) => FORM_NAME[form]).join(', ')}.`;
export const formConfirmed = (form: ReadForm): string => `${FORM_NAME[form]} confirmed.`;

export const NOTHING_CHOSEN = 'Choose a document to check first.';
export const TO_DOCUMENTS = 'Go to your documents';
export const WHICH_PAGE = 'Which page?';
export const pageName = (page: number): string => `Page ${page}`;
export const WHICH_FORM = 'Which form is on this page?';
export const YEAR_HINT = 'Only 2026 forms are covered. A corrected form, such as a W-2c, is not.';
export const READ_BUTTON = 'Read this page';
export const TYPE_BUTTON = 'Type it in myself';
export const CHOOSE_FORM = 'Choose which form is on this page.';
export const READING = 'Reading the page. This can take up to 20 seconds.';
export const chosen = (page: number, form: ReadForm): string => `Page ${page}, ${FORM_NAME[form]}.`;
export const CHANGE_BUTTON = 'Change page or form';
export const COULD_NOT_READ = 'The app could not read this page. Type the boxes in from your form.';
export const CUT_SHORT = 'The app read only part of this page. Check every box.';
export const CHECK_INTRO = 'Compare each amount with the picture of your form. Tick it if it matches, or type over it.';

export const MATCHES = 'This matches my form';
export const YOU_TYPED = 'You typed this.';
export const NOTHING_READ = 'Nothing was read here. Leave it empty only if the box is blank on your form.';
export const NOT_ASKED = 'The app does not read this box. Type the amount if there is one.';
export const pictureOf = (box: string): string => `Your document at ${box}`;
export const PICTURE_FAILED = 'The picture could not be shown. Check this box on your form.';

export const BOX12_TITLE = 'Box 12: codes and amounts';
export const pairCodeLabel = (row: number): string => `Box 12 code, row ${row}`;
export const pairAmountLabel = (row: number): string => `Box 12 amount, row ${row}`;
export const pairName = (row: number): string => `box 12, row ${row}`;
export const ADD_CODE = 'Add a code';
export const REMOVE = 'Remove';
export const removeRowLabel = (row: number): string => `Remove box 12 row ${row}`;
export const PAIRS_NOT_SHOWN = 'Some codes in box 12 could not be read. Add them from your form.';

export const BOX13_LABEL: Readonly<Record<Box13Key, string>> = {
  statutoryEmployee: 'Box 13: Statutory employee',
  retirementPlan: 'Box 13: Retirement plan',
  thirdPartySickPay: 'Box 13: Third-party sick pay',
};
export const CHECKED = 'Checked';
export const NOT_CHECKED = 'Not checked';
export const BOX14B_LABEL = 'Box 14b: Treasury Tipped Occupation Code(s)';
export const BOX14B_HINT = 'Leave it empty if the box is blank. For two codes, put a space between them.';
export const NAME_LABEL: Readonly<Record<ReadForm, string>> = { 'W-2': 'Employer name (optional)', '1099-INT': 'Payer name (optional)', '1099-DIV': 'Payer name (optional)' };
export const NAME_HINT = 'Only to help you tell your forms apart.';
export const BLANKS = 'Every box I left empty is blank on my form';
export const CONFIRM_BUTTON = 'Confirm this form';

export const PROBLEM: Readonly<Record<Problem, string>> = {
  notTicked: 'Tick "This matches my form", or type the amount on your form.',
  badAmount: 'Type an amount in dollars and cents, such as 1234.56.',
  required: 'Type the amount on your form. Type 0 if the box is blank.',
  halfRow: 'Give both the code and the amount, or remove the row.',
  badCode: 'A code is one or two letters.',
  unanswered: 'Choose "Checked" or "Not checked".',
  badCodes14b: 'Type one or two three-digit codes.',
  longName: 'Use 200 characters or fewer.',
  moreThanOrdinary: 'Box 1b cannot be more than box 1a.',
  blanks: 'Tick this if every box you left empty is blank on your form.',
};
