// Screen 6 (BLUEPRINT 12), T-APP-04 (D-135): the dependents checklist. Each person gets one question
// at a time, and what the person counts for once the answers settle it. A question the app does not
// cover leads to "not covered", whatever else is still unanswered.
import { useState } from 'react';
import { isJoint, unansweredAbout, type Person } from '../about.ts';
import { NO, YES } from '../copy/about.ts';
import { TO_ABOUT } from '../copy/estimate.ts';
import {
  ADD, ANSWER_TEXT, CLAIMER, CLAIMER_HINT, CONTINUE, DENIED, DENIED_HINT, FIRST_ABOUT, HEADING, INTRO, INTRO_JOINT, NOBODY, NOT_NEEDED, NUMBER, NUMBER_HINT, OTHER_NUMBER,
  outcomeText, personTitle, removeText, RETURN_TITLE, wordsOf,
} from '../copy/dependents.ts';
import {
  addPerson, answerPerson, checklist, CHECKLIST, removePerson, type Answer, type AskedId, type DependentsAnswers, type OtherNumber, type ReturnQuestion,
} from '../dependents.ts';
import { hashOf } from '../routes.ts';
import { useAppDispatch, useAppState } from '../state.tsx';
import { Choice } from './Choice.tsx';
import { useFocusOn } from './focus.ts';
import { ScreenHeading } from './Screen.tsx';

/** The id of a question's first choice: "denied", or "2/DC-05" for person 2. */
export const dependentId = (key: string): string => `dependents-${key.replaceAll('/', '-')}`;

const YES_NO = [[true, YES], [false, NO]] as const;
const NUMBERS = (['number', 'dhs', 'none'] satisfies readonly OtherNumber[]).map((value) => [value, OTHER_NUMBER[value]] as const);
const answersTo = (id: AskedId): readonly (readonly [Answer, string])[] => (
  (['yes', 'no', 'dhs'] as const).filter((answer) => CHECKLIST[id][answer] !== undefined).map((answer) => [answer, ANSWER_TEXT[answer]] as const));

export function Dependents() {
  const { about, confirmed, dependents } = useAppState();
  const dispatch = useAppDispatch();
  const [attempted, setAttempted] = useState(false);
  const focusOn = useFocusOn();

  if (about.dependents !== true || unansweredAbout(about, confirmed).length > 0) {
    return (
      <>
        <ScreenHeading>{HEADING}</ScreenHeading>
        <p>{about.dependents === false ? NOT_NEEDED : FIRST_ABOUT}</p>
        <p>
          <a href={hashOf('aboutYou')}>{TO_ABOUT}</a>
        </p>
      </>
    );
  }

  const joint = isJoint(about);
  const { asked, nobody, walks, unanswered, refusals } = checklist(about, dependents);
  const missing = attempted ? unanswered : [];
  const say = (next: DependentsAnswers): void => dispatch({ type: 'answerDependents', dependents: next });

  // The button that was pressed goes away, or stays far from the new questions: move to a person's first one.
  const moveTo = (person: { readonly id: number } | undefined): void => {
    if (person !== undefined) focusOn(dependentId(`${person.id}/DC-02`));
  };

  function add(): void {
    const more = addPerson(dependents);
    say(more);
    moveTo(more.people.at(-1));
  }

  function remove(id: number, index: number): void {
    const fewer = removePerson(dependents, id);
    say(fewer);
    moveTo(fewer.people[index] ?? fewer.people.at(-1));
  }

  function next(): void {
    if (refusals.length > 0) {
      window.location.hash = hashOf('notCovered');
      return;
    }
    const [first] = unanswered;
    if (first === undefined) {
      window.location.hash = hashOf('estimate');
      return;
    }
    setAttempted(true);
    focusOn(dependentId(first));
  }

  function ofReturn(key: ReturnQuestion) {
    const common = { id: dependentId(key), missing: missing.includes(key) };
    if (key === 'claimer') {
      return (
        <Choice
          key={key} {...common} question={CLAIMER[joint ? 'joint' : 'single']} hint={CLAIMER_HINT} choices={YES_NO} answer={dependents.claimerFiles}
          onAnswer={(claimerFiles) => say({ ...dependents, claimerFiles })}
        />
      );
    }
    if (key === 'denied') {
      return (
        <Choice
          key={key} {...common} question={DENIED} hint={DENIED_HINT} choices={YES_NO} answer={dependents.denied}
          onAnswer={(denied) => say({ ...dependents, denied })}
        />
      );
    }
    const person: Person = key === 'number/primary' ? 'primary' : 'spouse';
    return (
      <Choice
        key={key} {...common} question={NUMBER[person]} hint={NUMBER_HINT} choices={NUMBERS} answer={dependents.numbers[person]} stacked
        onAnswer={(number) => say({ ...dependents, numbers: { ...dependents.numbers, [person]: number } })}
      />
    );
  }

  return (
    <>
      <ScreenHeading>{HEADING}</ScreenHeading>
      {INTRO.map((sentence) => (
        <p key={sentence}>{sentence}</p>
      ))}
      {joint ? <p>{INTRO_JOINT}</p> : null}
      <section aria-labelledby="dependents-return">
        <h2 id="dependents-return">{RETURN_TITLE}</h2>
        {asked.map(ofReturn)}
        <p role="status">{nobody ? NOBODY : ''}</p>
      </section>
      {walks.map(({ person, asked: questions, outcome }, index) => (
        <section key={person.id} aria-labelledby={`dependents-person-${person.id}`}>
          <h2 id={`dependents-person-${person.id}`}>{personTitle(index + 1)}</h2>
          {questions.map((id) => {
            const key = `${person.id}/${id}`;
            const choices = answersTo(id);
            return (
              <Choice
                key={id}
                id={dependentId(key)}
                {...wordsOf(id, joint)}
                choices={choices}
                answer={person.answers[id] ?? null}
                missing={missing.includes(key)}
                stacked={choices.length > 2}
                onAnswer={(answer) => say(answerPerson(dependents, person.id, id, answer))}
              />
            );
          })}
          <p className="outcome" role="status">
            {outcome === null ? '' : outcomeText(outcome)}
          </p>
          {walks.length > 1 ? (
            <p>
              <button type="button" className="secondary" onClick={() => remove(person.id, index)}>
                {removeText(index + 1)}
              </button>
            </p>
          ) : null}
        </section>
      ))}
      <div className="actions">
        {nobody || walks.length === 0 ? null : (
          <button type="button" className="secondary" onClick={add}>
            {ADD}
          </button>
        )}
        <button type="button" onClick={next}>
          {CONTINUE}
        </button>
      </div>
    </>
  );
}
