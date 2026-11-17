// Cross-check of the two implementations (tax.mjs and tax.py). Run:
//   node tests/reference/tax2026/crosscheck.mjs
// Exits with status 1 on the FIRST difference, printing the input and both results. Exits 0
// and prints the counts when there is none. Inputs come from a fixed seed; no clock, no
// randomness from the system. Needs python3 on the path; nothing else.
//
// What is compared (every comparison is exact; money is integer cents):
//   1. Every Tax Table band of the 2026 draft table and of the 2025 final table, for every
//      covered status, at the first cent, the last cent and the middle of the band. Here the
//      published value is also compared with both implementations.
//   2. At least 2,000 other taxable incomes per status (2,400), through ordinaryTax in four
//      configurations (2026 and 2025, rounding none and dollars), and through the Tax
//      Computation Worksheet directly where the income is $100,000 or more. Includes incomes
//      with cents, row edges and bracket edges.
//   3. At least 2,000 Qualified Dividends and Capital Gain Tax Worksheet cases per status
//      (2,400), four configurations each, comparing the tax and all 25 lines. Includes cents,
//      cases on the zero-rate and 15%-rate limits, and quirk cases (dividends above income).
//   4. Calls that must be refused: both implementations must refuse them.

import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { taxTableTax, taxComputationWorksheetTax, ordinaryTax, qualifiedDividendsTax, YEAR_PARAMS } from './tax.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SEED = 20261117;
const STATUS = ['single', 'marriedFilingJointly', 'headOfHousehold'];
const COL = { single: 2, marriedFilingJointly: 3, headOfHousehold: 5 };

// Integer generator (linear congruential); identical in tax.test.mjs and test_tax.py.
function makeRng(seed) {
  let state = seed % 4294967296;
  return (n) => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    const s = state;
    return ((s - (s % 256)) / 256) % n;
  };
}
const rng = makeRng(SEED);

const readTable = (name) => JSON.parse(fs.readFileSync(path.join(HERE, 'data', name), 'utf8')).rows;
const TABLES = { 2026: readTable('tax_table_2026_draft.json'), 2025: readTable('tax_table_2025_final.json') };

/** jobs: [kind, ...args]. `expected` (optional) is a published value both sides must equal. */
const jobs = [];
const expected = [];
const groups = [];
const section = { bands: 0, ordinary: 0, tcw: 0, qdcg: 0, refused: 0 };
const add = (job, exp, key) => {
  jobs.push(job);
  expected.push(exp === undefined ? null : exp);
  groups.push(key);
  section[key]++;
};

// 1. Every Tax Table band.
for (const year of [2026, 2025]) {
  for (const r of TABLES[year]) {
    for (const st of STATUS) {
      const published = r[COL[st]] * 100;
      for (const x of [r[0] * 100, r[1] * 100 - 1, (r[0] * 100 + r[1] * 100) / 2]) {
        add(['table', x, st, year, null], published, 'bands');
      }
    }
  }
}

// 2. Other taxable incomes.
const CONFIGS = [[2026, 'none'], [2026, 'dollars'], [2025, 'none'], [2025, 'dollars']];
function randomIncome(i) {
  const kind = i % 10;
  if (kind === 0) return rng(10_000) * 100 + rng(100); // very small, with cents
  if (kind <= 4) return rng(100_000) * 100 + (i % 3 === 0 ? rng(100) : 0); // below $100,000
  if (kind <= 7) return (100_000 + rng(200_000)) * 100 + (i % 3 === 0 ? rng(100) : 0);
  if (kind === 8) return (300_000 + rng(900_000)) * 100 + (i % 3 === 0 ? rng(100) : 0);
  return rng(1_000_000_000) * 100; // up to $1 billion
}
for (const st of STATUS) {
  const edges = [];
  for (const year of [2026, 2025]) {
    for (const r of YEAR_PARAMS[year].brackets[st]) edges.push(r[0]);
    for (const w of YEAR_PARAMS[year].worksheet[st]) if (w[0] !== null) edges.push(w[0]);
  }
  const incomes = [];
  for (let i = 0; i < 2_400 - edges.length * 4; i++) incomes.push(randomIncome(i));
  for (const e of edges) for (const d of [-100, -1, 0, 1]) if (e + d >= 0) incomes.push(e + d);
  while (incomes.length < 2_400) incomes.push(randomIncome(incomes.length));
  for (const x of incomes) {
    for (const [year, rounding] of CONFIGS) {
      add(['ordinary', x, st, year, rounding], undefined, 'ordinary');
      if (x >= 10_000_000) add(['tcw', x, st, year, rounding], undefined, 'tcw');
      // The Tax Table directly, only where rounding to dollars cannot lift the income to $100,000.
      if (x < 9_999_950) add(['table', x, st, year, rounding], undefined, 'ordinary');
    }
  }
}

