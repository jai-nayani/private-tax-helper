// T-APP-06 (D-134): from what the user confirmed and answered to the engine's input. The inputs are
// the verifier's hand-worked returns.
import { describe, expect, it } from 'vitest';
import { withNoScreening } from '../../../tests/support/screening.mjs';
import { NOTHING_SAID } from '../src/about.ts';
import { formAt, hasTwins, headline, prepare, remarks } from '../src/estimate.ts';
import { NO_ANSWERS } from '../src/questions.ts';
import { INITIAL_STATE } from '../src/state.tsx';
import { answered, FIXTURES, fixture, stateOf } from './households.mjs';

const kinds = (state) => prepare(state).blockers.map((blocker) => (blocker.kind === 'notBuilt' ? blocker.item : blocker.kind));

describe('the input of an estimate', () => {
  it('is the verifier\'s input for every hand-worked return this version can ask about', () => {
    const ready = [];
    for (const each of FIXTURES) {
      const prepared = prepare(stateOf(each));
      const waits = each.input.filingStatus === 'headOfHousehold';
      expect(prepared.status, each.fixtureId).toBe(waits ? 'blocked' : 'ready');
      if (waits) continue;
      expect(prepared.input, each.fixtureId).toEqual(withNoScreening(each.input));
      ready.push(each.fixtureId);
    }
    expect(ready.length).toBeGreaterThan(45);
    // The returns with children or other dependents among them (T-APP-04).
    expect(ready).toEqual(expect.arrayContaining(['H14', 'H19', 'H20', 'H21', 'H22', 'H50']));
  });

  it('waits for every answer, every document and at least one form', () => {
    const state = stateOf(fixture('H12'));
    expect(kinds(INITIAL_STATE)).toEqual(['questions', 'noForms', 'aboutYou']);
    expect(kinds({ ...state, questions: NO_ANSWERS })).toEqual(['questions']);
    expect(kinds({ ...state, about: { ...state.about, owners: {} } })).toEqual(['aboutYou']);
    expect(kinds({ ...state, about: NOTHING_SAID })).toEqual(['aboutYou']);
    expect(prepare({ ...state, confirmed: state.confirmed.slice(1) })).toEqual({ status: 'blocked', blockers: [{ kind: 'unconfirmed', names: ['Scan of w2-1'] }] });
    expect(prepare({ ...state, documents: [{ id: 1, file: { name: 'other.pdf' }, kind: 'pdf' }] })).toEqual({ status: 'blocked', blockers: [{ kind: 'unconfirmed', names: ['other.pdf'] }] });
  });

  it('is never made while a person is not asked about to the end: nobody is counted as nobody', () => {
    const state = stateOf(fixture('H22'));
    const [first, ...others] = state.dependents.people;
    expect(kinds({ ...state, dependents: INITIAL_STATE.dependents })).toEqual(['dependents']);
    expect(kinds({ ...state, dependents: { ...state.dependents, people: [{ ...first, answers: { ...first.answers, 'DC-24': undefined } }, ...others] } })).toEqual(['dependents']);
    expect(kinds({ ...state, dependents: { ...state.dependents, denied: null } })).toEqual(['dependents']);
  });

  it('is never made for head of household yet', () => {
    expect(kinds(stateOf(fixture('H23')))).toEqual(['headOfHousehold']);
  });

  it('is never made for a dependent the app does not cover', () => {
    const state = stateOf(fixture('H22'));
    expect(prepare({ ...state, dependents: { ...state.dependents, denied: true } })).toMatchObject({ status: 'refused', items: [{ what: expect.stringContaining('denied or reduced') }] });
  });

  it('is never made for an answer that rules the return out, whatever else is missing', () => {
    expect(prepare(stateOf(fixture('H01'), answered('soldAssets'))).status).toBe('refused');
    expect(prepare({ ...INITIAL_STATE, questions: { ticked: ['soldAssets'], none: [] } }).status).toBe('refused');
    const state = stateOf(fixture('H01'));
    expect(prepare({ ...state, about: { ...state.about, filingStatus: 'marriedFilingSeparately' } }).status).toBe('refused');
  });
});

describe('what is said about it', () => {
  it('finds the form a finding is about', () => {
    const { confirmed } = stateOf(fixture('H43'));
    expect(['/w2s/0/box12/1', '/f1099Int/0', '/f1099Div/0/box1a'].map((where) => formAt(where, confirmed)?.form)).toEqual(['W-2', '1099-INT', '1099-DIV']);
    for (const where of ['/', '/w2s', '/primary', '/w2s/9', '/w2sx/0', '/dependents/childTaxCreditChildren']) expect(formAt(where, confirmed)).toBeNull();
  });

  it('says one thing once, with every form it is about', () => {
    const { confirmed } = stateOf(fixture('H05'));
    const at = (where) => ({ code: 'W2-4', class: 'check', where, what: 'What.', why: 'Why.' });
    expect(remarks([at('/w2s/0/box4SsWithheld'), at('/w2s/1/box4SsWithheld'), at('/w2s/1/box3SsWages')], confirmed))
      .toEqual([{ code: 'W2-4', what: 'What.', why: 'Why.', forms: confirmed }]);
  });

  it('notices two copies of one form, by their boxes and not their names', () => {
    const { confirmed } = stateOf(fixture('H01'));
    const [form] = confirmed;
    const copy = { ...form, id: 'copy', values: { ...form.values, id: 'copy', employerName: 'Example Co.' } };
    expect(hasTwins(confirmed)).toBe(false);
    expect(hasTwins([form, copy])).toBe(true);
    expect(hasTwins([form, { ...copy, values: { ...copy.values, box1Wages: form.values.box1Wages + 1 } }])).toBe(false);
  });

  it('is a bound with any class C notice, and only then (D-62)', () => {
    const notice = (kind) => ({ code: 'X', class: kind, where: '/', what: 'What.', why: 'Why.' });
    expect(headline({ refund: 100, amountOwed: 0 }, [notice('conservative')])).toEqual({ way: 'refund', cents: 100, bound: true });
    expect(headline({ refund: 0, amountOwed: 200 }, [notice('informational'), notice('check')])).toEqual({ way: 'owed', cents: 200, bound: false });
    expect(headline({ refund: 0, amountOwed: 0 }, [])).toEqual({ way: 'even', cents: 0, bound: false });
    expect(() => headline({ refund: 100, amountOwed: 100 }, [])).toThrow('both');
  });
});
