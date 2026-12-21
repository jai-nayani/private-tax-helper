// T-APP-03 (D-134): the words of "About you", in one place for the owner's approval (T-SCOPE-06)
// and the plain-language review (T-APP-09). Sources: the filing statuses are Form 1040 (2026)
// draft p.1's; age is its p.3 line 12d; blindness is I1040-2025 p.33; the Social Security number is
// DEPENDENTS_2026.md FQ-04 and FQ-05.
import type { FilerQuestion, NotBuiltYet, Person } from '../about.ts';
import type { AccountOwner, FilingStatus } from '../contracts.ts';

export const INTRO = 'Answer for December 31, 2026. The app does not check these answers.';
export const STATUS_QUESTION = 'Filing status';
export const STATUS: Readonly<Record<FilingStatus, string>> = {
  single: 'Single',
  marriedFilingJointly: 'Married filing jointly (even if only one of you had income)',
  headOfHousehold: 'Head of household',
  marriedFilingSeparately: 'Married filing separately',
  qualifiedSurvivingSpouse: 'Qualifying surviving spouse',
};
export const PERSON: Readonly<Record<Person, string>> = { primary: 'You', spouse: 'Your spouse' };

export const FILER_QUESTION: Readonly<Record<Person, Readonly<Record<FilerQuestion, string>>>> = {
  primary: {
    age65OrOlder: 'Were you born before January 2, 1962?',
    blind: 'Are you blind?',
    claimedOnAnotherReturn: 'Can someone else claim you as a dependent on their return?',
    hasValidSsn: 'Do you have a Social Security number that is valid for employment?',
  },
  spouse: {
    age65OrOlder: 'Was your spouse born before January 2, 1962?',
    blind: 'Is your spouse blind?',
    claimedOnAnotherReturn: 'Can someone else claim your spouse as a dependent on their return?',
    hasValidSsn: 'Does your spouse have a Social Security number that is valid for employment?',
  },
};
export const FILER_HINT: Readonly<Partial<Record<FilerQuestion, string>>> = {
  blind: 'Yes also covers sight no better than 20/200 in the better eye with glasses or contact lenses, or a field of vision of 20 degrees or less, with a statement from an eye doctor.',
  hasValidSsn: 'It must be issued before the due date of this return. Choose No if the card says "Not valid for employment" or "Valid for work only with DHS authorization", or if you are not sure.',
};

export const DEPENDENTS_TITLE = 'Children and other dependents';
export const DEPENDENTS_QUESTION = 'Do you have a child, or support anyone else, who you might claim as a dependent?';
export const NOT_BUILT: Readonly<Record<NotBuiltYet, string>> = {
  headOfHousehold: 'Head of household depends on rules this version does not ask about yet, so it cannot give an estimate.',
  dependents: 'Credits for children and other dependents depend on rules this version does not ask about yet, so it cannot give an estimate.',
};

export const OWNERS_TITLE = 'Your forms';
export const ownerQuestion = (form: string): string => `Whose is ${form}?`;
export const OWNER: Readonly<Record<AccountOwner, string>> = { primary: 'Mine', spouse: "My spouse's", joint: 'Both of ours' };

export const YES = 'Yes';
export const NO = 'No';
export const ANSWER_THIS = 'Answer this question.';
export const CONTINUE = 'See the estimate';
