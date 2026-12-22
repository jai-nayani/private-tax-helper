// Screen 10 (BLUEPRINT 12), T-APP-02 (D-134): each item the app does not handle, by name, with one
// reason and what can be done instead. The estimate screen shows the same list when the scope guard refuses.
import { CHANGE_ANSWERS, INSTEAD, NO_NUMBER, NOT_COVERED_HEADING, NOT_COVERED_INTRO, NOTHING_REFUSED, TO_QUESTIONS } from '../copy/questions.ts';
import { refusedAnswers, refusedByAnswers, refusedStatus, type RefusedItem } from '../refusals.ts';
import { hashOf } from '../routes.ts';
import { useAppState } from '../state.tsx';
import { ScreenHeading } from './Screen.tsx';

/** `on` names the forms an item was found on, when it was found on one. */
export function RefusedList({ items }: { readonly items: readonly (RefusedItem & { readonly on?: string })[] }) {
  return (
    <>
      <p>{NOT_COVERED_INTRO}</p>
      <ul className="remarks">
        {items.map(({ what, why, on }) => (
          <li key={what}>
            <strong>{what}</strong> {on === undefined ? '' : `${on} `}
            {why}
          </li>
        ))}
      </ul>
      <p>{NO_NUMBER}</p>
      <p>{INSTEAD}</p>
    </>
  );
}

export function NotCovered() {
  const { questions, about, dependents } = useAppState();
  const items = refusedByAnswers(questions, about, dependents);
  const covered = items.length === 0;
  // The change to make is on the first screen with an answer that is not covered.
  const back = covered || refusedAnswers(questions).length > 0 ? 'questions' : refusedStatus(about).length > 0 ? 'aboutYou' : 'dependents';
  return (
    <>
      <ScreenHeading>{covered ? 'Not covered' : NOT_COVERED_HEADING}</ScreenHeading>
      {covered ? <p>{NOTHING_REFUSED}</p> : <RefusedList items={items} />}
      <p>
        <a href={hashOf(back)}>{covered ? TO_QUESTIONS : CHANGE_ANSWERS}</a>
      </p>
    </>
  );
}
