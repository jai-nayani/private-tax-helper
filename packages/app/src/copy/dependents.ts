// T-APP-04 (D-135): the words of the dependents checklist, in one place for the owner's approval
// (T-SCOPE-06) and the plain-language review (T-APP-09). Each question follows the verifier's question
// with the same id (docs/RESEARCH/DEPENDENTS_2026.md), which holds the citation. Added from the same
// sources: a relative of either spouse counts on a joint return (PUB501-2025 p.19).
import type { Answer, AskedId, ChecklistId, OtherNumber, Outcome, RefusalId } from '../dependents.ts';
import type { RefusedItem } from '../refusals.ts';
import { NO, YES } from './about.ts';

export const HEADING = 'Children and other dependents';
export const INTRO = [
  'Answer for each child, relative or other person you might claim. The answers decide which credit each one counts for, if any.',
  'The app does not check these answers. If you are not sure of one, leave it open: the app then gives no estimate.',
] as const;
export const INTRO_JOINT = 'You file a joint return, so answer for both of you.';
export const FIRST_ABOUT = 'These questions depend on your answers in "About you". Answer those first.';
export const NOT_NEEDED = 'You answered that there is nobody you might claim, so there is nothing to answer here.';

export const RETURN_TITLE = 'Your return';
export const CLAIMER = {
  single: 'You answered that someone else can claim you as a dependent. Will that person file a 2026 return?',
  joint: 'You answered that someone else can claim you or your spouse as a dependent. Will that person file a 2026 return?',
} as const;
export const CLAIMER_HINT = 'Answer No if that person does not have to file, and files none or files only to get back tax that was withheld or paid.';
export const NOBODY = 'Someone who can be claimed as a dependent cannot claim anyone. Nobody is counted on this return.';

export const NUMBER = {
  primary: 'You answered that you do not have a Social Security number that is valid for employment. What do you have?',
  spouse: 'You answered that your spouse does not have a Social Security number that is valid for employment. What does your spouse have?',
} as const;
export const NUMBER_HINT = 'It must be issued on or before the due date of your 2026 return, including extensions. An ITIN applied for by then, and then issued, counts.';
export const OTHER_NUMBER: Readonly<Record<OtherNumber, string>> = {
  number: 'An ITIN, or a Social Security number that is not valid for employment',
  dhs: 'A Social Security card that says "Valid for work only with DHS authorization"',
  none: 'None of these',
};

export const DENIED = 'Was a child tax credit, additional child tax credit or credit for other dependents ever denied or reduced on one of your returns?';
export const DENIED_HINT = 'Answer for tax years after 2015. Answer No if the only reason was a math or clerical error.';

export const personTitle = (position: number): string => `Person ${position}`;
export const ADD = 'Add another person';
export const removeText = (position: number): string => `Remove person ${position}`;
export const ANSWER_TEXT: Readonly<Record<Answer, string>> = { yes: YES, no: NO, dhs: OTHER_NUMBER.dhs };

interface Words {
  readonly question: string;
  readonly hint?: string;
}

const JOINT_RETURN: Words = {
  question: 'Will this person file a joint return with a husband or wife for 2026?',
  hint: 'Answer No if this person is not married, or if that return is only to get back tax that was withheld or paid.',
};
const CITIZEN: Words = {
  question: 'Is this person a U.S. citizen, a U.S. national or a U.S. resident alien?',
  hint: 'Also answer Yes for a child you adopted, if you are a U.S. citizen or U.S. national and the child lived with you all year, or since being placed with you for adoption.',
};

