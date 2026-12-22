// @vitest-environment happy-dom
// T-APP-01: the shell and the landing page in a DOM.
import { afterEach, describe, expect, it } from 'vitest';
import { BUILT_BY } from '../src/about.ts';
import { pageTitle } from '../src/App.tsx';
import { HOW_NOT_SHOWN } from '../src/copy/estimate.ts';
import * as copy from '../src/copy/landing.ts';
import { PRODUCT_NAME } from '../src/product.ts';
import { NOT_FOUND, ROUTES } from '../src/routes.ts';
import { click, mountApp } from './dom.mjs';

let app;
afterEach(async () => {
  await app?.unmount();
  app = undefined;
});

const copyText = () => Object.values(copy).flatMap((value) => (typeof value === 'string' ? [value] : [...value]));

describe('the landing page', () => {
  it('shows the product name, every sentence of its copy, and Start', async () => {
    app = await mountApp();
    expect(app.heading().textContent).toBe(PRODUCT_NAME);
    for (const sentence of copyText()) expect(app.text()).toContain(sentence);
    const start = [...app.container.querySelectorAll('a')].find((link) => link.textContent === copy.START);
    expect(start.getAttribute('href')).toBe('#/questions');
  });

  it("carries D-64's sentences, word for word, points to the App Privacy Report, and never suggests IRS backing", async () => {
    app = await mountApp();
    expect(app.text()).toContain('Built on public-domain code published by the IRS; not reviewed or endorsed by the IRS.');
    expect(app.text()).toContain('This app sends nothing.');
    // D-120 h (T-MOB-04): on the iPhone, iOS's App Privacy Report replaces the private-window advice.
    expect(app.text()).toContain('App Privacy Report');
    expect(app.text()).not.toMatch(/private window|browser tab/);
    // The footer repeats the limits on every screen.
    expect(app.container.querySelector('footer').textContent).toBe(copy.LIMITS.join(''));
    for (const sentence of copyText()) {
      expect(sentence).not.toMatch(/you should/i);
      expect(sentence).not.toMatch(/\b(approved|certified|official)\b/i);
      expect(sentence.replace('not reviewed or endorsed by the IRS', '')).not.toMatch(/endorsed|reviewed by the IRS/i);
    }
  });
});

describe('what the landing page promises (D-134 i)', () => {
  it('covers nothing that gives no estimate yet, and names it among the returns the app cannot check', () => {
    const words = { headOfHousehold: /head of household/i };
    // A card that builds one of these takes it out of BUILT_BY, and this test then asks for the page to follow.
    expect(Object.keys(BUILT_BY)).toEqual(Object.keys(words));
    for (const word of Object.values(words)) {
      expect(copy.COVERS.join(' ')).not.toMatch(word);
      expect(copy.CANNOT.filter((line) => word.test(line))).toHaveLength(1);
    }
    // T-APP-04 is built: the credits are covered, and no longer among what the app cannot check.
    expect(copy.COVERS).toContain('The child tax credit and the credit for other dependents.');
    expect(copy.CANNOT.join(' ')).not.toMatch(/child|dependent/i);
  });

  it('does not promise the "why" of each number while the estimate says it is not shown', () => {
    expect(HOW_NOT_SHOWN).toContain('does not yet show how each amount was worked out');
    expect(copy.HOW.join(' ')).toContain('This version does not yet show how it got each number.');
    expect(copy.PROMISE).not.toMatch(/why|how/i);
  });
});

describe('the shell', () => {
  it('follows each route change with the title and the focus', async () => {
    app = await mountApp();
    expect(document.title).toBe(PRODUCT_NAME);
    // The first load leaves focus where the browser put it.
    expect(document.activeElement).not.toBe(app.heading());
    await click([...app.container.querySelectorAll('a')].find((link) => link.textContent === copy.START));
    await app.go('#/documents'); // happy-dom does not navigate on a click; the browser does.
    expect(app.heading().textContent).toBe('Add your documents');
    expect(document.title).toBe(`Add your documents - ${PRODUCT_NAME}`);
    expect(document.activeElement).toBe(app.heading());
    await app.go('#/nope');
    expect(app.heading().textContent).toBe('Page not found');
    expect(document.title).toBe(`${NOT_FOUND.title} - ${PRODUCT_NAME}`);
    expect(document.activeElement).toBe(app.heading());
  });

  it('opens every screen at its top, however far down the last one was', async () => {
    app = await mountApp('#/questions');
    window.scrollTo(0, 900);
    expect(window.scrollY).toBe(900);
    await app.go('#/not-covered');
    expect(window.scrollY).toBe(0);
    expect(document.activeElement).toBe(app.heading());
  });

  it('returns to the previous screen on Back', async () => {
    app = await mountApp('#/');
    await app.go('#/documents');
    expect(app.heading().textContent).toBe('Add your documents');
    await app.back();
    expect(app.heading().textContent).toBe(PRODUCT_NAME);
    expect(document.activeElement).toBe(app.heading());
  });

  it('shows "page not found" with a way back to the start', async () => {
    app = await mountApp('#/no-such-screen');
    expect(app.heading().textContent).toBe('Page not found');
    expect([...app.container.querySelectorAll('a')].some((link) => link.getAttribute('href') === '#/')).toBe(true);
  });

  it('says plainly when a screen is not built yet', async () => {
    for (const route of ROUTES.filter((candidate) => candidate.builtBy !== undefined)) {
      app = await mountApp(route.hash);
      expect(app.heading().textContent).toBe(route.title);
      expect(app.text()).toContain('This step is not built yet.');
      expect(document.title).toBe(pageTitle(route));
      await app.unmount();
      app = undefined;
    }
  });

  it('has a skip link that moves focus to the main content', async () => {
    app = await mountApp();
    const skip = app.container.querySelector('.skip-link');
    expect(skip.textContent).toBe('Skip to main content');
    await click(skip);
    expect(document.activeElement).toBe(app.container.querySelector('main'));
    expect(window.location.hash).toBe('');
  });
});
