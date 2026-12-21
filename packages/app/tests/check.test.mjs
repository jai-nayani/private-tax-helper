// T-INT-06: what it takes to confirm a form, and what the confirmed form says about its values.
// Made-up amounts only.
import { describe, expect, it } from 'vitest';
import {
  addPair, checkDraft, confirmed, editAmount, editPair, removePair, setBox13, setText, startDraft, tickAmount, tickBlanks, tickPair,
} from '../src/check.ts';
import { FORM_FIELDS } from '../src/forms.ts';

const view = (n) => ({ region: [n, 600, 50, 10], crop: [n - 5, 590, 80, 30] });
const box = (field, cents, n) => ({ key: field, field, amount: 'unused', cents, regions: [view(n).region], view: view(n) });
const pair = (code, cents, n = 1) => ({ code, amount: 'unused', cents, regions: [view(n).region], view: view(n) });
const readingOf = (form, kept, more = {}) => ({
  form, page: 2, source: 'pdf-text', unit: 'pt', kept,
  left: FORM_FIELDS[form].filter((field) => !kept.some((each) => each.field === field.field)).map((field) => ({ key: field.field, field: field.field, reason: null, crop: [1, 2, 3, 4] })),
  pairs: [], pairsLeft: 0, askBox13: form === 'W-2', promptVersion: 'p', cutShort: false, ...more,
});

const W2_KEPT = [box('box1Wages', '5000000', 10), box('box2FederalWithheld', '400000', 20)];
const tickAll = (draft) => {
  let next = draft;
  for (const [field, amount] of Object.entries(draft.amounts)) if (amount.read !== null && !amount.typed) next = tickAmount(next, field, true);
  draft.box12.forEach((row, index) => {
    if (row.read !== null && !row.typed) next = tickPair(next, index, true);
  });
  return next;
};

/** A W-2 with its required boxes read or typed, box 13 answered and the blanks ticked. */
function filled(reading = readingOf('W-2', W2_KEPT)) {
  let draft = tickAll(startDraft('W-2', reading));
  for (const field of FORM_FIELDS['W-2']) if (field.required && draft.amounts[field.field].text === '') draft = editAmount(draft, field.field, '100.00');
  for (const key of ['statutoryEmployee', 'retirementPlan', 'thirdPartySickPay']) draft = setBox13(draft, key, false);
  return tickBlanks(draft, true);
}

const problemsOf = (form, draft) => Object.fromEntries(checkDraft(form, draft).problems ?? []);

describe('startDraft', () => {
  it('fills the read amounts, unticked, and leaves the rest empty', () => {
    const draft = startDraft('W-2', readingOf('W-2', W2_KEPT));
    expect(draft.amounts.box1Wages).toMatchObject({ text: '50,000.00', typed: false, ticked: false, read: { cents: '5000000', region: view(10).region } });
    expect(draft.amounts.box7SsTips).toEqual({ text: '', read: null, emptyCrop: [1, 2, 3, 4], typed: false, ticked: false });
    expect(draft.origin).toEqual({ source: 'pdf-text', page: 2 });
    expect(draft.box13).toEqual({ statutoryEmployee: null, retirementPlan: null, thirdPartySickPay: null });
  });

  it('is empty, with no page behind it, when nothing was read', () => {
    const draft = startDraft('1099-INT', null);
    expect(Object.values(draft.amounts).every((amount) => amount.text === '' && amount.read === null && amount.emptyCrop === null)).toBe(true);
    expect(draft.origin).toBeNull();
  });

  it('gives an identical pair one row, and says how many codes have none', () => {
    const pairs = [pair('D', '100'), pair('D', '100'), pair('E', '200'), pair('G', '300'), pair('W', '400'), pair('AA', '500')];
    const draft = startDraft('W-2', readingOf('W-2', [], { pairs, pairsLeft: 1 }));
    expect(draft.box12.map((row) => row.code)).toEqual(['D', 'E', 'G', 'W']);
    expect(draft.pairsNotShown).toBe(2);
  });
});

