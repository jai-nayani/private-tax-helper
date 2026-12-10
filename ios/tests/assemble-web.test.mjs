// T-MOB-02: the assembly of the iPhone app's web files (ios/scripts/assemble-web.mjs), on small
// trees made here. The real assembly is checked inside the app by the Swift tests
// (`corepack pnpm ios:test`): every bundled file against its manifest hash, and the benchmark.
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_CSP } from '../../packages/app/csp.mjs';
import { assemble, BENCHMARK, listFiles } from '../scripts/assemble-web.mjs';

const sha256 = (text) => createHash('sha256').update(text).digest('hex');
function tree(files) {
  const dir = mkdtempSync(join(tmpdir(), 'ios-web-test-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}
const app = () => tree({ 'index.html': '<!doctype html>', 'assets/index.js': 'export {};', 'favicon.svg': '<svg/>' });
const worker = () => tree({ 'packages/engine-worker/src/worker.js': 'self;', 'packages/engine/dist/dictionary.xml': '<x/>' });
const out = () => join(mkdtempSync(join(tmpdir(), 'ios-web-out-')), 'web');

describe('assemble', () => {
  it('copies both builds in the browser layout and lists every file with its SHA-256, the entry page and the CSP', () => {
    const outDir = out();
    const manifest = assemble({ outDir, benchmark: false, sources: [{ name: 'app', dir: app() }, { name: 'worker', dir: worker() }] });
    expect(Object.keys(manifest.files)).toEqual(['assets/index.js', 'favicon.svg', 'index.html', 'packages/engine-worker/src/worker.js', 'packages/engine/dist/dictionary.xml']);
    expect(manifest.files['packages/engine/dist/dictionary.xml']).toBe(sha256('<x/>'));
    expect(manifest.files['index.html']).toBe(sha256('<!doctype html>'));
    expect(manifest).toMatchObject({ csp: APP_CSP, entry: 'index.html', benchmark: null });
    expect(JSON.parse(readFileSync(join(outDir, 'manifest.json'), 'utf8'))).toEqual(manifest);
    expect(listFiles(outDir)).toEqual([...Object.keys(manifest.files), 'manifest.json'].sort());
  });
  it('writes the same manifest bytes twice, and empties the folder first', () => {
    const outDir = out();
    const sources = [{ name: 'app', dir: app() }, { name: 'worker', dir: worker() }];
    assemble({ outDir, benchmark: false, sources });
    const first = readFileSync(join(outDir, 'manifest.json'));
    writeFileSync(join(outDir, 'stale.js'), 'left over');
    assemble({ outDir, benchmark: false, sources });
    expect(readFileSync(join(outDir, 'manifest.json'))).toEqual(first);
    expect(existsSync(join(outDir, 'stale.js'))).toBe(false);
  });
  it('stops when two builds hold the same path, when a build holds a manifest.json, and when there is no entry page', () => {
    expect(() => assemble({ outDir: out(), benchmark: false, sources: [{ name: 'app', dir: app() }, { name: 'other', dir: tree({ 'favicon.svg': 'x' }) }] }))
      .toThrow('COLLISION: favicon.svg is in both app and other');
    expect(() => assemble({ outDir: out(), benchmark: false, sources: [{ name: 'app', dir: app() }, { name: 'bad', dir: tree({ 'manifest.json': '{}' }) }] }))
      .toThrow('RESERVED: bad has a manifest.json');
    expect(() => assemble({ outDir: out(), benchmark: false, sources: [{ name: 'worker', dir: worker() }] })).toThrow('NO_ENTRY');
  });
  it('holds the benchmark page exactly when asked for', () => {
    const bench = () => tree({ [BENCHMARK]: '<!doctype html>', 'tools/perf/page.js': '' });
    const manifest = assemble({ outDir: out(), benchmark: true, sources: [{ name: 'app', dir: app() }, { name: 'bench', dir: bench() }] });
    expect(manifest.benchmark).toBe(BENCHMARK);
    expect(() => assemble({ outDir: out(), benchmark: false, sources: [{ name: 'app', dir: app() }, { name: 'bench', dir: bench() }] }))
      .toThrow('BENCHMARK_FILES: tools/perf/index.html without --benchmark');
    expect(() => assemble({ outDir: out(), benchmark: true, sources: [{ name: 'app', dir: app() }] })).toThrow('NO_BENCHMARK');
  });
  it('holds the G-RT set exactly when asked for, and nothing else under tools/', () => {
    const gRtSet = () => tree({ 'tools/g-rt/set.json': '{}', 'tools/g-rt/documents/pdf/a.pdf': 'pdf' });
    const manifest = assemble({ outDir: out(), benchmark: false, gRt: true, sources: [{ name: 'app', dir: app() }, { name: 'g-rt', dir: gRtSet() }] });
    expect(Object.keys(manifest.files)).toContain('tools/g-rt/set.json');
    expect(() => assemble({ outDir: out(), benchmark: false, sources: [{ name: 'app', dir: app() }, { name: 'g-rt', dir: gRtSet() }] }))
      .toThrow('G_RT_FILES: tools/g-rt/documents/pdf/a.pdf without --g-rt');
    expect(() => assemble({ outDir: out(), benchmark: false, gRt: true, sources: [{ name: 'app', dir: app() }, { name: 'other', dir: tree({ 'tools/g-rt/documents/x': 'x' }) }] }))
      .toThrow('NO_G_RT_SET');
    expect(() => assemble({ outDir: out(), benchmark: false, sources: [{ name: 'app', dir: app() }, { name: 'x', dir: tree({ 'tools/x.js': '' }) }] }))
      .toThrow('TOOLS_FILES: tools/x.js');
  });
});
