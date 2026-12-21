// @vitest-environment happy-dom
// T-INT-06: the confirm screen inside the iPhone app. The fake below answers as the app does; the
// page, the amounts and the model's answer are made up.
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BLANKS, CHECK_BUTTON, COULD_NOT_READ, CUT_SHORT, NOT_CONFIRMED, NOTHING_CHOSEN, NOTHING_READ, PROBLEM, YOU_TYPED,
} from '../src/copy/check.ts';
import { FORM_FIELDS } from '../src/forms.ts';
import { click, mountApp, settle } from './dom.mjs';

let app;
afterEach(async () => {
  await app?.unmount();
  app = undefined;
  delete window.webkit;
});

const word = (text, x, y, w = 40) => ({ text, bbox: [x, y, w, 10], confidence: 1 });
const PAGE = {
  page: 1, width: 612, height: 792, unit: 'pt', source: 'pdf-text',
  words: [
    word('1', 50, 700, 8), word('Wages,', 62, 700), word('tips,', 106, 700), word('other', 150, 700), word('82965.02', 100, 680, 50),
    word('2', 350, 700, 8), word('Federal', 362, 700), word('income', 406, 700), word('tax', 450, 700), word('900.00', 400, 680),
  ],
};
const ANSWER = JSON.stringify({ box1: 82965.02, box2: 900.0 }).replace('900}', '900.00}');
const summary = { id: 'd1', name: 'Scan 1', kind: 'scan', pages: [{ page: 1, width: 612, height: 792, unit: 'pt', source: 'pdf-text', words: 10 }], refused: null };

/** The app. `read` answers readPage; it may return a promise, or throw. */
function installApp(read = () => ({ text: ANSWER, stopReason: 'end-of-answer' })) {
  const posted = [];
  window.webkit = {
    messageHandlers: {
      native: {
        postMessage: async (message) => {
          posted.push(message);
          switch (message.type) {
            case 'hello': return { platform: 'ios', bridge: 3 };
            case 'scanDocument': return summary;
            case 'documentText': return PAGE;
            case 'readPage': return read(message);
            case 'removeDocument': return 'removed';
            default: throw new Error(`unexpected ${message.type}`);
          }
        },
      },
    },
  };
  return posted;
}

const main = () => app.container.querySelector('main');
const button = (text) => [...main().querySelectorAll('button')].find((each) => each.textContent === text);
const labelled = (text) => {
  const label = [...main().querySelectorAll('label')].find((each) => each.textContent === text);
  if (label === undefined) throw new Error(`no label ${text}`);
  return label.control ?? label.querySelector('input');
};
const input = (field) => document.getElementById(`check-${field}`);
const tick = (field) => document.getElementById(`check-${field}-tick`);
const pictures = () => [...main().querySelectorAll('img')];

