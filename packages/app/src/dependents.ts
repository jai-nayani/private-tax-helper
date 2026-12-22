// T-APP-04 (D-135): the dependents checklist. The questions, their order and what each answer leads
// to are the verifier's (docs/RESEARCH/DEPENDENTS_2026.md A.1, A.2 and B.4), under the same ids, and
// tests/dependents.test.mjs compares this table with that file row by row. The engine is given two
// counts and nothing else (D-59). Pure: no screen, no Worker. The words are in copy/dependents.ts.
import { isJoint, people, type AboutAnswers, type Person } from './about.ts';

/** "dhs": the card says "Valid for work only with DHS authorization". */
export type Answer = 'yes' | 'no' | 'dhs';
export type AskedId =
  | 'DC-02' | 'DC-03' | 'DC-04' | 'DC-05' | 'DC-06' | 'DC-07' | 'DC-08' | 'DC-09' | 'DC-10' | 'DC-11' | 'DC-12' | 'DC-13' | 'DC-14' | 'DC-15' | 'DC-16'
  | 'DC-17' | 'DC-18' | 'DC-19' | 'DC-20' | 'DC-21' | 'DC-22' | 'DC-23' | 'DC-24' | 'DC-27';
/** Questions about the filers' own numbers: answered once for the whole return, never per person. */
export type FilerId = 'DC-25' | 'DC-26' | 'DC-28';
export type ChecklistId = AskedId | FilerId;
export type RefusalId = 'DR-01' | 'DR-02' | 'DR-03' | 'DR-04' | 'DR-05' | 'DR-06' | 'DR-07';
/** CTC: counts for the child tax credit. ODC: counts for the credit for other dependents. NONE: counts for neither. */
type End = 'CTC' | 'ODC' | 'NONE' | RefusalId;

export const CHECKLIST: Readonly<Record<ChecklistId, Readonly<Partial<Record<Answer, ChecklistId | End>>>>> = {
  // A qualifying child: relationship, home, age, no other claim, own support, joint return, citizenship.
  'DC-02': { yes: 'DC-03', no: 'DC-13' },
  'DC-03': { yes: 'DC-05', no: 'DC-04' },
  'DC-04': { no: 'DC-13', yes: 'DR-03' },
  'DC-05': { yes: 'DC-08', no: 'DC-06' },
  'DC-06': { yes: 'DC-08', no: 'DC-07' },
  'DC-07': { yes: 'DC-09', no: 'DC-13' },
  'DC-08': { yes: 'DC-09', no: 'DC-13' },
  'DC-09': { no: 'DC-10', yes: 'DR-01' },
  'DC-10': { no: 'DC-11', yes: 'NONE' },
  'DC-11': { no: 'DC-12', yes: 'NONE' },
  'DC-12': { yes: 'DC-23', no: 'NONE' },
  // A qualifying relative: relationship or home, no other claim, income, support, joint return, citizenship.
  'DC-13': { yes: 'DC-15', no: 'DC-14' },
  'DC-14': { yes: 'DC-15', no: 'NONE' },
  'DC-15': { no: 'DC-16', yes: 'NONE' },
  'DC-16': { no: 'DC-17', yes: 'DR-02' },
  'DC-17': { yes: 'DC-19', no: 'DC-18' },
  'DC-18': { no: 'NONE', yes: 'DR-04' },
  'DC-19': { yes: 'DC-21', no: 'DC-20' },
  'DC-20': { no: 'NONE', yes: 'DR-05' },
  'DC-21': { no: 'DC-22', yes: 'NONE' },
  'DC-22': { yes: 'DC-27', no: 'NONE' },
  // Which credit: age 17, and everyone's identification numbers.
  'DC-23': { yes: 'DC-24', no: 'DC-27' },
  'DC-24': { yes: 'DC-25', no: 'DC-27', dhs: 'DR-07' },
  'DC-25': { yes: 'DC-26', no: 'DC-27' },
  'DC-26': { yes: 'CTC', no: 'NONE' },
  'DC-27': { yes: 'DC-28', no: 'NONE' },
  'DC-28': { yes: 'ODC', no: 'NONE' },
};

/** What a filer without a Social Security number valid for employment has instead (FQ-04 to FQ-06). */
export type OtherNumber = 'number' | 'dhs' | 'none';

export interface Dependent {
  readonly id: number;
  readonly answers: Readonly<Partial<Record<AskedId, Answer>>>;
}

export interface DependentsAnswers {
  /** DC-01's exception: whether the person who can claim a filer files a return of their own. */
  readonly claimerFiles: boolean | null;
  readonly numbers: Readonly<Record<Person, OtherNumber | null>>;
  /** DR-06: a child credit denied or reduced in an earlier year. */
  readonly denied: boolean | null;
  readonly people: readonly Dependent[];
}

export const NO_DEPENDENTS_SAID: DependentsAnswers = { claimerFiles: null, numbers: { primary: null, spouse: null }, denied: null, people: [{ id: 1, answers: {} }] };

export const addPerson = (said: DependentsAnswers): DependentsAnswers => (
  { ...said, people: [...said.people, { id: Math.max(0, ...said.people.map(({ id }) => id)) + 1, answers: {} }] });
export const removePerson = (said: DependentsAnswers, id: number): DependentsAnswers => ({ ...said, people: said.people.filter((person) => person.id !== id) });
export const answerPerson = (said: DependentsAnswers, id: number, question: AskedId, answer: Answer): DependentsAnswers => (
  { ...said, people: said.people.map((person) => (person.id === id ? { ...person, answers: { ...person.answers, [question]: answer } } : person)) });

