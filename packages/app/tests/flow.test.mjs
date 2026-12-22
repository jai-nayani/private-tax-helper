// @vitest-environment happy-dom
// T-APP-02, T-APP-03, T-APP-06 (D-134): from Start to an estimate, as a user goes: the questions, a
// scan whose boxes are typed in, "About you", and the engine's answer. The return is the verifier's H01.
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ANSWER_THIS as ANSWER_ABOUT, CONTINUE as SEE, CONTINUE_TO_DEPENDENTS, FILER_QUESTION, NOT_BUILT } from '../src/copy/about.ts';
import { BLANKS, CHECK_BUTTON, CONFIRM_BUTTON, TYPE_BUTTON } from '../src/copy/check.ts';
import { ADD, CLAIMER, FIRST_ABOUT, HEADING, INTRO_JOINT, NOBODY, NOT_NEEDED, NUMBER, outcomeText, REFUSED, removeText, wordsOf } from '../src/copy/dependents.ts';
import { ANSWER_THIS, CHANGE_ANSWERS, CONTINUE, GROUP_TITLE, NONE, NOT_COVERED_HEADING, QUESTION } from '../src/copy/questions.ts';
import { stopEngine } from '../src/engine.ts';
import { amountText, dollarsText } from '../src/money.ts';
import { GROUPS } from '../src/questions.ts';
import { click, mountApp, settle } from './dom.mjs';
import { CHILD, fixture, RELATIVE } from './households.mjs';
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

  it('says at once that head of household is not ready yet', async () => {
    app = await mountApp('#/about-you');
    await click(byId('about-filingStatus-2'));
    expect(main().textContent).toContain(NOT_BUILT.headOfHousehold);
  });
});

/** Answers "About you" for one filer or a couple, with someone to claim, and goes on to the checklist. */
async function toDependents({ joint = false, no = [], yes = [] } = {}) {
  await app.go('#/about-you');
  await click(byId(`about-filingStatus${joint ? '-1' : ''}`));
  for (const person of joint ? ['primary', 'spouse'] : ['primary']) {
    for (const question of ['age65OrOlder', 'blind', 'claimedOnAnotherReturn']) await click(byId(`about-${person}-${question}${yes.includes(`${person}/${question}`) ? '' : '-1'}`));
    await click(byId(`about-${person}-hasValidSsn${no.includes(`${person}/hasValidSsn`) ? '-1' : ''}`));
  }
  await click(byId('about-dependents'));
  await press(CONTINUE_TO_DEPENDENTS);
  expect(window.location.hash).toBe('#/dependents');
}
const CHOICE = { yes: '', no: '-1', dhs: '-2' };
const answerPerson = async (id, answers) => {
  for (const [question, answer] of Object.entries(answers)) await click(byId(`dependents-${id}-${question}${CHOICE[answer]}`));
};
const legends = () => [...main().querySelectorAll('legend')].map((each) => each.textContent);

describe('the dependents checklist', () => {
  it('needs "About you" first, and says so when there is nobody to claim', async () => {
    app = await mountApp('#/dependents');
    expect(app.heading().textContent).toBe(HEADING);
    expect(main().textContent).toContain(FIRST_ABOUT);
    await app.go('#/about-you');
    await click(byId('about-filingStatus'));
    for (const question of ['age65OrOlder', 'blind', 'claimedOnAnotherReturn', 'hasValidSsn']) await click(byId(`about-primary-${question}`));
    await click(byId('about-dependents-1'));
    await app.go('#/dependents');
    expect(main().textContent).toContain(NOT_NEEDED);
    expect(main().querySelectorAll('input')).toHaveLength(0);
  });

  it('asks one question at a time, takes nothing for granted, and says what each person counts for', async () => {
    app = await mountApp();
    await toDependents();
    expect([...main().querySelectorAll('input')].filter((each) => each.checked)).toEqual([]);
    expect(legends().slice(1)).toEqual([wordsOf('DC-02', false).question]);
    await press(SEE);
    expect(window.location.hash).toBe('#/dependents');
    expect(errors(ANSWER_ABOUT)).toBe(2);
    expect(document.activeElement).toBe(byId('dependents-denied'));
    await click(byId('dependents-denied-1'));
    await answerPerson(1, CHILD);
    expect(legends().slice(1)).toEqual(Object.keys(CHILD).map((id) => wordsOf(id, false).question));
    expect(main().textContent).toContain(outcomeText({ kind: 'CTC' }));
    await press(ADD);
    expect(document.activeElement).toBe(byId('dependents-2-DC-02'));
    byId('dependents-denied').focus();
    await press(SEE);
    expect(document.activeElement).toBe(byId('dependents-2-DC-02'));
    await answerPerson(2, RELATIVE);
    expect(main().textContent).toContain(outcomeText({ kind: 'ODC' }));
    // An earlier answer changed: the questions after it go, and what the person counted for with them.
    await answerPerson(1, { 'DC-02': 'no' });
    expect(main().textContent).not.toContain(outcomeText({ kind: 'CTC' }));
    await press(removeText(1));
    expect(byId('dependents-1-DC-02')).toBeNull();
    expect(document.activeElement).toBe(byId('dependents-2-DC-02'));
    // Removing the last one in the list moves to the one before it.
    await press(ADD);
    await press(removeText(2));
    expect(document.activeElement).toBe(byId('dependents-2-DC-02'));
    expect([...main().querySelectorAll('button')].map((each) => each.textContent)).toEqual([ADD, SEE]);
    await press(SEE);
    expect(window.location.hash).toBe('#/estimate');
  });

  it('asks a couple for both, and each spouse without a valid number what they have instead', async () => {
    app = await mountApp();
    await toDependents({ joint: true, no: ['spouse/hasValidSsn'] });
    expect(main().textContent).toContain(INTRO_JOINT);
    expect(main().textContent).toContain(NUMBER.spouse);
    expect(main().textContent).not.toContain(NUMBER.primary);
    await click(byId('dependents-number-spouse-2'));
    await click(byId('dependents-denied-1'));
    await answerPerson(1, CHILD);
    expect(legends()).toContain('Is this person younger than you or your spouse?');
    expect(main().textContent).toContain(outcomeText({ kind: 'NONE', at: 'DC-26' }));
    await click(byId('dependents-number-spouse'));
    expect(main().textContent).toContain(outcomeText({ kind: 'CTC' }));
  });

  it('asks about nobody when the filer can be claimed by someone who files', async () => {
    app = await mountApp();
    await toDependents({ yes: ['primary/claimedOnAnotherReturn'] });
    expect(legends()).toEqual([CLAIMER.single]);
    await click(byId('dependents-claimer'));
    expect(main().textContent).toContain(NOBODY);
    expect(legends()).toEqual([CLAIMER.single]);
    await click(byId('dependents-claimer-1'));
    expect(main().textContent).not.toContain(NOBODY);
    expect(legends()).toHaveLength(3);
  });

  it('takes a situation it does not cover to "not covered", and back with the answers kept', async () => {
    app = await mountApp();
    await toDependents();
    await answerPerson(1, { ...CHILD, 'DC-24': 'dhs' });
    expect(main().textContent).toContain(REFUSED['DR-07'].what);
    await press(SEE);
    expect(window.location.hash).toBe('#/not-covered');
    expect(main().textContent).toContain(REFUSED['DR-07'].why);
    await press(CHANGE_ANSWERS);
    expect(window.location.hash).toBe('#/dependents');
    expect(byId('dependents-1-DC-24-2').checked).toBe(true);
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
