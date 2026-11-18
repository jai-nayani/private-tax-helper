// T-ENG-11 benchmark build, never shipped (D-108): the engine Worker build, plus the benchmark
// Worker and page, the verifier's hand fixtures not tagged scopePending, each with every screening
// answer "no" (their frame, D-112), with what the same engine gives in Node (a regression
// comparison, not an answer key: D-65), and a copy of the dictionary with one byte changed, which
// the browser must refuse. Synthetic data only.
//   node tools/perf/build.mjs [outDir]       (after `corepack pnpm build:dictionary`)
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWorker, emit, repoRoot } from '../../packages/engine-worker/scripts/build.mjs';
import { computeReturn, engineInfoFromMeta, loadEngine } from '../../packages/engine/src/index.ts';
import { withNoScreening } from '../../tests/support/screening.mjs';

export const perfOutDir = join(repoRoot, 'tools/perf/dist');
const passGuard = () => ({ refusals: [], notices: [] });

/** One byte of the dictionary changed: a space added inside the first fact's tag. */
export function tamper(xml) {
  const at = xml.indexOf('<Fact ');
  if (at < 0) throw new Error('no <Fact in the dictionary');
  return `${xml.slice(0, at)}<Fact  ${xml.slice(at + '<Fact '.length)}`;
}

export function buildPerf(outDir = perfOutDir) {
  buildWorker(outDir);
  emit('tools/perf/tsconfig.worker.json', outDir);
  emit('tools/perf/tsconfig.page.json', outDir);
  const page = join(outDir, 'tools/perf');
  for (const name of ['index.html', 'page.css']) copyFileSync(join(repoRoot, 'tools/perf', name), join(page, name));

  const dist = join(repoRoot, 'packages/engine/dist');
  const xml = readFileSync(join(dist, 'dictionary.xml'), 'utf8');
  const metaText = readFileSync(join(dist, 'dictionary.meta.json'), 'utf8');
  const engine = loadEngine(xml);
  const info = engineInfoFromMeta(JSON.parse(metaText), '0.0.0-perf');
  const handDir = join(repoRoot, 'tests/fixtures/hand');
  const fixtures = readdirSync(handDir).filter((name) => /^H\d+\.json$/.test(name)).sort()
    .map((name) => JSON.parse(readFileSync(join(handDir, name), 'utf8')))
    .filter((fixture) => !fixture.tags.includes('scopePending'))
    .map(({ fixtureId, input: raw, expected }) => {
      const input = withNoScreening(raw);
      const { formLines: _, ...amounts } = expected;
      return { id: fixtureId, input, expected: amounts, node: computeReturn(engine, input, info, passGuard).amounts };
    });
  writeFileSync(join(page, 'fixtures.json'), `${JSON.stringify(fixtures)}\n`);

  mkdirSync(join(page, 'tampered'), { recursive: true });
  writeFileSync(join(page, 'tampered/dictionary.xml'), tamper(xml));
  writeFileSync(join(page, 'tampered/dictionary.meta.json'), metaText);
  return { outDir, fixtures: fixtures.length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { outDir, fixtures } = buildPerf(process.argv[2] ? resolve(process.argv[2]) : perfOutDir);
  process.stdout.write(`Built the benchmark in ${outDir} (${fixtures} fixtures)\n`);
}
