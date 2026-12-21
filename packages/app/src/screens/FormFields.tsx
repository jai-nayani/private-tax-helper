// T-INT-06 (D-132): one form's boxes to check or type. Each read amount is beside the picture of
// its place on the page, unconfirmed until ticked; typing over it makes it the user's. This knows
// nothing of the app's bridge: typed entry without a document (T-INT-02) uses it with no picture.
import { useState } from 'react';
import {
  addPair, BOX13, editAmount, editPair, MAX_PAIRS, MAX_NAME, removePair, setBox13, setText, tickAmount, tickPair,
  type Box13Key, type Draft, type DraftAmount, type DraftPair, type Problem,
} from '../check.ts';
import {
  ADD_CODE, BOX12_TITLE, BOX13_LABEL, BOX14B_HINT, BOX14B_LABEL, CHECKED, MATCHES, NAME_HINT, NAME_LABEL, NOTHING_READ, NOT_ASKED, NOT_CHECKED,
  PAIRS_NOT_SHOWN, PICTURE_FAILED, PROBLEM, REMOVE, YOU_TYPED, pairAmountLabel, pairCodeLabel, pairName, pictureOf, removeRowLabel,
} from '../copy/check.ts';
import { cropUrl } from '../crops.ts';
import { boxName, FORM_FIELDS, type FormField } from '../forms.ts';
import type { ReadForm, Region } from '../reading.ts';

/** The document and page the pictures come from. */
export interface PagePlace {
  readonly documentId: string;
  readonly page: number;
}

interface Common {
  readonly draft: Draft;
  readonly problems: ReadonlyMap<string, Problem>;
  readonly place: PagePlace | null;
  readonly onChange: (draft: Draft) => void;
}

/** The id of a box's control, for its label and for moving focus to it. */
export function controlId(key: string): string {
  return `check-${key.replace('/', '-')}`;
}

