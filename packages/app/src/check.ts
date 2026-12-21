// T-INT-06 (D-132): what the confirm screen holds and what it takes to confirm it. Nothing the
// model read becomes part of a document until the user has ticked it or typed over it (AGENTS.md
// Never 14), and every value says where it came from. Pure: no screen, no bridge. Money is a string
// of digits until the last step, where it becomes the contract's integer (AGENTS.md Never 9).
import { schema, validateAgainst, type Box12Entry, type ProvenanceField, type W2 } from './contracts.ts';
import { CONTRACT, FORM_FIELDS } from './forms.ts';
import { amountText, typedCents } from './money.ts';
import type { FormReading, ReadForm, Region } from './reading.ts';

/** A value the model read and the guard kept: where it is, and the picture of it. */
export interface ReadValue {
  readonly cents: string;
  readonly region: Region;
  readonly crop: Region;
}

export interface DraftAmount {
  readonly text: string;
  readonly read: ReadValue | null;
  /** The part of the page that shows a box nothing was read in. */
  readonly emptyCrop: Region | null;
  /** The user changed what was read. */
  readonly typed: boolean;
  readonly ticked: boolean;
}

export interface DraftPair {
  readonly code: string;
  readonly text: string;
  readonly read: ReadValue | null;
  readonly typed: boolean;
  readonly ticked: boolean;
}

export const BOX13 = ['statutoryEmployee', 'retirementPlan', 'thirdPartySickPay'] as const;
export type Box13Key = (typeof BOX13)[number];

export interface Draft {
  /** The page the model read, for the values it gave; null when the user types everything. */
  readonly origin: { readonly source: 'pdf-text' | 'vision'; readonly page: number } | null;
  /** By TaxInput field, one for each amount box of the form. */
  readonly amounts: Readonly<Record<string, DraftAmount>>;
  readonly box12: readonly DraftPair[];
  /** Box 12 codes on the page that have no row here. */
  readonly pairsNotShown: number;
  /** Null until the user answers. */
  readonly box13: Readonly<Record<Box13Key, boolean | null>>;
  readonly box14b: string;
  /** The employer's or payer's name. */
  readonly name: string;
  readonly blanksTicked: boolean;
}

export const MAX_PAIRS = 4;
export const MAX_NAME = 200;

export function startDraft(form: ReadForm, reading: FormReading | null): Draft {
  const amounts: Record<string, DraftAmount> = {};
  for (const { field } of FORM_FIELDS[form]) {
    const kept = reading?.kept.find((box) => box.field === field);
    amounts[field] = kept === undefined
      ? { text: '', read: null, emptyCrop: reading?.left.find((box) => box.field === field)?.crop ?? null, typed: false, ticked: false }
      : { text: amountText(kept.cents), read: { cents: kept.cents, region: kept.view.region, crop: kept.view.crop }, emptyCrop: null, typed: false, ticked: false };
  }
  // The model sometimes gives a pair twice; one row is enough.
  const pairs = new Map(reading?.pairs.map((pair) => [`${pair.code} ${pair.cents}`, pair]));
  const box12: DraftPair[] = [...pairs.values()].slice(0, MAX_PAIRS).map((pair) => ({
    code: pair.code, text: amountText(pair.cents), read: { cents: pair.cents, region: pair.view.region, crop: pair.view.crop }, typed: false, ticked: false,
  }));
  return {
    origin: reading === null ? null : { source: reading.source, page: reading.page },
    amounts,
    box12,
    pairsNotShown: (reading?.pairsLeft ?? 0) + Math.max(0, pairs.size - MAX_PAIRS),
    box13: { statutoryEmployee: null, retirementPlan: null, thirdPartySickPay: null },
    box14b: '',
    name: '',
    blanksTicked: false,
  };
}

// Every edit takes back "the boxes I left empty are blank": there may be a new empty one.

export function editAmount(draft: Draft, field: string, text: string): Draft {
  const amount = draft.amounts[field];
  if (amount === undefined) throw new Error(`no field ${field} in this draft`);
  return { ...draft, blanksTicked: false, amounts: { ...draft.amounts, [field]: { ...amount, text, typed: true, ticked: false } } };
}

export function tickAmount(draft: Draft, field: string, ticked: boolean): Draft {
  const amount = draft.amounts[field];
  if (amount === undefined) throw new Error(`no field ${field} in this draft`);
  return { ...draft, amounts: { ...draft.amounts, [field]: { ...amount, ticked } } };
}

export function editPair(draft: Draft, index: number, change: { readonly code?: string; readonly text?: string }): Draft {
  return { ...draft, blanksTicked: false, box12: draft.box12.map((pair, at) => (at === index ? { ...pair, ...change, typed: true, ticked: false } : pair)) };
}

export function tickPair(draft: Draft, index: number, ticked: boolean): Draft {
  return { ...draft, box12: draft.box12.map((pair, at) => (at === index ? { ...pair, ticked } : pair)) };
}

export function addPair(draft: Draft): Draft {
  if (draft.box12.length >= MAX_PAIRS) return draft;
  return { ...draft, blanksTicked: false, box12: [...draft.box12, { code: '', text: '', read: null, typed: true, ticked: false }] };
}

export function removePair(draft: Draft, index: number): Draft {
  return { ...draft, blanksTicked: false, box12: draft.box12.filter((_pair, at) => at !== index) };
}

export function setBox13(draft: Draft, key: Box13Key, checked: boolean): Draft {
  return { ...draft, blanksTicked: false, box13: { ...draft.box13, [key]: checked } };
}

export function setText(draft: Draft, field: 'box14b' | 'name', text: string): Draft {
  return { ...draft, blanksTicked: false, [field]: text };
}

