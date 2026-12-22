// T-APP-06 (D-134): from what the user confirmed and answered to the engine's input, and what stops
// it. Nothing the user added or said is left out silently: an added document without a confirmed form
// stops the estimate, and so does a dependent not asked about to the end, or an answer that needs
// a checklist not built yet. Pure.
import { filerOf, isJoint, notBuiltYet, ownerOf, unansweredAbout, type NotBuiltYet } from './about.ts';
import type { ConfirmedForm } from './check.ts';
import { checkTaxInput, type Finding, type TaxInput } from './contracts.ts';
import { checklist, countsOf } from './dependents.ts';
import { screeningOf } from './questions.ts';
import type { ReadForm } from './reading.ts';
import { refusedByAnswers, type RefusedItem } from './refusals.ts';
import type { AppState } from './state.tsx';

/** Something still to do before an estimate, in the order of the flow. */
export type Blocker =
  | { readonly kind: 'questions' }
  | { readonly kind: 'noForms' }
  | { readonly kind: 'unconfirmed'; readonly names: readonly string[] }
  | { readonly kind: 'aboutYou' }
  | { readonly kind: 'dependents' }
  | { readonly kind: 'notBuilt'; readonly item: NotBuiltYet };

export type Prepared =
  | { readonly status: 'ready'; readonly input: TaxInput }
  | { readonly status: 'refused'; readonly items: readonly RefusedItem[] }
  | { readonly status: 'blocked'; readonly blockers: readonly Blocker[] };

/** What the user has said and added, of the app's state. */
export type Said = Pick<AppState, 'questions' | 'about' | 'dependents' | 'confirmed' | 'documents' | 'nativeDocuments'>;

export const formsOf = (confirmed: readonly ConfirmedForm[], form: ReadForm): readonly ConfirmedForm[] => confirmed.filter((each) => each.form === form);

export function prepare({ questions, about, dependents, confirmed, documents, nativeDocuments }: Said): Prepared {
  const items = refusedByAnswers(questions, about, dependents);
  if (items.length > 0) return { status: 'refused', items };
  const screening = screeningOf(questions);
  const unconfirmed = [
    ...documents.map((document) => document.file.name),
    ...nativeDocuments.filter((document) => !confirmed.some((form) => form.documentId === document.id)).map((document) => document.name),
  ];
  const people = checklist(about, dependents);
  const blockers: Blocker[] = [
    ...(screening === null ? [{ kind: 'questions' as const }] : []),
    ...(confirmed.length === 0 ? [{ kind: 'noForms' as const }] : []),
    ...(unconfirmed.length > 0 ? [{ kind: 'unconfirmed' as const, names: unconfirmed }] : []),
    ...(unansweredAbout(about, confirmed).length > 0 ? [{ kind: 'aboutYou' as const }] : []),
    ...(people.unanswered.length > 0 ? [{ kind: 'dependents' as const }] : []),
    ...notBuiltYet(about).map((item) => ({ kind: 'notBuilt' as const, item })),
  ];
  if (screening === null || blockers.length > 0) return { status: 'blocked', blockers };

  const owned = (form: ReadForm) => formsOf(confirmed, form).map((each) => ({ ...each.values, owner: ownerOf(about, each) }));
  const check = checkTaxInput({
    schemaVersion: 1,
    taxYear: 2026,
    filingStatus: about.filingStatus,
    primary: filerOf(about, 'primary'),
    ...(isJoint(about) ? { spouse: filerOf(about, 'spouse') } : {}),
    dependents: countsOf(people),
    w2s: owned('W-2'),
    f1099Int: owned('1099-INT'),
    f1099Div: owned('1099-DIV'),
    screening,
  });
  if (check.status !== 'valid') throw new Error(`the answers do not make a TaxInput: ${check.status}`);
  return { status: 'ready', input: check.input };
}

/**
 * Whether two confirmed forms of one kind hold the same boxes: often two copies of one form (a W-2
 * comes with copies B, C and 2), which would be counted twice.
 */
export function hasTwins(confirmed: readonly ConfirmedForm[]): boolean {
  const seen = confirmed.map(({ form, values: { id: _id, provenance: _provenance, ...boxes } }) => (
    JSON.stringify([form, Object.entries(boxes).filter(([key]) => key !== 'employerName' && key !== 'payerName').sort(([a], [b]) => (a < b ? -1 : 1))])));
  return new Set(seen).size < seen.length;
}

const DOCUMENT_PATH = /^\/(w2s|f1099Int|f1099Div)\/([0-9]+)(?:\/|$)/;
const LIST: Readonly<Record<string, ReadForm>> = { w2s: 'W-2', f1099Int: '1099-INT', f1099Div: '1099-DIV' };

/** The confirmed form a finding is about, when it is about one. */
export function formAt(where: string, confirmed: readonly ConfirmedForm[]): ConfirmedForm | null {
  const match = DOCUMENT_PATH.exec(where);
  const list = match?.[1] === undefined ? undefined : LIST[match[1]];
  return list === undefined ? null : (formsOf(confirmed, list)[Number(match?.[2])] ?? null);
}

/** One thing to say, and every form it is about. The guard gives one finding per place. */
export interface Remark {
  readonly code: string;
  readonly what: string;
  readonly why: string;
  readonly forms: readonly ConfirmedForm[];
}

export function remarks(findings: readonly Finding[], confirmed: readonly ConfirmedForm[]): readonly Remark[] {
  const byCode = new Map<string, Remark>();
  for (const { code, what, why, where } of findings) {
    const form = formAt(where, confirmed);
    const forms = byCode.get(code)?.forms ?? [];
    byCode.set(code, { code, what, why, forms: form === null || forms.includes(form) ? forms : [...forms, form] });
  }
  return [...byCode.values()];
}

/** The headline: which way it goes, how much, and whether it is a bound (D-62: any class C notice). */
export interface Headline {
  readonly way: 'refund' | 'owed' | 'even';
  readonly cents: number;
  readonly bound: boolean;
}

export function headline(amounts: { readonly refund: number; readonly amountOwed: number }, notices: readonly Finding[]): Headline {
  const bound = notices.some((notice) => notice.class === 'conservative');
  if (amounts.refund > 0 && amounts.amountOwed > 0) throw new Error('a return cannot have both a refund and an amount owed');
  if (amounts.refund > 0) return { way: 'refund', cents: amounts.refund, bound };
  return amounts.amountOwed > 0 ? { way: 'owed', cents: amounts.amountOwed, bound } : { way: 'even', cents: 0, bound };
}
