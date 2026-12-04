// T-APP-01: mounting the app in the test DOM (happy-dom), and moving between screens.
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '../src/App.tsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/** Waits for the hashchange event, which browsers fire after the hash is set, and for promises that have already resolved. */
export async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

/** Mounts the app at `hash` and returns helpers; call unmount() when done. */
export async function mountApp(hash = '') {
  window.location.hash = hash;
  await settle();
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(createElement(App)));
  return {
    container,
    heading: () => container.querySelector('h1'),
    text: () => container.textContent ?? '',
    async go(next) {
      window.location.hash = next;
      await settle();
    },
    async back() {
      window.history.back();
      await settle();
    },
    async unmount() {
      await act(async () => root.unmount());
      container.remove();
      window.location.hash = '';
      await settle();
    },
  };
}

/** Chooses `files` in a file input, as the browser's picker does. */
export async function choose(input, files) {
  Object.defineProperty(input, 'files', { configurable: true, value: files });
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

export async function click(element) {
  await act(async () => {
    element.click();
  });
}
