// @vitest-environment happy-dom
// T-APP-06 (D-134): the estimate screen with the shipped engine and scope guard behind it. Every
// amount expected here is the verifier's (tests/fixtures/hand).
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { withNoScreening } from '../../../tests/support/screening.mjs';
import { ASSUMPTIONS } from '../src/assumed.ts';
import { NOBODY } from '../src/copy/dependents.ts';
import { ACTC_REFUND, AMOUNT_LABEL, BOUND, FAILED, HOW_NOT_SHOWN, NOT_CALCULATED_INTRO, NOT_INCLUDED_INTRO, NOT_YET, NUMBERS_NOT_CHECKED, STANDING, TRY_AGAIN, TWINS, WORKING } from '../src/copy/estimate.ts';
import { INSTEAD, NOT_COVERED_HEADING } from '../src/copy/questions.ts';
import { stopEngine, WORKER_PATH } from '../src/engine.ts';
import { dollarsText } from '../src/money.ts';
import { Estimate } from '../src/screens/Estimate.tsx';
import { AppStateProvider, useAppDispatch } from '../src/state.tsx';
import { click, settle } from './dom.mjs';
import { answered, FIXTURES, fixture, stateOf } from './households.mjs';
import { installWorker } from './worker.mjs';

let unmount;
let dispatch;
afterEach(async () => {
  await unmount?.();
  unmount = undefined;
  stopEngine();
  delete globalThis.Worker;
});

function Screen() {
  dispatch = useAppDispatch();
  return createElement(Estimate);
}

async function show(state) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(createElement(AppStateProvider, { initial: state }, createElement(Screen))));
  unmount = async () => {
    await act(async () => root.unmount());
    container.remove();
  };
  await settle();
  return {
    container,
    text: () => container.textContent,
    heading: () => container.querySelector('h1').textContent,
    headline: () => container.querySelector('.headline')?.textContent ?? null,
    table: () => Object.fromEntries([...container.querySelectorAll('.amounts tr')].map((row) => [row.querySelector('th').textContent, row.querySelector('td').textContent])),
    status: () => container.querySelector('[role=status]').textContent,
    sections: () => [...container.querySelectorAll('h2')].map((each) => each.textContent),
    under: (title) => {
      const parts = [];
      for (let next = [...container.querySelectorAll('h2')].find((each) => each.textContent === title).nextElementSibling; next !== null && next.tagName !== 'H2'; next = next.nextElementSibling) parts.push(next.textContent);
      return parts.join('\n');
    },
  };
}

const simple = FIXTURES.filter(({ input }) => input.filingStatus !== 'headOfHousehold');
const shown = simple.filter(({ tags }) => !tags.includes('scopePending'));

