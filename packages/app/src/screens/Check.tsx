// T-INT-06 (D-132): check the boxes of one page. The user says which form the page is, the app's
// model reads it (or the user types it), and every amount is confirmed against the picture of its
// place before it becomes part of the return (AGENTS.md Never 14). The model's text is never shown.
import { useEffect, useRef, useState } from 'react';
import { BOX13, checkDraft, confirmed, startDraft, tickBlanks, type Draft, type Problem } from '../check.ts';
import {
  BLANKS, CHANGE_BUTTON, CHECK_INTRO, CHOOSE_FORM, chosen, CONFIRM_BUTTON, COULD_NOT_READ, CUT_SHORT, FORM_NAME, formConfirmed, NOTHING_CHOSEN,
  pageName, PROBLEM, READ_BUTTON, READING, TO_DOCUMENTS, TYPE_BUTTON, WHICH_FORM, WHICH_PAGE, YEAR_HINT,
} from '../copy/check.ts';
import { FORM_FIELDS, FORMS } from '../forms.ts';
import { findBridge, type DocumentSummary } from '../native.ts';
import { readForm, type ReadForm } from '../reading.ts';
import { hashOf } from '../routes.ts';
import { useAppDispatch, useAppState, type Checking } from '../state.tsx';
import { controlId, FormFields } from './FormFields.tsx';
import { ScreenHeading } from './Screen.tsx';

const NO_PROBLEMS: ReadonlyMap<string, Problem> = new Map();

/** The first box with a problem, in the order the screen shows them. */
export function firstProblem(form: ReadForm, draft: Draft, problems: ReadonlyMap<string, Problem>): string | undefined {
  const order = [
    ...FORM_FIELDS[form].map((field) => field.field),
    ...draft.box12.map((_pair, index) => `box12/${index}`),
    ...BOX13.map((key) => `box13/${key}`),
    'box14b',
    'name',
    'blanks',
  ];
  return order.find((key) => problems.has(key));
}

