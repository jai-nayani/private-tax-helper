// T-APP-01: what the app's own source may not do (AGENTS.md Never 1; D-22, D-78). A later card
// that needs one of these (the service worker, T-PRV-02; "remember on this device") changes this
// list with its own decision.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PRODUCT_NAME } from '../src/product.ts';

const appDir = fileURLToPath(new URL('..', import.meta.url));

function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

/** Everything that ends up in the page, and the build configuration. */
const files = [...filesUnder(join(appDir, 'src')), join(appDir, 'index.html'), join(appDir, 'vite.config.mjs'), join(appDir, 'csp.mjs')];
const source = Object.fromEntries(files.map((path) => [relative(appDir, path), readFileSync(path, 'utf8')]));

/** Code without its comments, so a comment may name what the code must not do. */
function code(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1').replace(/<!--[\s\S]*?-->/g, '');
}

const FORBIDDEN = {
  'a network call': /\bfetch\s*\(|XMLHttpRequest|\bWebSocket\b|\bEventSource\b|sendBeacon|\bnavigator\.serviceWorker\b/,
  storage: /localStorage|sessionStorage|indexedDB|\.cookie\b|\bcaches\b|\bCookieStore\b/,
  'HTML from a string': /dangerouslySetInnerHTML|\binnerHTML\b|\bouterHTML\b|insertAdjacentHTML|document\.write/,
  'code from a string': /\beval\s*\(|new\s+Function\b|\bFunction\s*\(/,
  'reading a file': /FileReader|\.arrayBuffer\s*\(|\.text\s*\(|\.stream\s*\(/,
};

describe("the app's source", () => {
  it('covers the files it should', () => {
    expect(Object.keys(source)).toEqual(expect.arrayContaining(['src/App.tsx', 'src/state.tsx', 'src/screens/Documents.tsx', 'index.html']));
  });

  for (const [what, pattern] of Object.entries(FORBIDDEN)) {
    it(`has no ${what}`, () => {
      const hits = Object.entries(source).filter(([, text]) => pattern.test(code(text))).map(([path]) => path);
      expect(hits).toEqual([]);
    });
  }

  it('names no other origin', () => {
    const hits = Object.entries(source).filter(([, text]) => /\bhttps?:\/\/|(["'(=]\s*)\/\/[a-z0-9]/i.test(text)).map(([path]) => path);
    expect(hits).toEqual([]);
  });

  it('spells the product name only in src/product.ts (D-78)', () => {
    expect(PRODUCT_NAME).toBe('Private Tax Helper (working name)');
    const hits = Object.entries(source).filter(([, text]) => text.includes('Private Tax Helper')).map(([path]) => path);
    expect(hits).toEqual(['src/product.ts']);
  });
});
