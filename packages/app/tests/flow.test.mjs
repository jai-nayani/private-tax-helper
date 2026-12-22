// @vitest-environment happy-dom
// T-APP-02, T-APP-03, T-APP-06 (D-134): from Start to an estimate, as a user goes: the questions, a
// scan whose boxes are typed in, "About you", and the engine's answer. The return is the verifier's H01.
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ANSWER_THIS as ANSWER_ABOUT, CONTINUE as SEE, FILER_QUESTION, NOT_BUILT } from '../src/copy/about.ts';
import { BLANKS, CHECK_BUTTON, CONFIRM_BUTTON, TYPE_BUTTON } from '../src/copy/check.ts';
import { ANSWER_THIS, CHANGE_ANSWERS, CONTINUE, GROUP_TITLE, NONE, NOT_COVERED_HEADING, QUESTION } from '../src/copy/questions.ts';
import { stopEngine } from '../src/engine.ts';
import { amountText, dollarsText } from '../src/money.ts';
import { GROUPS } from '../src/questions.ts';
import { click, mountApp, settle } from './dom.mjs';
import { fixture } from './households.mjs';
import { installWorker } from './worker.mjs';

let app;
afterEach(async () => {
  await app?.unmount();
  app = undefined;
  stopEngine();
  delete window.webkit;
  delete globalThis.Worker;
});

const main = () => app.container.querySelector('main');
const press = async (text) => {
  const target = [...main().querySelectorAll('button, a')].find((each) => each.textContent === text);
  if (target === undefined) throw new Error(`no "${text}"`);
  await click(target);
  await settle();
};
const byId = (id) => document.getElementById(id);
const none = (group) => byId(`question-none-${group}`);
const errors = (sentence) => [...main().querySelectorAll('.field-error')].filter((each) => each.textContent === sentence).length;

async function type(element, text) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set.call(element, text);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

function installApp() {
  const page = { page: 1, width: 612, height: 792, unit: 'pt', source: 'vision' };
  const answers = {
    hello: { platform: 'ios', bridge: 3 },
    scanDocument: { id: 'd1', name: 'Scan 1', kind: 'scan', pages: [{ ...page, words: 10 }], refused: null },
    documentText: { ...page, words: [{ text: 'W-2', bbox: [50, 700, 40, 10], confidence: 1 }] },
  };
  window.webkit = { messageHandlers: { native: { postMessage: async ({ type: kind }) => {
    if (!(kind in answers)) throw new Error(`unexpected ${kind}`);
    return answers[kind];
  } } } };
}

describe('the questions screen', () => {
  it('asks everything, waits for every group, and moves to the first one missing', async () => {
    app = await mountApp('#/questions');
    for (const words of [...Object.values(QUESTION), ...Object.values(GROUP_TITLE)]) expect(main().textContent).toContain(words);
    expect([...main().querySelectorAll('input')].filter((each) => each.checked)).toEqual([]);
    await click(none('work'));
    await press(CONTINUE);
    expect(window.location.hash).toBe('#/questions');
    expect(errors(ANSWER_THIS)).toBe(GROUPS.length - 1);
    expect(document.activeElement).toBe(none('income'));
    expect(none('income').getAttribute('aria-label')).toBe(`${NONE}: ${GROUP_TITLE.income}`);
    for (const { id } of GROUPS.slice(1)) await click(none(id));
    expect(errors(ANSWER_THIS)).toBe(0);
    await press(CONTINUE);
    expect(window.location.hash).toBe('#/documents');
  });

  it('takes a refusing answer to "not covered" at once, and back with the answers kept', async () => {
    app = await mountApp('#/questions');
    await click(byId('question-soldAssets'));
    await press(CONTINUE);
    expect(window.location.hash).toBe('#/not-covered');
    expect(app.heading().textContent).toBe(NOT_COVERED_HEADING);
    expect(main().textContent).toContain('Sales of stocks, funds, crypto or other assets.');
    await press(CHANGE_ANSWERS);
    expect(byId('question-soldAssets').checked).toBe(true);
    await click(none('income'));
    expect(byId('question-soldAssets').checked).toBe(false);
  });
});

describe('the "About you" screen', () => {
  it('waits for every answer, and sends a status not covered to "not covered"', async () => {
    app = await mountApp('#/about-you');
    await press(SEE);
    expect(errors(ANSWER_ABOUT)).toBe(6);
    expect(document.activeElement).toBe(byId('about-filingStatus'));
    // Single is the first choice; the spouse's questions come with a joint return.
    expect(main().textContent).not.toContain(FILER_QUESTION.spouse.blind);
    await click(byId('about-filingStatus-1'));
    expect(main().textContent).toContain(FILER_QUESTION.spouse.blind);
    await click(byId('about-filingStatus-3'));
    await press(SEE);
    expect(window.location.hash).toBe('#/not-covered');
    expect(main().textContent).toContain('Married filing separately.');
    await press(CHANGE_ANSWERS);
    expect(window.location.hash).toBe('#/about-you');
  });

  it('says at once that head of household and dependents are not ready yet', async () => {
    app = await mountApp('#/about-you');
    await click(byId('about-filingStatus-2'));
    await click(byId('about-dependents'));
    expect(main().textContent).toContain(NOT_BUILT.headOfHousehold);
    expect(main().textContent).toContain(NOT_BUILT.dependents);
  });
});

describe('from Start to an estimate', () => {
  it('gives the verifier\'s refund for H01', async () => {
    const { input: { w2s: [w2] }, expected } = fixture('H01');
    installApp();
    const started = installWorker();
    app = await mountApp();
    await settle();
    await press('Start');
    for (const { id } of GROUPS) await click(none(id));
    await press(CONTINUE);
    await press('Scan with the camera');
    await press(CHECK_BUTTON);
    await click([...main().querySelectorAll('label')].find((each) => each.textContent.includes('Form W-2')).querySelector('input'));
    await press(TYPE_BUTTON);
    for (const box of ['box1Wages', 'box2FederalWithheld', 'box3SsWages', 'box4SsWithheld', 'box5MedicareWages', 'box6MedicareWithheld']) {
      await type(byId(`check-${box}`), amountText(String(w2[box])));
    }
    for (const box of ['statutoryEmployee', 'retirementPlan', 'thirdPartySickPay']) await click(byId(`check-box13-${box}-no`));
    await click([...main().querySelectorAll('label')].find((each) => each.textContent.includes(BLANKS)).querySelector('input'));
    await press(CONFIRM_BUTTON);
    expect(window.location.hash).toBe('#/documents');
    await press('Continue');
    await click(byId('about-filingStatus'));
    for (const question of ['age65OrOlder', 'blind', 'claimedOnAnotherReturn']) await click(byId(`about-primary-${question}-1`));
    await click(byId('about-primary-hasValidSsn'));
    await click(byId('about-dependents-1'));
    await press(SEE);
    await settle();
    expect(window.location.hash).toBe('#/estimate');
    expect(main().querySelector('.headline').textContent).toContain(`${dollarsText(expected.refund)} refund`);
    // Going back and on again works it out again: nothing is kept.
    await app.go('#/about-you');
    await press(SEE);
    await settle();
    expect(started).toHaveLength(1);
    expect(started[0].requests).toHaveLength(2);
  });
});