const WORDS: Readonly<Record<AskedId, Words>> = {
  'DC-02': {
    question: 'Is this person your son, daughter, stepchild, foster child, brother, sister, half-brother, half-sister, stepbrother or stepsister, or a descendant of one of these, such as a grandchild, niece or nephew?',
    hint: 'An adopted child, or a child placed with you for legal adoption, counts as your own child.',
  },
  'DC-03': {
    question: 'Did this person live with you for more than half of 2026?',
    hint: 'Time away for school, illness, a vacation, business, military service or a juvenile facility counts as living with you. If this person was born or died in 2026, or was placed with you in 2026 for adoption or as a foster child, answer for more than half of that part of the year.',
  },
  'DC-04': { question: 'Is this person your own child, who lived for more than half of 2026 with the other parent, or with someone else?' },
  'DC-05': { question: 'Was this person under age 19 on December 31, 2026?' },
  'DC-06': {
    question: 'Was this person under age 24 on December 31, 2026, and a full-time student?',
    hint: 'A full-time student was enrolled full time during some part of at least five months of 2026. A technical, trade or mechanical school counts. On-the-job training, correspondence schools and internet-only courses do not.',
  },
  'DC-07': {
    question: 'Was this person permanently and totally disabled at any time in 2026?',
    hint: 'That is being unable to do any substantial gainful activity because of a physical or mental condition that, as a doctor has determined, has lasted or is expected to last for at least a year without a break, or is expected to lead to death.',
  },
  'DC-08': { question: 'Is this person younger than you?' },
  'DC-09': {
    question: 'Could anyone else also claim this person as a qualifying child on a 2026 return?',
    hint: 'For example the other parent, a grandparent, or an aunt or uncle who also lived with this person.',
  },
  'DC-10': { question: 'Did this person pay for more than half of their own support in 2026?' },
  'DC-11': JOINT_RETURN,
  'DC-12': CITIZEN,
  'DC-13': {
    question: 'Is this person your child, stepchild or foster child, or a descendant of one; your brother, sister, half-brother or half-sister, or a child of one; your parent, grandparent or other ancestor; your aunt or uncle; your stepparent, stepbrother or stepsister; or your son-, daughter-, father-, mother-, brother- or sister-in-law?',
  },
  'DC-14': {
    question: 'Did this person live with you all of 2026 as a member of your household?',
    hint: 'Time away for school, illness, a vacation, business or military service counts as living with you. If this person was born or died in 2026, answer for that part of the year. Answer No if your relationship is not lawful where you live.',
  },
  'DC-15': {
    question: 'Could any other person claim this person as their qualifying child?',
    hint: 'Answer No if that other person does not have to file a return, and files none or files only to get back tax that was withheld or paid.',
  },
  'DC-16': { question: 'Will anyone else claim this person as a dependent on a 2026 return?' },
  // $5,300: THRESHOLDS_2026.md TH-06 (Rev. Proc. 2025-32 section 3.23).
  'DC-17': {
    question: "Was this person's gross income for 2026 less than $5,300?",
    hint: 'Gross income is all income that is not exempt from tax. Taxable unemployment pay, taxable scholarships and rents count. Tax-free Social Security does not.',
  },
  'DC-18': { question: 'Is this person permanently and totally disabled, and is the only income above $5,300 pay for work at a sheltered workshop?' },
  'DC-19': {
    question: "Did you pay for more than half of this person's total support in 2026?",
    hint: 'Support includes food, housing, clothing, medical and dental care, education and similar costs. Count what everyone spent, this person included.',
  },
  'DC-20': { question: "Did you and one or more other people together pay for more than half of this person's support, with no one of you paying more than half?" },
  'DC-21': JOINT_RETURN,
  'DC-22': CITIZEN,
  'DC-23': { question: 'Was this person under age 17 on December 31, 2026?' },
  'DC-24': {
    question: 'Does this person have a Social Security number that is valid for employment?',
    hint: 'It must be issued before the due date of your 2026 return, including extensions. Answer No if the card says "Not valid for employment".',
  },
  'DC-27': {
    question: 'Does this person have a Social Security number, an ITIN or an adoption taxpayer identification number (ATIN)?',
    hint: 'It must be issued on or before the due date of your 2026 return, including extensions. A number applied for by then, and then issued, counts.',
  },
};