/** The filers' own answers, as DC-25, DC-26 and DC-28 ask for them. */
function filerAnswers(about: AboutAnswers, { numbers }: DependentsAnswers): Readonly<Record<FilerId, Answer>> {
  const valid = people(about).filter((person) => about[person].hasValidSsn === true);
  const everyone = people(about).every((person) => valid.includes(person) || numbers[person] === 'number');
  return {
    'DC-25': valid.length > 0 ? 'yes' : 'no',
    // Asked of the other spouse only. A return with one filer has none, so it goes on as the table's "single" does.
    'DC-26': !isJoint(about) || everyone ? 'yes' : 'no',
    'DC-28': everyone ? 'yes' : 'no',
  };
}

const isFilerId = (id: ChecklistId): id is FilerId => id === 'DC-25' || id === 'DC-26' || id === 'DC-28';
const isQuestion = (next: ChecklistId | End): next is ChecklistId => next in CHECKLIST;

/** Where one person's answers lead. `at` is the question that settled it. */
export type Outcome =
  | { readonly kind: 'CTC' | 'ODC' }
  | { readonly kind: 'NONE'; readonly at: ChecklistId }
  | { readonly kind: 'refused'; readonly refusal: RefusalId };

export interface Walk {
  /** The questions to show, in order: every one answered on the way, then the next one if there is one. */
  readonly asked: readonly AskedId[];
  /** Null while the last of `asked` has no answer. */
  readonly outcome: Outcome | null;
}

/** One person's way through the checklist. Answers to questions no longer on the way are not looked at. */
export function walk(about: AboutAnswers, said: DependentsAnswers, { answers }: Dependent): Walk {
  const filers = filerAnswers(about, said);
  const asked: AskedId[] = [];
  let at: ChecklistId = 'DC-02';
  for (;;) {
    let answer: Answer | undefined;
    if (isFilerId(at)) answer = filers[at];
    else {
      asked.push(at);
      answer = answers[at];
    }
    if (answer === undefined) return { asked, outcome: null };
    const next: ChecklistId | End | undefined = CHECKLIST[at][answer];
    if (next === undefined) throw new Error(`${at} has no answer "${answer}"`);
    if (isQuestion(next)) at = next;
    else if (next === 'NONE') return { asked, outcome: { kind: next, at } };
    else if (next === 'CTC' || next === 'ODC') return { asked, outcome: { kind: next } };
    else return { asked, outcome: { kind: 'refused', refusal: next } };
  }
}

/** What is asked once for the return, before any person. */
export type ReturnQuestion = 'claimer' | 'number/primary' | 'number/spouse' | 'denied';

export interface Checklist {
  readonly asked: readonly ReturnQuestion[];
  /** DC-01: a filer who can be claimed as a dependent cannot claim anyone, so nobody else is asked about. */
  readonly nobody: boolean;
  readonly walks: readonly (Walk & { readonly person: Dependent })[];
  /** The questions still to answer, in the order of the screen: "denied", or "2/DC-05" for person 2. */
  readonly unanswered: readonly string[];
  /** Each once, in the order of the screen. Any one of them ends the flow. */
  readonly refusals: readonly RefusalId[];
}

const NOT_ASKED: Checklist = { asked: [], nobody: false, walks: [], unanswered: [], refusals: [] };

/** The whole checklist as it stands. "About you" must be answered first: its answers decide what is asked here. */
export function checklist(about: AboutAnswers, said: DependentsAnswers): Checklist {
  if (about.dependents !== true) return NOT_ASKED;
  const claimed = people(about).some((person) => about[person].claimedOnAnotherReturn === true);
  if (claimed && said.claimerFiles !== false) {
    return { ...NOT_ASKED, asked: ['claimer'], nobody: said.claimerFiles === true, unanswered: said.claimerFiles === null ? ['claimer'] : [] };
  }
  const without = people(about).filter((person) => about[person].hasValidSsn === false);
  const walks = said.people.map((person) => ({ person, ...walk(about, said, person) }));
  const refusals: RefusalId[] = [
    ...(without.some((person) => said.numbers[person] === 'dhs') ? ['DR-07' as const] : []),
    ...(said.denied === true ? ['DR-06' as const] : []),
    ...walks.flatMap(({ outcome }) => (outcome?.kind === 'refused' ? [outcome.refusal] : [])),
  ];
  return {
    asked: [...(claimed ? ['claimer' as const] : []), ...without.map((person) => `number/${person}` as const), 'denied'],
    nobody: false,
    walks,
    unanswered: [
      ...without.filter((person) => said.numbers[person] === null).map((person) => `number/${person}`),
      ...(said.denied === null ? ['denied'] : []),
      ...walks.filter(({ outcome }) => outcome === null).map(({ person, asked }) => `${person.id}/${asked.at(-1) ?? ''}`),
    ],
    refusals: [...new Set(refusals)],
  };
}

/** The engine's two counts, from a checklist that is finished. */
export function countsOf({ walks, unanswered, refusals }: Checklist): { readonly childTaxCreditChildren: number; readonly otherDependents: number } {
  if (unanswered.length > 0 || refusals.length > 0) throw new Error('the dependents checklist is not finished');
  const count = (kind: 'CTC' | 'ODC'): number => walks.filter(({ outcome }) => outcome?.kind === kind).length;
  return { childTaxCreditChildren: count('CTC'), otherDependents: count('ODC') };
}
