// Screens 6 and 7 (BLUEPRINT 12), T-APP-06 in its basic form (D-134): the estimate, in BLUEPRINT 9's
// order. It is worked out in the engine Worker each time this screen opens and is kept nowhere
// else, so it always belongs to the answers and forms of now. The "why" of each amount is T-EXP-01's.
import { useEffect, useMemo, useState } from 'react';
import { FILER_QUESTIONS, isJoint, ownerOf, people } from '../about.ts';
import { assumedText } from '../assumed.ts';
import { WorkerError } from '../../../engine-worker/src/client.ts';
import type { Amounts, EngineOutput } from '../contracts.ts';
import { DEPENDENTS_QUESTION, FILER_QUESTION, NO, OWNER, STATUS, STATUS_QUESTION, YES } from '../copy/about.ts';
import { NOBODY, outcomeText, personTitle, TO_DEPENDENTS } from '../copy/dependents.ts';
import {
  ACTC_REFUND, AMOUNT_LABEL, ASSUMED_HEADING, ASSUMED_INTRO, blockerText, BOUND, CALCULATED_HEADING, CHECK_HEADING, FAILED, formLabels, FOUND_ON, GIVEN_FORMS, GIVEN_HEADING, HEADING,
  headlineText, HOW_NOT_SHOWN, NEXT, NUMBERS_NOT_CHECKED, NEXT_HEADING, NOT_CALCULATED_HEADING, NOT_CALCULATED_INTRO, NOT_INCLUDED_INTRO, NOT_YET, STANDING, TAX_YEAR, TO_ABOUT, TO_DOCUMENTS, TO_QUESTIONS, TRY_AGAIN,
  TWINS, UNCHECKED, WORKING,
} from '../copy/estimate.ts';
import { NOT_COVERED_HEADING } from '../copy/questions.ts';
import { checklist } from '../dependents.ts';
import { estimate } from '../engine.ts';
import { hasTwins, headline, prepare, remarks, type Prepared, type Remark } from '../estimate.ts';
import { dollarsText } from '../money.ts';
import { hashOf, type ScreenId } from '../routes.ts';
import { useAppState } from '../state.tsx';
import { RefusedList } from './NotCovered.tsx';
import { ScreenHeading } from './Screen.tsx';

/** Shown even when zero; any other amount is shown when it is not zero. */
const ALWAYS: readonly (keyof Amounts)[] = [
  'wages', 'totalIncome', 'agi', 'standardDeduction', 'totalDeductions', 'taxableIncome', 'taxBeforeCredits', 'totalTax', 'withholdingW2', 'totalPayments',
];
/** The notice D-46 asks to be prominent. */
const EARNED_INCOME_CREDIT = 'H-17-POSSIBLE';

type Outcome = { readonly kind: 'output'; readonly output: EngineOutput } | { readonly kind: 'failed'; readonly code: string };

/** The engine's answer to what is prepared now; null while it is worked out. An answer to anything earlier is dropped. */
function useOutcome(prepared: Prepared): { readonly outcome: Outcome | null; readonly again: () => void } {
  const [answer, setAnswer] = useState<{ readonly to: Prepared; readonly outcome: Outcome } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (prepared.status !== 'ready') return;
    let current = true;
    const answered = (outcome: Outcome): void => {
      if (current) setAnswer({ to: prepared, outcome });
    };
    estimate(prepared.input).then(
      (output) => answered({ kind: 'output', output }),
      // The code only: an error's message can quote what the user entered.
      (error: unknown) => answered({ kind: 'failed', code: error instanceof WorkerError ? error.code : 'UNKNOWN' }),
    );
    return () => {
      current = false;
    };
  }, [prepared, attempt]);
  return {
    outcome: answer !== null && answer.to === prepared ? answer.outcome : null,
    again: () => {
      setAnswer(null);
      setAttempt((count) => count + 1);
    },
  };
}

/** A way back to every screen with answers in it. */
function Links() {
  const { about } = useAppState();
  const to: readonly (readonly [ScreenId, string])[] = [
    ['documents', TO_DOCUMENTS], ['aboutYou', TO_ABOUT], ...(about.dependents === true ? [['dependents', TO_DEPENDENTS] as const] : []), ['questions', TO_QUESTIONS],
  ];
  return (
    <ul className="choices">
      {to.map(([id, label]) => (
        <li key={id}>
          <a href={hashOf(id)}>{label}</a>
        </li>
      ))}
    </ul>
  );
}