async function type(element, text) {
  await act(async () => {
    // React keeps its own copy of the value: set it through the element's prototype.
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set.call(element, text);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

/** Adds a scan, opens the check screen and chooses the W-2. */
async function open(read) {
  const posted = installApp(read);
  app = await mountApp('#/documents');
  await settle();
  await click(button('Scan with the camera'));
  await settle();
  await click(button(CHECK_BUTTON));
  await settle();
  await click(labelled('Form W-2'));
  return posted;
}

async function readPage(read) {
  const posted = await open(read);
  await click(button('Read this page'));
  await settle();
  return posted;
}

/** Fills every required box the reading left empty, answers box 13 and ticks what was read. */
async function complete() {
  for (const field of FORM_FIELDS['W-2']) {
    if (tick(field.field) !== null) await click(tick(field.field));
    else if (field.required && input(field.field).value === '') await type(input(field.field), '100.00');
  }
  for (const radio of main().querySelectorAll('input[type="radio"]')) if (radio.id.endsWith('-no')) await click(radio);
  await click(labelled(BLANKS));
}

describe('the confirm screen', () => {
  it('has nothing to check until a document is chosen', async () => {
    installApp();
    app = await mountApp('#/documents/check');
    await settle();
    expect(app.text()).toContain(NOTHING_CHOSEN);
    expect(document.title).toContain('Check the boxes');
  });

  it('offers the check on a document with text, and says nothing is confirmed yet', async () => {
    installApp();
    app = await mountApp('#/documents');
    await settle();
    await click(button('Scan with the camera'));
    await settle();
    expect(app.text()).toContain(NOT_CONFIRMED);
    expect(button(CHECK_BUTTON).getAttribute('aria-label')).toBe('Check the boxes of Scan 1');
  });

  it('asks which form it is before anything is read', async () => {
    const posted = installApp();
    app = await mountApp('#/documents');
    await settle();
    await click(button('Scan with the camera'));
    await settle();
    await click(button(CHECK_BUTTON));
    await settle();
    expect([...main().querySelectorAll('input[name="form"]')].map((radio) => radio.checked)).toEqual([false, false, false]);
    await click(button('Read this page'));
    expect(app.text()).toContain('Choose which form is on this page.');
    expect(posted.some((message) => message.type === 'readPage')).toBe(false);
  });

  it('shows each read amount beside the picture of its place, unticked', async () => {
    const posted = await readPage();
    expect(posted.filter((message) => message.type === 'readPage')).toHaveLength(1);
    expect(input('box1Wages').value).toBe('82,965.02');
    expect(tick('box1Wages').checked).toBe(false);
    const first = pictures()[0];
    expect(first.getAttribute('alt')).toBe('Your document at box 1');
    expect(first.getAttribute('src')).toMatch(/^\/page-crop\?document=d1&page=1&crop=[0-9.,]+&mark=100,680,50,10$/);
    expect(input('box1Wages').getAttribute('inputmode')).toBe('decimal');
    expect(input('box3SsWages').value).toBe('');
    expect(app.text()).toContain(NOTHING_READ);
    expect(window.location.hash).toBe('#/documents/check');
  });

  it('says when a picture cannot be shown', async () => {
    await readPage();
    const count = pictures().length;
    await act(async () => {
      pictures()[0].dispatchEvent(new Event('error'));
    });
    expect(pictures()).toHaveLength(count - 1);
    expect(app.text()).toContain('The picture could not be shown.');
  });

  it('does not confirm a read amount that is not ticked, and moves to it', async () => {
    await readPage();
    await complete();
    await click(tick('box1Wages'));
    const scrolled = vi.fn();
    tick('box1Wages').scrollIntoView = scrolled;
    await click(button('Confirm this form'));
    await settle();
    expect(scrolled).toHaveBeenCalledWith({ block: 'center' });
    expect(window.location.hash).toBe('#/documents/check');
    expect(app.text()).toContain(PROBLEM.notTicked);
    expect(document.activeElement).toBe(tick('box1Wages'));
    expect(tick('box1Wages').getAttribute('aria-invalid')).toBe('true');
    // Ticked, the sentence is gone.
    await click(tick('box1Wages'));
    expect(app.text()).not.toContain(PROBLEM.notTicked);
  });

  it('marks an amount the user types over as typed, with no tick', async () => {
    await readPage();
    await type(input('box1Wages'), '82,965.03');
    expect(tick('box1Wages')).toBeNull();
    expect(app.text()).toContain(YOU_TYPED);
  });

  it('confirms the form, goes back to the documents and says so; nothing is stored', async () => {
    await readPage();
    await complete();
    await click(button('Confirm this form'));
    await settle();
    expect(window.location.hash).toBe('#/documents');
    expect(app.text()).toContain('Confirmed: Form W-2.');
    expect(main().querySelector('p.visually-hidden[role="status"]').textContent).toBe('Form W-2 confirmed.');
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    expect(document.cookie).toBe('');
  });

  it('forgets the confirmed form when its document is removed', async () => {
    await readPage();
    await complete();
    await click(button('Confirm this form'));
    await settle();
    await click(main().querySelector('button[aria-label="Remove Scan 1"]'));
    await settle();
    await click(button('Scan with the camera'));
    await settle();
    expect(app.text()).toContain(NOT_CONFIRMED);
    expect(app.text()).not.toContain('Confirmed: Form W-2.');
  });

  it('lets every box be typed and confirmed when the page cannot be read', async () => {
    await readPage(() => {
      throw new Error('MODEL_NOT_BUNDLED');
    });
    expect(app.text()).toContain(COULD_NOT_READ);
    expect(app.text()).not.toContain('MODEL_NOT_BUNDLED');
    expect(pictures()).toEqual([]);
    await complete();
    await click(button('Confirm this form'));
    await settle();
    expect(app.text()).toContain('Confirmed: Form W-2.');
  });

  it('treats an answer that is not JSON the same way, and shows none of it', async () => {
    await readPage(() => ({ text: 'Box 1 is probably 82965.02', stopReason: 'end-of-text' }));
    expect(app.text()).toContain(COULD_NOT_READ);
    expect(app.text()).not.toContain('probably');
    expect(input('box1Wages').value).toBe('');
  });

  it('warns when the answer was cut short', async () => {
    await readPage(() => ({ text: ANSWER, stopReason: 'max-tokens' }));
    expect(app.text()).toContain(CUT_SHORT);
  });

  it('types with no reading when the user chooses to', async () => {
    const posted = await open();
    await click(button('Type it in myself'));
    expect(posted.some((message) => message.type === 'readPage')).toBe(false);
    expect(input('box1Wages').value).toBe('');
    expect(app.text()).not.toContain(NOTHING_READ);
  });

  it('ignores an answer that comes after the user has moved on', async () => {
    let answer;
    await open(() => new Promise((resolve) => {
      answer = resolve;
    }));
    await click(button('Read this page'));
    await settle();
    expect(app.text()).toContain('Reading the page.');
    expect(button('Read this page').disabled).toBe(true);
    await click(labelled('Form 1099-INT'));
    expect(button('Read this page').disabled).toBe(false);
    await act(async () => answer({ text: ANSWER, stopReason: 'end-of-answer' }));
    await settle();
    expect(input('box1Interest')).toBeNull();
    expect(button('Read this page')).toBeDefined();
  });
});
