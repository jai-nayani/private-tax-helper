// T-APP-02 (D-134): the refusals the answers alone settle, so the user hears of them before doing
// more. The rules and their sentences are the scope guard's own file. A rule that also looks at an
// amount (H-05, B-18, DIV-3/basis) has a computed check, and only the guard in the Worker applies it.
import scopeRules from '../../engine/scope-rules.json' with { type: 'json' };
import type { AboutAnswers } from './about.ts';
import { GROUPS, type QuestionAnswers } from './questions.ts';

/** One thing the app does not handle: the rule's own two sentences. */
export interface RefusedItem {
  readonly what: string;
  readonly why: string;
}

interface Rule {
  readonly class: string | null;
  readonly detect?: { readonly screening?: string; readonly computed?: string; readonly filingStatus?: readonly string[] };
  readonly what?: string;
  readonly why?: string;
}

const RULES = (scopeRules.rules as readonly Rule[]).flatMap(({ class: kind, detect, what, why }) => (
  kind === 'refuse' && detect !== undefined && detect.computed === undefined && what !== undefined && why !== undefined ? [{ detect, item: { what, why } }] : []));

/** The ticked questions that end the flow before any document is added, in the order of the screen. */
export function refusedAnswers({ ticked }: QuestionAnswers): readonly RefusedItem[] {
  return GROUPS.flatMap(({ keys }) => keys)
    .filter((key) => ticked.includes(key))
    .flatMap((key) => RULES.filter(({ detect }) => detect.screening === key).map(({ item }) => item));
}

/** A filing status the app does not cover (D-44). */
export function refusedStatus({ filingStatus }: AboutAnswers): readonly RefusedItem[] {
  return RULES.filter(({ detect }) => filingStatus !== null && detect.filingStatus?.includes(filingStatus)).map(({ item }) => item);
}

export function refusedByAnswers(questions: QuestionAnswers, about: AboutAnswers): readonly RefusedItem[] {
  return [...refusedAnswers(questions), ...refusedStatus(about)];
}