function Result({ output, amounts }: { readonly output: EngineOutput; readonly amounts: Amounts }) {
  const { about, confirmed, dependents } = useAppState();
  const labels = formLabels(confirmed);
  const found = remarks(output.notices, confirmed);
  const ofClass = (kind: string): readonly Remark[] => {
    const codes = output.notices.filter((notice) => notice.class === kind).map((notice) => notice.code);
    return found.filter((remark) => codes.includes(remark.code));
  };
  const on = (remark: Remark): string => (remark.forms.length === 0 ? '' : ` ${FOUND_ON}${remark.forms.map((form) => labels[confirmed.indexOf(form)]).join('; ')}.`);
  const result = headline(amounts, output.notices);
  const credit = found.find((remark) => remark.code === EARNED_INCOME_CREDIT);
  const checks = ofClass('check');
  const left = ofClass('conservative');
  const { nobody, walks } = checklist(about, dependents);
  const assumed = assumedText(output.assumedZero, output.notices.map((notice) => notice.code));
  return (
    <>
      <p className="headline">{headlineText(result)}</p>
      <p>{TAX_YEAR}</p>
      {result.bound ? <p>{BOUND}</p> : null}
      {amounts.additionalChildTaxCredit > 0 ? <p>{ACTC_REFUND}</p> : null}
      {credit === undefined ? null : <p className="notice">{credit.what}</p>}
      <p>{STANDING}</p>

      <h2>{GIVEN_HEADING}</h2>
      <p>{GIVEN_FORMS}</p>
      <ul>
        {confirmed.map((form, index) => {
          const owner = isJoint(about) ? ownerOf(about, form) : null;
          return (
            <li key={form.id}>
              {labels[index]}
              {owner === null ? '' : `: ${OWNER[owner]}`}
            </li>
          );
        })}
      </ul>
      {hasTwins(confirmed) ? <p className="notice">{TWINS}</p> : null}
      <p>{UNCHECKED}</p>
      <ul>
        <li>
          {STATUS_QUESTION}: {about.filingStatus === null ? '' : STATUS[about.filingStatus]}
        </li>
        {people(about).flatMap((person) => FILER_QUESTIONS.map((question) => (
          <li key={`${person}/${question}`}>
            {FILER_QUESTION[person][question]} {about[person][question] === true ? YES : NO}
          </li>
        )))}
        <li>
          {DEPENDENTS_QUESTION} {about.dependents === true ? YES : NO}
        </li>
        {nobody ? <li>{NOBODY}</li> : null}
        {walks.map(({ person, outcome }, index) => (
          <li key={person.id}>
            {personTitle(index + 1)}: {outcome === null ? '' : outcomeText(outcome)}
          </li>
        ))}
      </ul>
      {walks.length === 0 ? null : <p>{NUMBERS_NOT_CHECKED}</p>}
      {checks.length === 0 ? null : (
        <>
          <h3>{CHECK_HEADING}</h3>
          <ul className="remarks">
            {checks.map((remark) => (
              <li key={remark.code}>
                <strong>{remark.what}</strong> {remark.why}
                {on(remark)}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>{CALCULATED_HEADING}</h2>
      <table className="amounts">
        <tbody>
          {(Object.keys(AMOUNT_LABEL) as (keyof Amounts)[]).filter((name) => ALWAYS.includes(name) || amounts[name] !== 0).map((name) => (
            <tr key={name}>
              <th scope="row">{AMOUNT_LABEL[name]}</th>
              <td>{dollarsText(amounts[name])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{HOW_NOT_SHOWN}</p>

      <h2>{ASSUMED_HEADING}</h2>
      <p>{ASSUMED_INTRO}</p>
      <ul>
        {assumed.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>

      <h2>{NOT_CALCULATED_HEADING}</h2>
      {left.length === 0 ? null : (
        <>
          <p>{NOT_CALCULATED_INTRO}</p>
          <ul>
            {left.map((remark) => (
              <li key={remark.code}>
                {remark.what}
                {on(remark)}
              </li>
            ))}
          </ul>
        </>
      )}
      <p>{NOT_INCLUDED_INTRO}</p>
      <ul className="remarks">
        {ofClass('informational').map((remark) => (
          <li key={remark.code}>
            <strong>{remark.what}</strong> {remark.why}
          </li>
        ))}
      </ul>

      <h2>{NEXT_HEADING}</h2>
      <p>{NEXT}</p>
      <Links />
    </>
  );
}

export function Estimate() {
  const { questions, about, dependents, confirmed, documents, nativeDocuments } = useAppState();
  const prepared = useMemo(
    () => prepare({ questions, about, dependents, confirmed, documents, nativeDocuments }),
    [questions, about, dependents, confirmed, documents, nativeDocuments],
  );
  const { outcome, again } = useOutcome(prepared);

  if (prepared.status === 'refused') {
    return (
      <>
        <ScreenHeading>{NOT_COVERED_HEADING}</ScreenHeading>
        <RefusedList items={prepared.items} />
        <Links />
      </>
    );
  }
  if (prepared.status === 'blocked') {
    return (
      <>
        <ScreenHeading>{HEADING}</ScreenHeading>
        <p>{NOT_YET}</p>
        <ul className="remarks">
          {prepared.blockers.map((blocker) => {
            const { text, to, link } = blockerText(blocker);
            return (
              <li key={text}>
                {text} <a href={hashOf(to)}>{link}</a>
              </li>
            );
          })}
        </ul>
      </>
    );
  }

  const output = outcome?.kind === 'output' ? outcome.output : null;
  const refused = output?.status === 'refused';
  const amounts = output?.status === 'ok' ? output.amounts : undefined;
  const failure = outcome === null || refused || amounts !== undefined ? null : outcome.kind === 'failed' ? outcome.code : 'NO_AMOUNTS';
  const labels = formLabels(confirmed);
  const said = outcome === null ? WORKING : refused ? NOT_COVERED_HEADING : output !== null && amounts !== undefined ? headlineText(headline(amounts, output.notices)) : FAILED;
  return (
    <>
      <ScreenHeading>{refused ? NOT_COVERED_HEADING : HEADING}</ScreenHeading>
      <p className="visually-hidden" role="status">
        {said}
      </p>
      {outcome === null ? <p aria-hidden="true">{WORKING}</p> : null}
      {output !== null && amounts !== undefined ? <Result output={output} amounts={amounts} /> : null}
      {output !== null && refused ? (
        <>
          <RefusedList
            items={remarks(output.refusals, confirmed).map(({ what, why, forms }) => ({
              what, why, ...(forms.length === 0 ? {} : { on: `${FOUND_ON}${forms.map((form) => labels[confirmed.indexOf(form)]).join('; ')}.` }),
            }))}
          />
          <Links />
        </>
      ) : null}
      {failure === null ? null : (
        <>
          <p className="notice">
            {FAILED} ({failure})
          </p>
          <p>
            <button type="button" onClick={again}>
              {TRY_AGAIN}
            </button>
          </p>
        </>
      )}
    </>
  );
}