function Panel({ checking, source }: { readonly checking: Checking; readonly source: DocumentSummary }) {
  const dispatch = useAppDispatch();
  const { documentId, page, form, draft } = checking;
  const [busy, setBusy] = useState(false);
  const [needForm, setNeedForm] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [focusOn, setFocusOn] = useState<{ readonly id: string } | null>(null);
  /** Counts the reads asked for. An answer is used only if nothing was asked or left since. */
  const asked = useRef(0);
  const pages = source.pages.filter((each) => each.words > 0).map((each) => each.page);

  useEffect(() => () => {
    asked.current += 1;
  }, []);

  // iOS does not scroll to a checkbox or radio button that code focuses, so the screen is moved too.
  useEffect(() => {
    if (focusOn === null) return;
    const target = document.getElementById(focusOn.id);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'center' });
  }, [focusOn]);

  function startAgain(): void {
    asked.current += 1;
    setBusy(false);
    setNeedForm(false);
    setAttempted(false);
  }

  async function read(): Promise<void> {
    if (form === null) {
      setNeedForm(true);
      return;
    }
    asked.current += 1;
    const mine = asked.current;
    setBusy(true);
    try {
      const bridge = findBridge();
      if (bridge === null) throw new Error('the app is not there');
      const reading = await readForm(bridge, documentId, page, form);
      if (asked.current !== mine) return;
      // An answer that is not JSON gives nothing at all.
      const failed = reading.kept.length === 0 && reading.left.every((box) => box.reason === 'NOT_JSON');
      dispatch({ type: 'setDraft', draft: startDraft(form, failed ? null : reading), failed, cutShort: !failed && reading.cutShort });
    } catch {
      // Whatever went wrong, the user is told, and types the boxes instead. Nothing is logged: an
      // error may quote the page.
      if (asked.current !== mine) return;
      dispatch({ type: 'setDraft', draft: startDraft(form, null), failed: true, cutShort: false });
    }
    setBusy(false);
  }

  function type(): void {
    if (form === null) {
      setNeedForm(true);
      return;
    }
    dispatch({ type: 'setDraft', draft: startDraft(form, null), failed: false, cutShort: false });
  }

  function confirm(): void {
    if (form === null || draft === null) return;
    const result = checkDraft(form, draft);
    if (!result.ok) {
      setAttempted(true);
      const key = firstProblem(form, draft, result.problems);
      if (key !== undefined) setFocusOn({ id: result.problems.get(key) === 'notTicked' ? `${controlId(key)}-tick` : controlId(key) });
      return;
    }
    dispatch({ type: 'confirm', form: confirmed(documentId, page, form, result.checked), notice: formConfirmed(form) });
    window.location.hash = hashOf('documents');
  }

  if (form === null || draft === null) {
    const missing = needForm && form === null;
    return (
      <>
        <p className="document-name">{source.name}</p>
        {pages.length < 2 ? null : (
          <fieldset className="radios">
            <legend>{WHICH_PAGE}</legend>
            {pages.map((each) => (
              <label key={each}>
                <input
                  type="radio"
                  name="page"
                  checked={page === each}
                  onChange={() => {
                    startAgain();
                    dispatch({ type: 'checkPage', page: each });
                  }}
                />
                {pageName(each)}
              </label>
            ))}
          </fieldset>
        )}
        <fieldset className="radios" aria-describedby={missing ? 'year-hint form-error' : 'year-hint'}>
          <legend>{WHICH_FORM}</legend>
          {FORMS.map((each) => (
            <label key={each}>
              <input
                type="radio"
                name="form"
                checked={form === each}
                onChange={() => {
                  startAgain();
                  dispatch({ type: 'checkForm', form: each });
                }}
              />
              {FORM_NAME[each]}
            </label>
          ))}
        </fieldset>
        <p className="field-note" id="year-hint">
          {YEAR_HINT}
        </p>
        {missing ? (
          <p className="field-error" id="form-error" role="alert">
            {CHOOSE_FORM}
          </p>
        ) : null}
        <p className="actions">
          <button type="button" disabled={busy} onClick={() => void read()}>
            {READ_BUTTON}
          </button>{' '}
          <button type="button" className="secondary" disabled={busy} onClick={type}>
            {TYPE_BUTTON}
          </button>
        </p>
        <p role="status">{busy ? READING : ''}</p>
      </>
    );
  }

  const problems = attempted ? problemsOf(form, draft) : NO_PROBLEMS;
  const blanks = problems.get('blanks');
  return (
    <>
      <p className="document-name">{source.name}</p>
      <p>
        {chosen(page, form)}{' '}
        <button
          type="button"
          className="secondary"
          onClick={() => {
            startAgain();
            dispatch({ type: 'checkForm', form });
          }}
        >
          {CHANGE_BUTTON}
        </button>
      </p>
      {checking.failed ? <p className="notice" role="alert">{COULD_NOT_READ}</p> : null}
      {checking.cutShort ? <p className="notice" role="alert">{CUT_SHORT}</p> : null}
      {draft.origin === null ? null : <p>{CHECK_INTRO}</p>}
      <FormFields form={form} draft={draft} problems={problems} place={{ documentId, page }} onChange={(next) => dispatch({ type: 'changeDraft', draft: next })} />
      <div className="field">
        <label className="tick">
          <input
            id={controlId('blanks')}
            type="checkbox"
            checked={draft.blanksTicked}
            aria-invalid={blanks === undefined ? undefined : true}
            aria-describedby={blanks === undefined ? undefined : `${controlId('blanks')}-error`}
            onChange={(event) => dispatch({ type: 'changeDraft', draft: tickBlanks(draft, event.currentTarget.checked) })}
          />
          {BLANKS}
        </label>
        {blanks === undefined ? null : (
          <p className="field-error" id={`${controlId('blanks')}-error`}>
            {PROBLEM[blanks]}
          </p>
        )}
      </div>
      <p>
        <button type="button" onClick={confirm}>
          {CONFIRM_BUTTON}
        </button>
      </p>
    </>
  );
}

function problemsOf(form: ReadForm, draft: Draft): ReadonlyMap<string, Problem> {
  const result = checkDraft(form, draft);
  return result.ok ? NO_PROBLEMS : result.problems;
}

export function Check() {
  const { checking, nativeDocuments } = useAppState();
  const source = nativeDocuments.find((each) => each.id === checking?.documentId);
  return (
    <>
      <ScreenHeading>Check the boxes</ScreenHeading>
      {checking === null || source === undefined ? (
        <>
          <p>{NOTHING_CHOSEN}</p>
          <p>
            <a href={hashOf('documents')}>{TO_DOCUMENTS}</a>
          </p>
        </>
      ) : (
        <Panel key={checking.documentId} checking={checking} source={source} />
      )}
    </>
  );
}