describe('checkDraft', () => {
  it('does not take a read amount the user has not ticked, and names it', () => {
    const draft = tickAmount(filled(), 'box1Wages', false);
    expect(problemsOf('W-2', draft)).toEqual({ box1Wages: 'notTicked' });
  });

  it('records each value as read from the page or as typed', () => {
    const { ok, checked } = checkDraft('W-2', tickBlanks(editAmount(filled(), 'box7SsTips', '0'), true));
    expect(ok).toBe(true);
    expect(checked.provenance.source).toBe('pdf-text');
    expect(checked.provenance.fields.box1Wages).toEqual({ source: 'pdf-text', page: 2, bbox: view(10).region, confirmedByUser: true });
    expect(checked.provenance.fields.box3SsWages).toEqual({ source: 'typed', confirmedByUser: true });
    expect(checked.values.box1Wages).toBe(5000000);
    expect(checked.values.box7SsTips).toBe(0);
    expect('box8AllocatedTips' in checked.values).toBe(false);
    expect(checked.values.box12).toEqual([]);
    for (const name of Object.keys(checked.values)) if (name !== 'box12') expect(checked.provenance.fields[name]).toBeDefined();
  });

  it('records an edited amount as typed, without a place', () => {
    let draft = editAmount(filled(), 'box1Wages', '50,000.01');
    draft = tickBlanks(draft, true);
    const { checked } = checkDraft('W-2', draft);
    expect(checked.values.box1Wages).toBe(5000001);
    expect(checked.provenance.fields.box1Wages).toEqual({ source: 'typed', confirmedByUser: true });
    // Typing the read number back does not make it read again.
    expect(checkDraft('W-2', tickBlanks(editAmount(draft, 'box1Wages', '50,000.00'), true)).checked.provenance.fields.box1Wages.source).toBe('typed');
  });

  it('says typed when no read value is left', () => {
    let draft = startDraft('1099-INT', null);
    draft = tickBlanks(editAmount(draft, 'box1Interest', '12.00'), true);
    expect(checkDraft('1099-INT', draft).checked.provenance.source).toBe('typed');
  });

  it('requires the required boxes, and a sensible amount', () => {
    let draft = editAmount(filled(), 'box1Wages', '');
    draft = tickBlanks(editAmount(draft, 'box7SsTips', '1.5'), true);
    expect(problemsOf('W-2', draft)).toEqual({ box1Wages: 'required', box7SsTips: 'badAmount' });
  });

  it('asks that every empty box is ticked as blank, and asks again after an edit', () => {
    const draft = filled();
    expect(checkDraft('W-2', draft).ok).toBe(true);
    expect(problemsOf('W-2', tickBlanks(draft, false))).toEqual({ blanks: 'blanks' });
    expect(problemsOf('W-2', editAmount(draft, 'box7SsTips', '1.00'))).toEqual({ blanks: 'blanks' });
  });

  it('wants box 13 answered, and box 14b as one or two codes', () => {
    let draft = setText(startDraft('W-2', readingOf('W-2', W2_KEPT)), 'box14b', '12');
    expect(problemsOf('W-2', draft)).toMatchObject({ 'box13/statutoryEmployee': 'unanswered', 'box13/retirementPlan': 'unanswered', 'box13/thirdPartySickPay': 'unanswered', box14b: 'badCodes14b' });
    draft = tickBlanks(setText(filled(), 'box14b', ' 101, 000 '), true);
    expect(checkDraft('W-2', draft).checked.values.box14b).toEqual(['101', '000']);
  });

  it('takes box 12 rows whole, keeps an unknown code and drops an empty row', () => {
    let draft = addPair(addPair(filled()));
    draft = editPair(draft, 0, { code: 'zz', text: '5.00' });
    draft = tickBlanks(draft, true);
    const { checked } = checkDraft('W-2', draft);
    expect(checked.values.box12).toEqual([{ code: 'ZZ', amount: 500 }]);
    expect(checked.provenance.fields['box12/0']).toEqual({ source: 'typed', confirmedByUser: true });
    expect(problemsOf('W-2', tickBlanks(editPair(draft, 1, { code: 'D' }), true))).toEqual({ 'box12/1': 'halfRow' });
    expect(problemsOf('W-2', tickBlanks(editPair(draft, 0, { code: 'A1' }), true))).toEqual({ 'box12/0': 'badCode' });
    expect(problemsOf('W-2', tickBlanks(editPair(draft, 0, { text: 'x' }), true))).toEqual({ 'box12/0': 'badAmount' });
    expect(removePair(draft, 0).box12).toHaveLength(1);
  });

  it('keeps the place of a read pair, numbered as it is stored, and wants it ticked', () => {
    const reading = readingOf('W-2', W2_KEPT, { pairs: [pair('D', '250000', 40)] });
    expect(problemsOf('W-2', tickPair(filled(reading), 0, false))).toEqual({ 'box12/0': 'notTicked' });
    const { checked } = checkDraft('W-2', filled(reading));
    expect(checked.values.box12).toEqual([{ code: 'D', amount: 250000 }]);
    expect(checked.provenance.fields['box12/0']).toEqual({ source: 'pdf-text', page: 2, bbox: view(40).region, confirmedByUser: true });
  });

  it('does not let qualified dividends be more than ordinary ones', () => {
    let draft = startDraft('1099-DIV', null);
    draft = editAmount(editAmount(draft, 'box1aOrdinary', '10.00'), 'box1bQualified', '10.01');
    expect(problemsOf('1099-DIV', tickBlanks(draft, true))).toEqual({ box1bQualified: 'moreThanOrdinary' });
    expect(checkDraft('1099-DIV', tickBlanks(editAmount(draft, 'box1bQualified', '10.00'), true)).ok).toBe(true);
  });

  it('keeps a name only when there is one', () => {
    expect('employerName' in checkDraft('W-2', filled()).checked.values).toBe(false);
    const draft = tickBlanks(setText(filled(), 'name', '  Example Widgets  '), true);
    expect(checkDraft('W-2', draft).checked.values.employerName).toBe('Example Widgets');
    expect(problemsOf('W-2', tickBlanks(setText(draft, 'name', 'x'.repeat(201)), true))).toEqual({ name: 'longName' });
  });
});

describe('confirmed', () => {
  it('gives the document its id, holds no owner, and keeps to the contract', () => {
    const form = confirmed('d3', 2, 'W-2', checkDraft('W-2', filled()).checked);
    expect(form).toMatchObject({ id: 'd3-p2-w2', documentId: 'd3', page: 2, form: 'W-2' });
    expect(form.values.id).toBe('d3-p2-w2');
    expect('owner' in form.values).toBe(false);
  });

  it('refuses values the contract refuses', () => {
    expect(() => confirmed('d1', 1, '1099-INT', { values: {}, provenance: { source: 'typed', fields: {} } })).toThrow(/F1099Int/);
  });
});