// 3. Qualified Dividends and Capital Gain Tax Worksheet.
for (const st of STATUS) {
  for (let i = 0; i < 2_400; i++) {
    const scale = [60_000, 150_000, 300_000, 900_000][rng(4)];
    const withCents = i % 4 === 0;
    const cents = () => (withCents ? rng(100) : 0);
    let ti = rng(scale) * 100 + cents();
    let qd = rng(Math.max(1, Math.floor(scale / 2))) * 100 + cents();
    let cgd = rng(3) === 0 ? 0 : rng(Math.max(1, Math.floor(scale / 3))) * 100 + cents();
    if (i % 5 === 1) { // just above the zero-rate limit, where line 23 can exceed line 24
      ti = YEAR_PARAMS[2026].qdcg[st].zeroMaxCents + rng(2500) * 100 + cents();
      qd = rng(3000) * 100 + cents();
      cgd = 0;
    }
    if (i % 7 === 0) qd = 0;
    if (i % 11 === 0) cgd = 0;
    if (i % 13 === 0) { // on the zero-rate limit, either side
      const limit = YEAR_PARAMS[2026].qdcg[st].zeroMaxCents;
      qd = Math.max(0, limit - 100 * rng(500) + (rng(3) - 1));
      cgd = 0;
    }
    if (i % 17 === 0) { // on the 15%-rate limit
      const limit = YEAR_PARAMS[2026].qdcg[st].fifteenMaxCents;
      qd = rng(80_000) * 100;
      cgd = 0;
      add(['qdcg', limit + (rng(3) - 1) * 100 + qd, qd, cgd, st, 2026, 'none'], undefined, 'qdcg');
    }
    if (i % 19 === 0) qd = ti + rng(5_000) * 100; // dividends above taxable income
    for (const [year, rounding] of CONFIGS) add(['qdcg', ti, qd, cgd, st, year, rounding], undefined, 'qdcg');
  }
}

// 4. Calls that must be refused by both.
for (const st of STATUS) {
  for (const [year, rounding] of CONFIGS) {
    add(['table', 10_000_000, st, year, rounding], undefined, 'refused');
    add(['table', 9_999_999_999, st, year, rounding], undefined, 'refused');
    add(['tcw', 9_999_949, st, year, rounding], undefined, 'refused'); // $99,999.49 stays below $100,000 even when rounded
    add(['tcw', 0, st, year, rounding], undefined, 'refused');
    add(['ordinary', -1, st, year, rounding], undefined, 'refused');
    add(['qdcg', 100, -1, 0, st, year, rounding], undefined, 'refused');
  }
}
for (const bad of ['marriedFilingSeparately', 'qualifiedSurvivingSpouse', 'x']) {
  add(['table', 100_000, bad, null, null], undefined, 'refused');
  add(['tcw', 20_000_000, bad, null, null], undefined, 'refused');
  add(['ordinary', 100_000, bad, null, null], undefined, 'refused');
  add(['qdcg', 100_000, 0, 0, bad, null, null], undefined, 'refused');
}

// ---- run both sides --------------------------------------------------------------------

function runJs(job) {
  const [kind] = job;
  const opt = (year, rounding) => {
    const o = {};
    if (year !== null) o.year = year;
    if (rounding !== null) o.rounding = rounding;
    return o;
  };
  try {
    if (kind === 'table') return { v: taxTableTax(job[1], job[2], opt(job[3], job[4])) };
    if (kind === 'tcw') return { v: taxComputationWorksheetTax(job[1], job[2], opt(job[3], job[4])) };
    if (kind === 'ordinary') return { v: ordinaryTax(job[1], job[2], opt(job[3], job[4])) };
    if (kind === 'qdcg') {
      return {
        v: qualifiedDividendsTax(
          { taxableIncomeCents: job[1], qualifiedDividendsCents: job[2], capitalGainDistributionsCents: job[3], status: job[4] },
          opt(job[5], job[6]),
        ),
      };
    }
  } catch (e) {
    if (e instanceof RangeError || e instanceof TypeError) return { err: true };
    throw e;
  }
  throw new Error(`unknown job kind ${kind}`);
}

const py = spawnSync('python3', [path.join(HERE, 'crosscheck_py.py')], {
  input: JSON.stringify(jobs),
  encoding: 'utf8',
  maxBuffer: 1024 * 1024 * 1024,
  cwd: HERE,
});
if (py.error || py.status !== 0) {
  console.error('could not run python3 crosscheck_py.py');
  console.error(py.error ? String(py.error) : py.stderr);
  process.exit(2);
}
const pyResults = JSON.parse(py.stdout);
if (pyResults.length !== jobs.length) {
  console.error(`python returned ${pyResults.length} results for ${jobs.length} jobs`);
  process.exit(2);
}

let refusedBoth = 0;
for (let i = 0; i < jobs.length; i++) {
  const js = runJs(jobs[i]);
  const p = pyResults[i];
  const a = JSON.stringify(js);
  const b = JSON.stringify(p);
  const fail = (why) => {
    console.error(`DIFFERENCE at job ${i}: ${why}`);
    console.error('input   :', JSON.stringify(jobs[i]));
    console.error('tax.mjs :', a);
    console.error('tax.py  :', b);
    if (expected[i] !== null) console.error('published:', expected[i]);
    process.exit(1);
  };
  if (a !== b) fail('the two implementations differ');
  if (expected[i] !== null && js.v !== expected[i]) fail('both differ from the published Tax Table value');
  // Jobs in the "refused" group must be refused by both; every other job must be answered.
  if (groups[i] === 'refused' && !js.err) fail('a call that must be refused was answered');
  if (groups[i] !== 'refused' && js.err) fail('a call that must be answered was refused');
  if (js.err) refusedBoth++;
}

console.log('cross-check of tax.mjs and tax.py, seed', SEED);
console.log(`  Tax Table bands compared with the published value : ${section.bands}`);
console.log(`  ordinary tax and Tax Table calls (2,400 incomes per status, 4 configurations) : ${section.ordinary}`);
console.log(`  Tax Computation Worksheet calls                   : ${section.tcw}`);
console.log(`  Qualified Dividends worksheet cases (tax and all 25 lines) : ${section.qdcg}`);
console.log(`  calls both refused                                : ${refusedBoth}`);
console.log(`  total ${jobs.length}; differences: 0`);
