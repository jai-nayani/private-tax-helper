// T-MOB-02: assemble the iPhone app's web files (D-120 a) into ios/web, which the Xcode project
// copies into the app as one folder. The layout is the browser's: the app's build at the root
// (packages/app/dist, built with `base: './'`), the engine Worker's build under packages/
// (T-ENG-11), and, with --benchmark, the T-ENG-11 benchmark page under tools/perf/, which only a
// Debug build may contain (D-108). manifest.json lists every file with its SHA-256, the entry
// page, the benchmark page or null, and the Content-Security-Policy the app serves them with
// (packages/app/csp.mjs). Synthetic data only.
//   node ios/scripts/assemble-web.mjs [--benchmark]     (after build:dictionary and app:build)
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_CSP } from '../../packages/app/csp.mjs';

export const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
export const iosWebDir = join(repoRoot, 'ios/web');
export const ENTRY = 'index.html';
export const BENCHMARK = 'tools/perf/index.html';
export const MANIFEST = 'manifest.json';

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function walk(dir, prefix) {
  return readdirSync(join(dir, prefix)).flatMap((name) => {
    const path = prefix === '' ? name : `${prefix}/${name}`;
    return statSync(join(dir, path)).isDirectory() ? walk(dir, path) : [path];
  });
}

/** Every file under dir, as forward-slash paths relative to dir, sorted as whole paths. */
export function listFiles(dir) {
  return walk(dir, '').sort();
}

/**
 * Copies each source tree into outDir, which is emptied first, and writes manifest.json. No two
 * sources may hold the same path, so neither build can overwrite the other's file; no source may
 * hold a manifest.json; benchmark files are present exactly when asked for.
 */
export function assemble({ outDir, sources, benchmark }) {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const owner = new Map();
  for (const { name, dir } of sources) {
    for (const file of listFiles(dir)) {
      if (file === MANIFEST) throw new Error(`RESERVED: ${name} has a ${MANIFEST}`);
      if (owner.has(file)) throw new Error(`COLLISION: ${file} is in both ${owner.get(file)} and ${name}`);
      owner.set(file, name);
      const target = join(outDir, file);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(join(dir, file), target);
    }
  }
  const files = Object.fromEntries([...owner.keys()].sort().map((file) => [file, sha256(readFileSync(join(outDir, file)))]));
  if (!(ENTRY in files)) throw new Error(`NO_ENTRY: no ${ENTRY}`);
  if (benchmark && !(BENCHMARK in files)) throw new Error(`NO_BENCHMARK: no ${BENCHMARK}`);
  const benchmarkFiles = Object.keys(files).filter((file) => file.startsWith('tools/'));
  if (!benchmark && benchmarkFiles.length > 0) throw new Error(`BENCHMARK_FILES: ${benchmarkFiles[0]} without --benchmark`);
  const manifest = { csp: APP_CSP, entry: ENTRY, benchmark: benchmark ? BENCHMARK : null, files };
  writeFileSync(join(outDir, MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

/**
 * The app's files: the app's build, then the Worker's build, or the benchmark's build, which holds
 * the same Worker build plus the benchmark page (tools/perf/build.mjs).
 */
export async function assembleWeb({ outDir = iosWebDir, benchmark = false } = {}) {
  const appDist = join(repoRoot, 'packages/app/dist');
  if (!existsSync(join(appDist, ENTRY))) throw new Error('NO_APP_BUILD: run `corepack pnpm app:build` first');
  const work = mkdtempSync(join(tmpdir(), 'ios-web-'));
  try {
    const engineDir = join(work, 'engine');
    if (benchmark) {
      const { buildPerf } = await import('../../tools/perf/build.mjs');
      buildPerf(engineDir);
    } else {
      const { buildWorker } = await import('../../packages/engine-worker/scripts/build.mjs');
      buildWorker(engineDir);
    }
    return assemble({
      outDir,
      benchmark,
      sources: [
        { name: 'packages/app/dist', dir: appDist },
        { name: benchmark ? 'the benchmark build' : 'the Worker build', dir: engineDir },
      ],
    });
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const benchmark = process.argv.includes('--benchmark');
  const manifest = await assembleWeb({ benchmark });
  process.stdout.write(`Assembled ${Object.keys(manifest.files).length} files in ${iosWebDir}${benchmark ? ', with the benchmark (Debug builds only)' : ''}\n`);
}
