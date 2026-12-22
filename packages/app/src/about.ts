// T-APP-03 (D-134): what "About you" asks, and what is still missing from it. Nothing has a default:
// null is a question not answered yet. Pure: no screen. The words are in copy/about.ts.
import type { ConfirmedForm } from './check.ts';
import type { AccountOwner, Filer, FilingStatus } from './contracts.ts';

export const STATUSES: readonly FilingStatus[] = ['single', 'marriedFilingJointly', 'headOfHousehold', 'marriedFilingSeparately', 'qualifiedSurvivingSpouse'];

export type Person = 'primary' | 'spouse';
export const FILER_QUESTIONS = ['age65OrOlder', 'blind', 'claimedOnAnotherReturn', 'hasValidSsn'] as const;
export type FilerQuestion = (typeof FILER_QUESTIONS)[number];
export type FilerAnswers = Readonly<Record<FilerQuestion, boolean | null>>;

export interface AboutAnswers {
  readonly filingStatus: FilingStatus | null;
  readonly primary: FilerAnswers;
  readonly spouse: FilerAnswers;
  /** Whether there is a child or anyone else the filer could claim. */
  readonly dependents: boolean | null;
  /** Whose each confirmed form is, by its id; asked on a joint return only. */
  readonly owners: Readonly<Record<string, AccountOwner>>;
}

const UNANSWERED: FilerAnswers = { age65OrOlder: null, blind: null, claimedOnAnotherReturn: null, hasValidSsn: null };
export const NOTHING_SAID: AboutAnswers = { filingStatus: null, primary: UNANSWERED, spouse: UNANSWERED, dependents: null, owners: {} };

export const isJoint = (about: AboutAnswers): boolean => about.filingStatus === 'marriedFilingJointly';
export const people = (about: AboutAnswers): readonly Person[] => (isJoint(about) ? ['primary', 'spouse'] : ['primary']);

/** Whose a form can be: a W-2 is one person's; an account can be both spouses'. */
export function ownersFor(form: ConfirmedForm): readonly AccountOwner[] {
  return form.form === 'W-2' ? ['primary', 'spouse'] : ['primary', 'spouse', 'joint'];
}

/** Whose the form is, or null when a joint return's user has not said. */
export function ownerOf(about: AboutAnswers, form: ConfirmedForm): AccountOwner | null {
  if (!isJoint(about)) return 'primary';
  const owner = about.owners[form.id];
  return owner !== undefined && ownersFor(form).includes(owner) ? owner : null;
}

/** The questions not answered yet, in the order of the screen: filingStatus, primary/blind, dependents, owner/<id>. */
export function unansweredAbout(about: AboutAnswers, forms: readonly ConfirmedForm[]): readonly string[] {
  return [
    ...(about.filingStatus === null ? ['filingStatus'] : []),
    ...people(about).flatMap((person) => FILER_QUESTIONS.filter((question) => about[person][question] === null).map((question) => `${person}/${question}`)),
    ...(about.dependents === null ? ['dependents'] : []),
    ...forms.filter((form) => ownerOf(about, form) === null).map((form) => `owner/${form.id}`),
  ];
}

/** What the user said that needs a checklist this app does not have yet, with the card that builds it. */
export type NotBuiltYet = 'headOfHousehold' | 'dependents';
export const BUILT_BY: Readonly<Record<NotBuiltYet, string>> = { headOfHousehold: 'T-APP-11', dependents: 'T-APP-04' };

export function notBuiltYet(about: AboutAnswers): readonly NotBuiltYet[] {
  return [...(about.filingStatus === 'headOfHousehold' ? ['headOfHousehold' as const] : []), ...(about.dependents === true ? ['dependents' as const] : [])];
}

/** One person's answers as the contract holds them; every question must be answered. */
export function filerOf(about: AboutAnswers, person: Person): Filer {
  const { age65OrOlder, blind, claimedOnAnotherReturn, hasValidSsn } = about[person];
  if (age65OrOlder === null || blind === null || claimedOnAnotherReturn === null || hasValidSsn === null) throw new Error(`${person} has a question not answered`);
  const filer: Filer = { age65OrOlder, blind, claimedOnAnotherReturn, hasValidSsn };
  // Schedule 1-A (2026 draft) Part V: born before January 2, 1962, with a valid Social Security
  // number, and on a joint return if married (SCH1A-2026-DFT p.4). All three are asked already.
  return age65OrOlder ? { ...filer, seniorDeductionEligible: hasValidSsn && about.filingStatus !== 'marriedFilingSeparately' } : filer;
}
