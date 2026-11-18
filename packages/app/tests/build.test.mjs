// T-APP-01: the production build, made by running the real `pnpm app:build` script in a child
// process (Vitest sets NODE_ENV=test, which would build React's development code). A fake
// `vite` is first on the PATH, so the build fails if the script ever runs a vite other than the
// project's: in a fresh clone a bare `vite` once found a global Vite 5 (the T-APP-01 clean run).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PRODUCT_NAME } from '../src/product.ts';

const appDir = fileURLToPath(new URL('..', import.meta.url));
const repoDir = join(appDir, '..', '..');
const BUILD_TIMEOUT_MS = 60_000; // two Vite builds; a time budget, not a tolerance

let work;
let fakeBin;

function build(outDir) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => key !== 'NODE_ENV' && !key.startsWith('VITEST')));
  env.PATH = `${fakeBin}${delimiter}${process.env.PATH}`;
  const run = spawnSync('corepack', ['pnpm', '--silent', 'run', 'app:build', '--outDir', outDir, '--emptyOutDir', '--logLevel', 'error'], { cwd: repoDir, env, encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`pnpm app:build failed (${run.status}): ${run.stdout}${run.stderr}`);
}

function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  }).sort();
}

let out;
let html;
beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), 't-app-01-build-'));
  fakeBin = join(work, 'fake-bin');
  mkdirSync(fakeBin);
  writeFileSync(join(fakeBin, 'vite'), '#!/bin/sh\necho "not the project\'s vite" >&2\nexit 1\n', { mode: 0o755 });
  out = join(work, 'a');
  build(out);
  build(join(work, 'b'));
  html = readFileSync(join(out, 'index.html'), 'utf8');
}, BUILD_TIMEOUT_MS);
afterAll(() => rmSync(work, { recursive: true, force: true }));

describe('the build', () => {
  it('is byte-identical when made twice', () => {
    const a = filesUnder(out).map((path) => relative(out, path));
    const b = filesUnder(join(work, 'b')).map((path) => relative(join(work, 'b'), path));
    expect(b).toEqual(a);
    for (const path of a) expect(readFileSync(join(work, 'b', path)).equals(readFileSync(join(out, path)))).toBe(true);
  });

  it('holds the page, one script, one stylesheet and the icon, and no source map', () => {
    const files = filesUnder(out).map((path) => relative(out, path).replaceAll('\\', '/'));
    expect(files.filter((path) => !/^assets\/index-[\w-]+\.(js|css)$/.test(path))).toEqual(['favicon.svg', 'index.html']);
    expect(files.filter((path) => path.endsWith('.js'))).toHaveLength(1);
    expect(files.filter((path) => path.endsWith('.css'))).toHaveLength(1);
    for (const path of files) expect(readFileSync(join(out, path), 'utf8')).not.toContain('sourceMappingURL');
  });

  it("titles the page with the product name (D-78)", () => {
    expect(html.match(/<title>([^<]*)<\/title>/)[1]).toBe(PRODUCT_NAME);
  });

  it('has no inline script or style, no style attribute and no event handler attribute', () => {
    const scripts = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/g);
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).toMatch(/^<script type="module" crossorigin src="[^"]+"><\/script>$/);
    expect(html).not.toMatch(/<style\b/i);
    expect(html).not.toMatch(/\sstyle\s*=/i);
    expect(html).not.toMatch(/\son[a-z]+\s*=/i);
  });

  it('loads only files of its own build, by relative URL', () => {
    const urls = [...html.matchAll(/\s(?:src|href)="([^"]*)"/g)].map((match) => match[1]);
    expect(urls).toHaveLength(3);
    for (const url of urls) {
      expect(url).toMatch(/^\.\/[\w./-]+$/);
      expect(url).not.toContain('..');
      expect(existsSync(join(out, url))).toBe(true);
    }
  });

  it("is made by the project's own Vite, which the root and the app declare alike", () => {
    // beforeAll already built twice with a failing fake vite first on the PATH.
    const declared = (dir) => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).devDependencies.vite;
    expect(declared(repoDir)).toBe(declared(appDir));
    expect(declared(appDir)).toMatch(/^\d+\.\d+\.\d+$/);
    const installed = JSON.parse(readFileSync(join(appDir, 'node_modules', 'vite', 'package.json'), 'utf8')).version;
    expect(installed).toBe(declared(appDir));
  });

  it('ships React built for production, with no font and no remote stylesheet', () => {
    const [js] = filesUnder(out).filter((path) => path.endsWith('.js'));
    const [css] = filesUnder(out).filter((path) => path.endsWith('.css'));
    // React's development build carries its warnings; the production build does not.
    expect(readFileSync(js, 'utf8')).not.toContain('Each child in a list should have a unique');
    const styles = readFileSync(css, 'utf8');
    expect(styles).not.toMatch(/@import|@font-face|url\(/);
  });
});