describe('the estimate', () => {
  it('shows the verifier\'s amounts for every hand-worked return in scope, and each refund or amount owed as D-62 words it', async () => {
    const started = installWorker();
    let bounds = 0;
    for (const { fixtureId, input, expected } of shown) {
      const screen = await show(stateOf({ input }));
      const { formLines: _, ...amounts } = expected;
      const table = screen.table();
      for (const [name, cents] of Object.entries(amounts)) {
        const cell = table[AMOUNT_LABEL[name]];
        expect(cell === undefined ? 0 : cell, `${fixtureId} ${name}`).toBe(cell === undefined ? cents : dollarsText(cents));
      }
      const amount = dollarsText(amounts.refund > 0 ? amounts.refund : amounts.amountOwed);
      const bound = screen.text().includes(BOUND);
      const way = amounts.refund > 0 ? 'refund' : 'owed';
      if (amounts.refund + amounts.amountOwed > 0) expect(screen.headline(), fixtureId).toBe(bound ? `${way === 'refund' ? 'At least' : 'At most'} ${amount} ${way}` : `${amount} ${way}`);
      expect(screen.status(), fixtureId).toBe(screen.headline());
      expect(screen.text(), fixtureId).toContain(STANDING);
      expect(screen.text().includes(ACTC_REFUND), fixtureId).toBe(amounts.additionalChildTaxCredit > 0);
      if (bound) bounds += 1;
      await unmount();
    }
    expect(shown.length).toBeGreaterThan(30);
    // With a child or another dependent, and with a refunded credit, among them (T-APP-04).
    expect(shown.filter(({ expected }) => expected.nonrefundableChildAndDependentCredits > 0).length).toBeGreaterThan(5);
    expect(shown.filter(({ expected }) => expected.additionalChildTaxCredit > 0).map(({ fixtureId }) => fixtureId)).toEqual(['H50']);
    expect(bounds).toBeGreaterThan(0);
    expect(bounds).toBeLessThan(shown.length);
    // One Worker for all of them, beside the page, given the input and nothing else.
    expect(started).toHaveLength(1);
    expect(started[0].url.endsWith(WORKER_PATH)).toBe(true);
    expect(started[0].options).toEqual({ type: 'module' });
    expect(started[0].requests.map((request) => request.input)).toEqual(shown.map(({ input }) => withNoScreening(input)));
  });

  it('shows no amount for a return the scope guard refuses, and names the form', async () => {
    installWorker();
    const refused = simple.filter(({ tags }) => tags.includes('scopePending'));
    expect(refused.length).toBeGreaterThan(5);
    for (const each of refused) {
      const screen = await show(stateOf(each));
      expect([screen.heading(), screen.headline(), screen.table()], each.fixtureId).toEqual([NOT_COVERED_HEADING, null, {}]);
      expect(screen.text()).toContain(INSTEAD);
      expect(screen.text()).toMatch(/Found on: Form (W-2|1099-DIV)/);
      await unmount();
    }
  });

  it('keeps the fixed order, names the user\'s own answers, and links back to each screen', async () => {
    installWorker();
    const screen = await show(stateOf(fixture('H13')));
    expect(screen.sections()).toEqual([
      'What you gave us', 'What we calculated', 'What we assumed you do not have', 'What is not covered', 'What to do next',
    ]);
    const given = screen.under('What you gave us');
    expect(given).toContain('Filing status: Married filing jointly');
    expect(given).toContain('Were you born before January 2, 1962? Yes');
    expect(given).toContain('Was your spouse born before January 2, 1962? No');
    expect(given).toContain('Do you have a child, or support anyone else, who you might claim as a dependent? No');
    expect(given).toMatch(/Form W-2.*\(box 1: \$[\d,.]+\): Mine/);
    expect(given).toMatch(/Form W-2.*\(box 1: \$[\d,.]+\): My spouse's/);
    expect(screen.text()).toContain(HOW_NOT_SHOWN);
    expect(screen.under('What is not covered')).toContain('State and local taxes are not included.');
    expect(screen.under('What is not covered')).toContain('penalty');
    expect([...screen.container.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual(['#/documents', '#/about-you', '#/questions']);
    // No form line number until T-SCOPE-04 (AGENTS.md Always 10).
    expect(screen.text()).not.toMatch(/\bline \d/i);
    expect(screen.text().toLowerCase()).not.toContain('you should');
  });

  it('names an item the user has as not calculated, and never as assumed absent', async () => {
    installWorker();
    const state = stateOf(fixture('H08'));
    const without = await show(state);
    expect(without.under('What we assumed you do not have')).toContain('Student loan interest');
    expect(without.text()).not.toContain(BOUND);
    await unmount();
    const screen = await show({ ...state, questions: answered('studentLoanInterest', 'estimatedPayments') });
    expect(screen.under('What is not covered')).toContain('The student loan interest deduction.');
    expect(screen.under('What is not covered')).toContain('Estimated tax payments');
    expect(screen.under('What we assumed you do not have')).not.toMatch(/Student loan interest|Estimated tax payments/);
    expect(screen.under('What we assumed you do not have')).toContain(ASSUMPTIONS[0].text);
    expect(screen.text()).toContain(BOUND);
    expect(screen.headline()).toMatch(/^At (least|most) \$/);
  });

  it('says only of what could lower the tax that leaving it out can only raise the tax, never of a penalty', async () => {
    installWorker();
    const screen = await show({ ...stateOf(fixture('H08')), questions: answered('studentLoanInterest') });
    const introOf = (words) => [...screen.container.querySelectorAll('li')].find((item) => item.textContent.includes(words)).closest('ul').previousElementSibling.textContent;
    expect(introOf('The student loan interest deduction.')).toBe(NOT_CALCULATED_INTRO);
    expect(introOf('Any penalty for paying too little tax')).toBe(NOT_INCLUDED_INTRO);
    expect(introOf('State and local taxes are not included.')).toBe(NOT_INCLUDED_INTRO);
  });

  it('puts the earned income credit under the amount when it may apply (D-46)', async () => {
    installWorker();
    const screen = await show(stateOf(fixture('H34')));
    const notice = screen.container.querySelector('.headline ~ .notice');
    expect(notice.textContent).toContain('earned income credit');
    expect(notice.compareDocumentPosition(screen.container.querySelector('h2')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('names what each person was counted for among the answers it did not check (D-63), with a way back', async () => {
    installWorker();
    const state = stateOf(fixture('H22'));
    const screen = await show(state);
    const given = screen.under('What you gave us');
    expect(given).toContain('who you might claim as a dependent? Yes');
    for (const line of ['Person 1: Counts for the child tax credit.', 'Person 2: Counts for the child tax credit.', 'Person 3: Counts for the credit for other dependents.', NUMBERS_NOT_CHECKED]) expect(given).toContain(line);
    expect([...screen.container.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual(['#/documents', '#/about-you', '#/dependents', '#/questions']);
    await unmount();
    // The filer can be claimed by someone who files: the children count for nothing, and the screen says so.
    const claimed = await show({
      ...state, about: { ...state.about, primary: { ...state.about.primary, claimedOnAnotherReturn: true } }, dependents: { ...state.dependents, claimerFiles: true },
    });
    expect(claimed.under('What you gave us')).toContain(NOBODY);
    expect(claimed.under('What you gave us')).not.toMatch(/Person \d/);
    expect(claimed.table()[AMOUNT_LABEL.nonrefundableChildAndDependentCredits]).toBeUndefined();
  });

  it('leaves a filer without a confirmed status, on a return with children, to the scope guard (DR-08, B-18)', async () => {
    installWorker();
    const refused = await show(stateOf(fixture('H22'), answered('publicBenefitNotConfirmed')));
    expect([refused.heading(), refused.headline()]).toEqual([NOT_COVERED_HEADING, null]);
    await unmount();
    const without = await show(stateOf(fixture('H01'), answered('publicBenefitNotConfirmed')));
    expect(without.headline()).toContain(dollarsText(fixture('H01').expected.refund));
  });

  it('says so when two forms hold the same amounts', async () => {
    installWorker();
    const state = stateOf(fixture('H01'));
    const [form] = state.confirmed;
    const screen = await show({ ...state, confirmed: [form, { ...form, id: 'copy', page: 2, values: { ...form.values, id: 'copy' } }] });
    expect(screen.text()).toContain(TWINS);
  });
});

describe('before there is an estimate', () => {
  it('lists what is still to do, with a way there, and starts no engine', async () => {
    const started = installWorker();
    const state = stateOf(fixture('H01'));
    const screen = await show({ ...state, confirmed: [], questions: { ticked: [], none: [] } });
    expect(screen.text()).toContain(NOT_YET);
    expect([...screen.container.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual(['#/questions', '#/documents', '#/documents']);
    expect(screen.text()).toContain('Scan of w2-1');
    expect([screen.headline(), started]).toEqual([null, []]);
  });

  it('gives no number when an answer rules the return out, and starts no engine', async () => {
    const started = installWorker();
    const screen = await show(stateOf(fixture('H01'), answered('soldAssets')));
    expect([screen.heading(), screen.headline(), started]).toEqual([NOT_COVERED_HEADING, null, []]);
    expect(screen.text()).toContain('Sales of stocks, funds, crypto or other assets.');
  });

  it('drops an answer that comes after the user has changed something', async () => {
    const held = [];
    installWorker({ answer: (_request, reply) => new Promise((resolve) => held.push(() => resolve(reply))) });
    const state = stateOf(fixture('H02'));
    const screen = await show(state);
    expect([screen.status(), screen.headline()]).toEqual([WORKING, null]);
    await act(async () => dispatch({ type: 'answerAbout', about: { ...state.about, primary: { ...state.about.primary, age65OrOlder: false } } }));
    await settle();
    expect(held).toHaveLength(2);
    held[0]();
    await settle();
    expect([screen.status(), screen.headline()]).toEqual([WORKING, null]);
    held[1]();
    await settle();
    // Without the extra amounts for age there is no senior deduction to show.
    expect(screen.table()[AMOUNT_LABEL.seniorDeduction]).toBeUndefined();
    expect(screen.table()[AMOUNT_LABEL.wages]).toBe(dollarsText(fixture('H02').expected.wages));
  });

  it('says so when the engine fails, with no number, and trying again starts afresh', async () => {
    const [first] = [installWorker({ fails: true })];
    const screen = await show(stateOf(fixture('H01')));
    expect([screen.status(), screen.headline(), first.length, first[0].stopped]).toEqual([FAILED, null, 1, true]);
    expect(screen.text()).toContain('NO_DICTIONARY');
    const second = installWorker();
    await click([...screen.container.querySelectorAll('button')].find((each) => each.textContent === TRY_AGAIN));
    await settle();
    expect(second).toHaveLength(1);
    expect(screen.headline()).toContain(dollarsText(fixture('H01').expected.refund));
  });
});
