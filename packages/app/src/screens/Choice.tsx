// One question with a fixed set of answers, as radio buttons, for "About you" and the dependents
// checklist. No answer is ever chosen for the user.
import { ANSWER_THIS } from '../copy/about.ts';

export function Choice<Value extends string | boolean>({ id, question, hint, choices, answer, missing, note, stacked = false, onAnswer }: {
  /** The id of the first choice, for moving focus to the question. */
  readonly id: string;
  readonly question: string;
  readonly hint?: string | undefined;
  readonly choices: readonly (readonly [Value, string])[];
  readonly answer: Value | null;
  readonly missing: boolean;
  readonly note?: string | undefined;
  readonly stacked?: boolean;
  readonly onAnswer: (value: Value) => void;
}) {
  const described = [hint === undefined ? null : `${id}-hint`, missing ? `${id}-error` : null].filter((each) => each !== null).join(' ');
  return (
    <fieldset className={stacked ? 'radios stacked question' : 'radios question'} aria-describedby={described === '' ? undefined : described}>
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
