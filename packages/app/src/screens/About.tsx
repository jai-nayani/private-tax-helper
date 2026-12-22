// Screen 5 (BLUEPRINT 12), T-APP-03 (D-134): filing status, the filer and the spouse, dependents, and
// on a joint return whose each confirmed form is. Every question waits for an answer; none has a default.
import { useState } from 'react';
import {
  FILER_QUESTIONS, isJoint, notBuiltYet, ownerOf, ownersFor, people, STATUSES, unansweredAbout, type AboutAnswers, type FilerQuestion, type NotBuiltYet, type Person,
} from '../about.ts';
import {
  ANSWER_THIS, CONTINUE, DEPENDENTS_QUESTION, DEPENDENTS_TITLE, FILER_HINT, FILER_QUESTION, INTRO, NO, NOT_BUILT, OWNER, ownerQuestion, OWNERS_TITLE, PERSON, STATUS,
  STATUS_QUESTION, YES,
} from '../copy/about.ts';
import { formLabels } from '../copy/estimate.ts';
import { refusedStatus } from '../refusals.ts';
import { hashOf } from '../routes.ts';
import { useAppDispatch, useAppState } from '../state.tsx';
import { useFocusOn } from './focus.ts';
import { ScreenHeading } from './Screen.tsx';

/** The id of a question's first choice, for moving focus to it. */
export const questionId = (key: string): string => `about-${key.replaceAll('/', '-')}`;

function Choice<Value extends string | boolean>({ name, question, hint, choices, answer, missing, note, stacked = false, onAnswer }: {
  readonly name: string;
  readonly question: string;
  readonly hint?: string | undefined;
  readonly choices: readonly (readonly [Value, string])[];
  readonly answer: Value | null;
  readonly missing: boolean;
  readonly note?: string | undefined;
  readonly stacked?: boolean;
  readonly onAnswer: (value: Value) => void;
}) {
  const id = questionId(name);
  const described = [hint === undefined ? null : `${id}-hint`, missing ? `${id}-error` : null].filter((each) => each !== null).join(' ');
  return (
    <fieldset className={stacked ? 'radios stacked' : 'radios'} aria-describedby={described === '' ? undefined : described}>
      <legend>{question}</legend>
      {hint === undefined ? null : (
        <p className="field-note" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {choices.map(([value, label], index) => (
        <label key={label}>
          <input
            id={index === 0 ? id : `${id}-${index}`}
            type="radio"
            name={id}
            checked={answer === value}
            aria-invalid={missing ? true : undefined}
            onChange={() => onAnswer(value)}
          />
          {label}
        </label>
      ))}
      {missing ? (
        <p className="field-error" id={`${id}-error`}>
          {ANSWER_THIS}
        </p>
      ) : null}
      {note === undefined ? null : <p className="notice">{note}</p>}
    </fieldset>
  );
}

const YES_NO = [[true, YES], [false, NO]] as const;

export function About() {
  const { about, confirmed } = useAppState();
  const dispatch = useAppDispatch();
  const [attempted, setAttempted] = useState(false);
  const focusOn = useFocusOn();
  const missing = attempted ? unansweredAbout(about, confirmed) : [];
  const notBuilt = notBuiltYet(about);
  const labels = formLabels(confirmed);

  const answer = (change: Partial<AboutAnswers>): void => dispatch({ type: 'answerAbout', about: { ...about, ...change } });
  const answerFiler = (person: Person, question: FilerQuestion, value: boolean): void => answer({ [person]: { ...about[person], [question]: value } });
  const noteOn = (item: NotBuiltYet): string | undefined => (notBuilt.includes(item) ? NOT_BUILT[item] : undefined);

  function next(): void {
    if (refusedStatus(about).length > 0) {
      window.location.hash = hashOf('notCovered');
      return;
    }
    const [first] = unansweredAbout(about, confirmed);
    if (first === undefined) {
      window.location.hash = hashOf('estimate');
      return;
    }
    setAttempted(true);
    focusOn(questionId(first));
  }

  return (
    <>
      <ScreenHeading>About you</ScreenHeading>
      <p>{INTRO}</p>
      <Choice
        name="filingStatus"
        question={STATUS_QUESTION}
        choices={STATUSES.map((status) => [status, STATUS[status]] as const)}
        answer={about.filingStatus}
        missing={missing.includes('filingStatus')}
        note={noteOn('headOfHousehold')}
        stacked
        onAnswer={(filingStatus) => answer({ filingStatus })}
      />
      {people(about).map((person) => (
        <section key={person} aria-labelledby={`about-${person}`}>
          <h2 id={`about-${person}`}>{PERSON[person]}</h2>
          {FILER_QUESTIONS.map((question) => (
            <Choice
              key={question}
              name={`${person}/${question}`}
              question={FILER_QUESTION[person][question]}
              hint={FILER_HINT[question]}
              choices={YES_NO}
              answer={about[person][question]}
              missing={missing.includes(`${person}/${question}`)}
              onAnswer={(value) => answerFiler(person, question, value)}
            />
          ))}
        </section>
      ))}
      <section aria-labelledby="about-children">
        <h2 id="about-children">{DEPENDENTS_TITLE}</h2>
        <Choice
          name="dependents"
          question={DEPENDENTS_QUESTION}
          choices={YES_NO}
          answer={about.dependents}
          missing={missing.includes('dependents')}
          note={noteOn('dependents')}
          onAnswer={(dependents) => answer({ dependents })}
        />
      </section>
      {isJoint(about) && confirmed.length > 0 ? (
        <section aria-labelledby="about-forms">
          <h2 id="about-forms">{OWNERS_TITLE}</h2>
          {confirmed.map((form, index) => (
            <Choice
              key={form.id}
              name={`owner/${form.id}`}
              question={ownerQuestion(labels[index] ?? '')}
              choices={ownersFor(form).map((owner) => [owner, OWNER[owner]] as const)}
              answer={ownerOf(about, form)}
              missing={missing.includes(`owner/${form.id}`)}
              onAnswer={(owner) => answer({ owners: { ...about.owners, [form.id]: owner } })}
            />
          ))}
        </section>
      ) : null}
      <p>
        <button type="button" onClick={next}>
          {CONTINUE}
        </button>
      </p>
    </>
  );
}
