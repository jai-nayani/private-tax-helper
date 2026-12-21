// T-APP-02 (D-134): the screening questions, before any document. An item the app does not handle
// leads to "not covered" at once, whatever else is still unanswered.
import { useState } from 'react';
import { ANSWER_THIS, CONTINUE, GROUP_TITLE, INTRO, NONE, QUESTION } from '../copy/questions.ts';
import { GROUPS, tickItem, tickNone, unanswered, type GroupId } from '../questions.ts';
import { refusedAnswers } from '../refusals.ts';
import { hashOf } from '../routes.ts';
import { useAppDispatch, useAppState } from '../state.tsx';
import { useFocusOn } from './focus.ts';
import { ScreenHeading } from './Screen.tsx';

export const itemId = (key: string): string => `question-${key}`;
export const noneId = (group: GroupId): string => `question-none-${group}`;

export function Questions() {
  const { questions } = useAppState();
  const dispatch = useAppDispatch();
  const [attempted, setAttempted] = useState(false);
  const focusOn = useFocusOn();
  const missing = attempted ? unanswered(questions) : [];

  function next(): void {
    if (refusedAnswers(questions).length > 0) {
      window.location.hash = hashOf('notCovered');
      return;
    }
    const [first] = unanswered(questions);
    if (first === undefined) {
      window.location.hash = hashOf('documents');
      return;
    }
    setAttempted(true);
    focusOn(noneId(first));
  }

  return (
    <>
      <ScreenHeading>A few questions first</ScreenHeading>
      {INTRO.map((sentence) => (
        <p key={sentence}>{sentence}</p>
      ))}
      {GROUPS.map(({ id, keys }) => {
        const error = missing.includes(id) ? `${noneId(id)}-error` : undefined;
        return (
          <fieldset key={id} aria-describedby={error}>
            <legend>{GROUP_TITLE[id]}</legend>
            {keys.map((key) => (
              <label className="tick" key={key}>
                <input
                  id={itemId(key)}
                  type="checkbox"
                  checked={questions.ticked.includes(key)}
                  onChange={(event) => dispatch({ type: 'answerQuestions', questions: tickItem(questions, key, event.currentTarget.checked) })}
                />
                {QUESTION[key]}
              </label>
            ))}
            <label className="tick none">
              <input
                id={noneId(id)}
                type="checkbox"
                checked={questions.none.includes(id)}
                aria-label={`${NONE}: ${GROUP_TITLE[id]}`}
                aria-invalid={error === undefined ? undefined : true}
                onChange={(event) => dispatch({ type: 'answerQuestions', questions: tickNone(questions, id, event.currentTarget.checked) })}
              />
              {NONE}
            </label>
            {error === undefined ? null : (
              <p className="field-error" id={error}>
                {ANSWER_THIS}
              </p>
            )}
          </fieldset>
        );
      })}
      <p>
        <button type="button" onClick={next}>
          {CONTINUE}
        </button>
      </p>
    </>
  );
}