/** Where a joint return's question or hint is another one. */
const JOINT: Readonly<Partial<Record<AskedId, Partial<Words>>>> = {
  'DC-08': { question: 'Is this person younger than you or your spouse?', hint: 'Being younger than one of you is enough.' },
  'DC-09': { hint: 'For example a parent who is not on this return, a grandparent, or an aunt or uncle who also lived with this person. Your spouse does not count as someone else.' },
  'DC-13': { hint: 'A relative of either of you counts.' },
};

export const wordsOf = (id: AskedId, joint: boolean): Words => ({ ...WORDS[id], ...(joint ? JOINT[id] : {}) });

export const REFUSED: Readonly<Record<RefusalId, RefusedItem>> = {
  'DR-01': {
    what: 'A child whom someone else could also claim.',
    why: "Only one person may claim the child, and who may depends on the other person's return, which the app cannot see.",
  },
  'DR-02': {
    what: 'A relative whom someone else will also claim.',
    why: 'A person can be a dependent on one return only, and the app cannot tell whose claim the IRS would accept.',
  },
  'DR-03': {
    what: 'A child who lived for more than half of 2026 with the other parent, or with someone else.',
    why: 'You can claim the credit only with a signed release from the parent the child lived with (Form 8332 or a similar statement), and the app cannot check it.',
  },
  'DR-04': {
    what: 'A disabled relative with pay from a sheltered workshop.',
    why: 'Part of that pay may not count toward the income limit, and this version does not work that out.',
  },
  'DR-05': {
    what: 'A relative whom several people support together.',
    why: 'Only the one person the others agree on in writing can claim the relative, and the app cannot see the agreement.',
  },
  'DR-06': {
    what: 'A child tax credit or credit for other dependents that was denied or reduced in an earlier year.',
    why: 'The return may need Form 8862, which this version does not cover.',
  },
  'DR-07': {
    what: 'A Social Security card that says "Valid for work only with DHS authorization".',
    why: 'The number counts only while that authorization is valid, which the app cannot check.',
  },
};

const MARRIED = 'a married person who files a joint return cannot be claimed, unless that return is only to get back tax.';
const NOT_CITIZEN = 'neither credit is allowed for a person who is not a U.S. citizen, U.S. national or U.S. resident alien.';
const FILERS_NUMBER = 'each person who files the return needs a Social Security number or an ITIN.';
/** Why a person counts for neither credit, by the question that settled it. */
const NOT_COUNTED: Readonly<Partial<Record<ChecklistId, string>>> = {
  'DC-10': 'a person who paid for more than half of their own support cannot be claimed.',
  'DC-11': MARRIED,
  'DC-12': NOT_CITIZEN,
  'DC-14': 'a person who is not one of these relatives has to live with you all year as a member of your household.',
  'DC-15': "a person who is someone else's qualifying child cannot be claimed as your relative.",
  'DC-18': 'the gross income of a relative has to be less than $5,300.',
  'DC-20': "you have to pay for more than half of the person's support.",
  'DC-21': MARRIED,
  'DC-22': NOT_CITIZEN,
  'DC-26': FILERS_NUMBER,
  'DC-27': 'the person needs a Social Security number, an ITIN or an ATIN.',
  'DC-28': FILERS_NUMBER,
};

export function outcomeText(outcome: Outcome): string {
  switch (outcome.kind) {
    case 'CTC':
      return 'Counts for the child tax credit.';
    case 'ODC':
      return 'Counts for the credit for other dependents.';
    case 'NONE': {
      const why = NOT_COUNTED[outcome.at];
      if (why === undefined) throw new Error(`no words for a person not counted at ${outcome.at}`);
      return `Does not count for a credit: ${why}`;
    }
    case 'refused':
      return `This app cannot check a return with this: ${REFUSED[outcome.refusal].what}`;
  }
}

export const CONTINUE = 'See the estimate';
export const TO_DEPENDENTS = 'Go to "Children and other dependents"';