function Picture({ address, alt }: { readonly address: string; readonly alt: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? <p className="notice">{PICTURE_FAILED}</p> : <img className="crop" src={address} alt={alt} onError={() => setFailed(true)} />;
}

/** The picture of a place, keyed by its address so that another place starts afresh. */
function pictureAt(place: PagePlace | null, crop: Region | null, mark: Region | null, alt: string) {
  if (place === null || crop === null) return null;
  const address = cropUrl(place.documentId, place.page, crop, mark);
  return <Picture key={address} address={address} alt={alt} />;
}

function ProblemText({ id, problem }: { readonly id: string; readonly problem: Problem | undefined }) {
  return problem === undefined ? null : (
    <p className="field-error" id={`${id}-error`}>
      {PROBLEM[problem]}
    </p>
  );
}

/** "This matches my form". Its description is the box it speaks of. */
function Tick({ id, describedBy, ticked, problem, onTick }: {
  readonly id: string;
  readonly describedBy: string;
  readonly ticked: boolean;
  readonly problem: Problem | undefined;
  readonly onTick: (ticked: boolean) => void;
}) {
  const missing = problem === 'notTicked';
  return (
    <label className="tick">
      <input
        id={`${id}-tick`}
        type="checkbox"
        checked={ticked}
        aria-describedby={missing ? `${describedBy} ${id}-error` : describedBy}
        aria-invalid={missing ? true : undefined}
        onChange={(event) => onTick(event.currentTarget.checked)}
      />
      {MATCHES}
    </label>
  );
}

/** What the screen says under a box, when a page was read for it. */
function noteFor(field: FormField, amount: DraftAmount, wasRead: boolean): string | null {
  if (!wasRead) return null;
  if (amount.read !== null) return amount.typed ? YOU_TYPED : null;
  if (amount.text !== '') return YOU_TYPED;
  return field.readKey === null ? NOT_ASKED : NOTHING_READ;
}

function AmountField({ field, draft, problems, place, onChange }: Common & { readonly field: FormField }) {
  const amount = draft.amounts[field.field];
  if (amount === undefined) throw new Error(`no field ${field.field} in this draft`);
  const id = controlId(field.field);
  const problem = problems.get(field.field);
  const note = noteFor(field, amount, draft.origin !== null);
  const wrong = problem !== undefined && problem !== 'notTicked';
  const described = [note === null ? null : `${id}-note`, wrong ? `${id}-error` : null].filter((each) => each !== null).join(' ');
  return (
    <div className="field">
      <label id={`${id}-label`} htmlFor={id}>
        {field.label}
      </label>
      {amount.read === null
        ? pictureAt(place, amount.emptyCrop, null, pictureOf(boxName(field)))
        : pictureAt(place, amount.read.crop, amount.read.region, pictureOf(boxName(field)))}
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={amount.text}
        aria-invalid={wrong ? true : undefined}
        aria-describedby={described === '' ? undefined : described}
        onChange={(event) => onChange(editAmount(draft, field.field, event.currentTarget.value))}
      />
      {amount.read !== null && !amount.typed ? (
        <Tick id={id} describedBy={`${id}-label`} ticked={amount.ticked} problem={problem} onTick={(ticked) => onChange(tickAmount(draft, field.field, ticked))} />
      ) : null}
      {note === null ? null : (
        <p className="field-note" id={`${id}-note`}>
          {note}
        </p>
      )}
      <ProblemText id={id} problem={problem} />
    </div>
  );
}

function PairRow({ pair, index, draft, problems, place, onChange }: Common & { readonly pair: DraftPair; readonly index: number }) {
  const row = index + 1;
  const id = controlId(`box12/${index}`);
  const problem = problems.get(`box12/${index}`);
  const wrong = problem !== undefined && problem !== 'notTicked';
  const note = draft.origin !== null && pair.typed && pair.read !== null ? YOU_TYPED : null;
  return (
    <div className="pair">
      {pair.read === null ? null : pictureAt(place, pair.read.crop, pair.read.region, pictureOf(pairName(row)))}
      <div className="pair-inputs">
        <span>
          <label htmlFor={id}>{pairCodeLabel(row)}</label>
          <input
            id={id}
            type="text"
            className="code"
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={2}
            value={pair.code}
            aria-invalid={wrong ? true : undefined}
            aria-describedby={wrong ? `${id}-error` : undefined}
            onChange={(event) => onChange(editPair(draft, index, { code: event.currentTarget.value }))}
          />
        </span>
        <span>
          <label id={`${id}-label`} htmlFor={`${id}-amount`}>
            {pairAmountLabel(row)}
          </label>
          <input
            id={`${id}-amount`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={pair.text}
            aria-invalid={wrong ? true : undefined}
            aria-describedby={wrong ? `${id}-error` : undefined}
            onChange={(event) => onChange(editPair(draft, index, { text: event.currentTarget.value }))}
          />
        </span>
      </div>
      {pair.read !== null && !pair.typed ? (
        <Tick id={id} describedBy={`${id}-label`} ticked={pair.ticked} problem={problem} onTick={(ticked) => onChange(tickPair(draft, index, ticked))} />
      ) : null}
      {note === null ? null : <p className="field-note">{note}</p>}
      <ProblemText id={id} problem={problem} />
      <button type="button" className="secondary" aria-label={removeRowLabel(row)} onClick={() => onChange(removePair(draft, index))}>
        {REMOVE}
      </button>
    </div>
  );
}

function Box13Question({ name, draft, problems, onChange }: Common & { readonly name: Box13Key }) {
  const id = controlId(`box13/${name}`);
  const problem = problems.get(`box13/${name}`);
  const answer = draft.box13[name];
  const choice = (value: boolean, label: string, controlName: string) => (
    <label>
      <input
        id={controlName}
        type="radio"
        name={id}
        checked={answer === value}
        aria-invalid={problem === undefined ? undefined : true}
        onChange={() => onChange(setBox13(draft, name, value))}
      />
      {label}
    </label>
  );
  return (
    <fieldset className="radios" aria-describedby={problem === undefined ? undefined : `${id}-error`}>
      <legend>{BOX13_LABEL[name]}</legend>
      {choice(true, CHECKED, id)}
      {choice(false, NOT_CHECKED, `${id}-no`)}
      <ProblemText id={id} problem={problem} />
    </fieldset>
  );
}

function TextField({ id, label, hint, value, maxLength, problem, onText }: {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly value: string;
  readonly maxLength?: number;
  readonly problem: Problem | undefined;
  readonly onText: (text: string) => void;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        autoComplete="off"
        maxLength={maxLength}
        value={value}
        aria-invalid={problem === undefined ? undefined : true}
        aria-describedby={problem === undefined ? `${id}-hint` : `${id}-hint ${id}-error`}
        onChange={(event) => onText(event.currentTarget.value)}
      />
      <p className="field-note" id={`${id}-hint`}>
        {hint}
      </p>
      <ProblemText id={id} problem={problem} />
    </div>
  );
}

export function FormFields({ form, ...common }: Common & { readonly form: ReadForm }) {
  const { draft, problems, onChange } = common;
  return (
    <>
      {FORM_FIELDS[form].map((field) => (
        <AmountField key={field.field} field={field} {...common} />
      ))}
      {form !== 'W-2' ? null : (
        <>
          <fieldset className="pairs">
            <legend>{BOX12_TITLE}</legend>
            {draft.pairsNotShown > 0 ? <p className="notice">{PAIRS_NOT_SHOWN}</p> : null}
            {draft.box12.map((pair, index) => (
              <PairRow key={index} pair={pair} index={index} {...common} />
            ))}
            {draft.box12.length >= MAX_PAIRS ? null : (
              <button type="button" className="secondary" onClick={() => onChange(addPair(draft))}>
                {ADD_CODE}
              </button>
            )}
          </fieldset>
          {BOX13.map((name) => (
            <Box13Question key={name} name={name} {...common} />
          ))}
          <TextField
            id={controlId('box14b')}
            label={BOX14B_LABEL}
            hint={BOX14B_HINT}
            value={draft.box14b}
            problem={problems.get('box14b')}
            onText={(text) => onChange(setText(draft, 'box14b', text))}
          />
        </>
      )}
      <TextField
        id={controlId('name')}
        label={NAME_LABEL[form]}
        hint={NAME_HINT}
        value={draft.name}
        maxLength={MAX_NAME}
        problem={problems.get('name')}
        onText={(text) => onChange(setText(draft, 'name', text))}
      />
    </>
  );
}