export function tickBlanks(draft: Draft, ticked: boolean): Draft {
  return { ...draft, blanksTicked: ticked };
}

/** Why a box stops the form from being confirmed; the screen has a sentence for each. */
export type Problem =
  | 'notTicked' | 'badAmount' | 'required' | 'halfRow' | 'badCode' | 'unanswered' | 'badCodes14b' | 'longName' | 'moreThanOrdinary' | 'blanks';

export interface Checked {
  readonly values: Readonly<Record<string, unknown>>;
  readonly provenance: { readonly source: 'typed' | 'pdf-text' | 'vision'; readonly fields: Readonly<Record<string, ProvenanceField>> };
}

export type CheckResult =
  | { readonly ok: true; readonly checked: Checked }
  /** By the field's key, in the order of the screen: a TaxInput field, box12/0, box13/retirementPlan, box14b, name or blanks. */
  | { readonly ok: false; readonly problems: ReadonlyMap<string, Problem> };

const CODE = /^[A-Z]{1,2}$/;
const CODES_14B = /^[0-9]{3}(?:[\s,]+[0-9]{3})?$/;

export function nameField(form: ReadForm): 'employerName' | 'payerName' {
  return form === 'W-2' ? 'employerName' : 'payerName';
}

export function checkDraft(form: ReadForm, draft: Draft): CheckResult {
  const problems = new Map<string, Problem>();
  const values: Record<string, unknown> = {};
  const fields: Record<string, ProvenanceField> = {};
  const typed: ProvenanceField = { source: 'typed', confirmedByUser: true };
  let anyRead = false;
  let anyEmpty = false;

  /** Where a value came from: the page, when it is what was read and ticked; else the user's typing. */
  function from(value: { readonly read: ReadValue | null; readonly typed: boolean }): ProvenanceField {
    if (value.read === null || value.typed || draft.origin === null) return typed;
    anyRead = true;
    return { source: draft.origin.source, page: draft.origin.page, bbox: [...value.read.region], confirmedByUser: true };
  }

  for (const { field, required } of FORM_FIELDS[form]) {
    const amount = draft.amounts[field];
    if (amount === undefined) throw new Error(`no field ${field} in this draft`);
    if (amount.text.trim() === '') {
      if (required) problems.set(field, 'required');
      else anyEmpty = true;
      continue;
    }
    const cents = typedCents(amount.text);
    if (cents === null) problems.set(field, 'badAmount');
    else if (amount.read !== null && !amount.typed && !amount.ticked) problems.set(field, 'notTicked');
    else {
      values[field] = Number(BigInt(cents));
      fields[field] = from(amount);
    }
  }

  if (form === '1099-DIV') {
    const [ordinary, qualified] = [values['box1aOrdinary'], values['box1bQualified']];
    if (typeof ordinary === 'number' && typeof qualified === 'number' && qualified > ordinary) problems.set('box1bQualified', 'moreThanOrdinary');
  }

  if (form === 'W-2') {
    const box12: Box12Entry[] = [];
    draft.box12.forEach((pair, index) => {
      const code = pair.code.trim().toUpperCase();
      const text = pair.text.trim();
      // A row added and left alone is not a row.
      if (code === '' && text === '') return;
      const key = `box12/${index}`;
      const cents = typedCents(text);
      if (code === '' || text === '') problems.set(key, 'halfRow');
      else if (!CODE.test(code)) problems.set(key, 'badCode');
      else if (cents === null) problems.set(key, 'badAmount');
      else if (pair.read !== null && !pair.typed && !pair.ticked) problems.set(key, 'notTicked');
      else {
        fields[`box12/${box12.length}`] = from(pair);
        box12.push({ code, amount: Number(BigInt(cents)) });
      }
    });
    values['box12'] = box12;
    if (box12.length === 0) anyEmpty = true;

    for (const key of BOX13) if (draft.box13[key] === null) problems.set(`box13/${key}`, 'unanswered');
    values['box13'] = { ...draft.box13 };
    fields['box13'] = typed;

    const codes = draft.box14b.trim();
    if (codes === '') anyEmpty = true;
    else if (!CODES_14B.test(codes)) problems.set('box14b', 'badCodes14b');
    else {
      values['box14b'] = codes.split(/[\s,]+/);
      fields['box14b'] = typed;
    }
  }

  const name = draft.name.trim();
  if (name.length > MAX_NAME) problems.set('name', 'longName');
  else if (name !== '') {
    values[nameField(form)] = name;
    fields[nameField(form)] = typed;
  }

  if (anyEmpty && !draft.blanksTicked) problems.set('blanks', 'blanks');
  if (problems.size > 0) return { ok: false, problems };
  return { ok: true, checked: { values, provenance: { source: anyRead && draft.origin !== null ? draft.origin.source : 'typed', fields } } };
}

/** A form the user confirmed. `values` is the contract's document without its owner, which is asked later. */
export interface ConfirmedForm {
  readonly id: string;
  readonly documentId: string;
  readonly page: number;
  readonly form: ReadForm;
  readonly values: Readonly<Record<string, unknown>> & { readonly id: string; readonly provenance: W2['provenance'] };
}

export function confirmed(documentId: string, page: number, form: ReadForm, checked: Checked): ConfirmedForm {
  const { definition, suffix } = CONTRACT[form];
  const id = `${documentId}-p${page}-${suffix}`;
  const values = { ...checked.values, id, provenance: checked.provenance };
  // The contract requires an owner, which this screen does not ask: it is checked with a stand-in.
  const errors = validateAgainst(schema, definition, { ...values, owner: 'primary' });
  if (errors.length > 0) throw new Error(`a confirmed ${definition} breaks the contract: ${errors.map((error) => `${error.path} ${error.message}`).join('; ')}`);
  return { id, documentId, page, form, values };
}
