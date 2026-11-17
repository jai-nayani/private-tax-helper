// Tests for tax.mjs. Run: node --test tests/reference/tax2026/
//
// Every expected value comes from one of three places, never from tax.mjs:
//   1. a number printed in an IRS document (rows of the Tax Table, worked examples, the
//      printed rate tables), with the document id and page beside it;
//   2. a hand calculation from the worksheet lines (cases Q1 to Q12), confirmed by a
//      separate calculation over the published table rows; or
//   3. a re-derivation of the capital-gain stacking rule, written here, not copied from
//      the worksheet code ("stacking cross-check").
// Source ids and pages: tests/sources/SOURCES.md. "p.N" is the printed page. For
// PUB1040-2026-DFT the PDF page is N + 1; for I1040-2025 they are the same.
// Money is integer cents in every comparison. There is no floating-point arithmetic on money.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  FILING_STATUSES,
  YEAR_PARAMS,
  TABLE_LIMIT_CENTS,
  taxTableBand,
  taxTableTax,
  taxComputationWorksheetTax,
  ordinaryTax,
  qualifiedDividendsTax,
  roundToWholeDollarCents,
} from './tax.mjs';

const STATUS = /** @type {const} */ (['single', 'marriedFilingJointly', 'headOfHousehold']);

// ---------------------------------------------------------------------------------------
// Small test helpers (integer only)
// ---------------------------------------------------------------------------------------

/** "192,979.25" -> 19297925. String parsing only. */
function usd(s) {
  const m = /^(\d[\d,]*)(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) throw new Error(`bad amount ${s}`);
  const dollars = Number(m[1].replace(/,/g, ''));
  const cents = m[2] === undefined ? 0 : Number(m[2].padEnd(2, '0'));
  return dollars * 100 + cents;
}

/** Half-up to a whole dollar, in cents (rule R4), written here independently. */
function roundDollar(cents) {
  return Math.floor((cents + 50) / 100) * 100;
}

/** Deterministic integer generator (linear congruential). Seeded; no floating point. */
function makeRng(seed) {
  let state = seed % 4294967296;
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296; // product stays below 2^53
    return state;
  };
  return (n) => {
    const s = next();
    return ((s - (s % 256)) / 256) % n;
  };
}

const readJson = (name) => JSON.parse(fs.readFileSync(new URL(`./data/${name}`, import.meta.url), 'utf8'));
const TABLE_2026 = readJson('tax_table_2026_draft.json'); // PUB1040-2026-DFT pp.2-13, extracted
const TABLE_2025 = readJson('tax_table_2025_final.json'); // I1040-2025 pp.68-79, extracted
const COL = { single: 2, marriedFilingJointly: 3, headOfHousehold: 5 }; // columns in the JSON rows

// ---------------------------------------------------------------------------------------
// The rate tables as printed, typed again here for the reference calculations. Each row is
// [over, base, percent]: "Over $12,400 ... $1,240 plus 12% of the excess over $12,400".
// ---------------------------------------------------------------------------------------

// RP-2025-32 pp.10-11, Tables 3, 1 and 2 (single, married filing jointly, head of household).
const RP_2026 = {
  single: [['0', '0', 10], ['12,400', '1,240', 12], ['50,400', '5,800', 22], ['105,700', '17,966', 24], ['201,775', '41,024', 32], ['256,225', '58,448', 35], ['640,600', '192,979.25', 37]],
  marriedFilingJointly: [['0', '0', 10], ['24,800', '2,480', 12], ['100,800', '11,600', 22], ['211,400', '35,932', 24], ['403,550', '82,048', 32], ['512,450', '116,896', 35], ['768,700', '206,583.50', 37]],
  headOfHousehold: [['0', '0', 10], ['17,700', '1,770', 12], ['67,450', '7,740', 22], ['105,700', '16,155', 24], ['201,750', '39,207', 32], ['256,200', '56,631', 35], ['640,600', '191,171', 37]],
};
// RP-2024-40 pp.5-6, Tables 3, 1 and 2.
const RP_2025 = {
  single: [['0', '0', 10], ['11,925', '1,192.50', 12], ['48,475', '5,578.50', 22], ['103,350', '17,651', 24], ['197,300', '40,199', 32], ['250,525', '57,231', 35], ['626,350', '188,769.75', 37]],
  marriedFilingJointly: [['0', '0', 10], ['23,850', '2,385', 12], ['96,950', '11,157', 22], ['206,700', '35,302', 24], ['394,600', '80,398', 32], ['501,050', '114,462', 35], ['751,600', '202,154.50', 37]],
  headOfHousehold: [['0', '0', 10], ['17,000', '1,700', 12], ['64,850', '7,442', 22], ['103,350', '15,912', 24], ['197,300', '38,460', 32], ['250,500', '55,484', 35], ['626,350', '187,031.50', 37]],
};
const RP = { 2026: RP_2026, 2025: RP_2025 };

/** Exact tax in cents from the printed rate table, for a WHOLE-DOLLAR income in cents. */
function refScheduleCents(year, status, x) {
  assert.equal(x % 100, 0, 'refScheduleCents is exact only for whole-dollar incomes');
  let row = RP[year][status][0];
  for (const r of RP[year][status]) if (x > usd(r[0])) row = r;
  const over = usd(row[0]);
  const base = usd(row[1]);
  const pct = row[2];
  const part = ((x - over) / 100) * pct; // (x - over) is a multiple of 100, so exact
  assert.ok(Number.isInteger(part));
  return base + part;
}

/** Tax from the published table (JSON) for an income in cents below $100,000. */
function refTableCents(year, status, x) {
  const rows = (year === 2026 ? TABLE_2026 : TABLE_2025).rows;
  let lo = 0;
  let hi = rows.length - 1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    const r = rows[m];
    if (x < r[0] * 100) hi = m - 1;
    else if (x >= r[1] * 100) lo = m + 1;
    else return r[COL[status]] * 100;
  }
  throw new Error(`no published row for ${x}`);
}

/** Ordinary tax by the printed tables only: published table below $100,000, printed rate
 *  table at or above. `mode` 'dollars' rounds the result half up to a whole dollar. */
function refOrdinary(year, status, x, mode) {
  if (x < 10_000_000) return refTableCents(year, status, x);
  const t = refScheduleCents(year, status, x);
  return mode === 'dollars' ? roundDollar(t) : t;
}

// ---------------------------------------------------------------------------------------
// 1. Worked examples printed in the IRS documents
// ---------------------------------------------------------------------------------------

test('PUB1040-2026-DFT p.2 (pdf 3): the Sample Table and its worked example', () => {
  // Example: married couple filing jointly, taxable income $25,300; they read $2,543.
  assert.equal(taxTableTax(2_530_000, 'marriedFilingJointly'), 254_300);
  // The Sample Table shows four rows. Columns: single, married filing jointly, head of household
  // (the married-filing-separately column equals single and is not covered).
  const sample = [
    [25_200, 25_250, 2_779, 2_531, 2_673],
    [25_250, 25_300, 2_785, 2_537, 2_679],
    [25_300, 25_350, 2_791, 2_543, 2_685],
    [25_350, 25_400, 2_797, 2_549, 2_691],
  ];
  for (const [lo, hi, single, mfj, hoh] of sample) {
    for (const x of [lo * 100, lo * 100 + 1, hi * 100 - 1]) {
      assert.equal(taxTableTax(x, 'single'), single * 100);
      assert.equal(taxTableTax(x, 'marriedFilingJointly'), mfj * 100);
      assert.equal(taxTableTax(x, 'headOfHousehold'), hoh * 100);
    }
  }
});

test('I1040-2025 p.68: the Sample Table example of the final 2025 instructions', () => {
  // Same couple, same $25,300; the 2025 table gives $2,562.
  assert.equal(taxTableTax(2_530_000, 'marriedFilingJointly', { year: 2025 }), 256_200);
});

test('I1040-2025 p.23: the rounding rule and its own examples', () => {
  // "drop amounts under 50 cents and increase amounts from 50 to 99 cents to the next
  // dollar. For example, $1.39 becomes $1 and $2.50 becomes $3."
  assert.equal(roundToWholeDollarCents(139), 100);
  assert.equal(roundToWholeDollarCents(250), 300);
  for (const [cents, want] of [[0, 0], [49, 0], [50, 100], [99, 100], [100, 100], [149, 100], [150, 200], [10_049, 10_000], [10_050, 10_100]]) {
    assert.equal(roundToWholeDollarCents(cents), want, `${cents} cents`);
  }
});

// ---------------------------------------------------------------------------------------
// 2. Published Tax Table rows, copied with their pages
// ---------------------------------------------------------------------------------------

// 2026 Tax Table, PUB1040-2026-DFT (DRAFT). Row: [at least, but less than, single, married
// filing jointly, head of household, PDF page]. Printed page = PDF page - 1 (pages 2 to 13).
// Groups: the first rows; both widths of narrow rows; the change from $25 to $50 rows
// (2,975 | 3,000); the sample rows; both sides of every bracket edge below $100,000
// (single 12,400 and 50,400; joint 24,800; head of household 17,700 and 67,450); the last
// rows; and rows spread across the table.
const PUBLISHED_2026 = [
  [0, 5, 0, 0, 0, 2],
  [5, 15, 1, 1, 1, 2],
  [15, 25, 2, 2, 2, 2],
  [25, 50, 4, 4, 4, 2],
  [50, 75, 6, 6, 6, 2],
  [75, 100, 9, 9, 9, 2],
  [100, 125, 11, 11, 11, 2],
  [1000, 1025, 101, 101, 101, 2],
  [1975, 2000, 199, 199, 199, 2],
  [2000, 2025, 201, 201, 201, 2],
  [2975, 3000, 299, 299, 299, 2],
  [3000, 3050, 303, 303, 303, 3],
  [3050, 3100, 308, 308, 308, 3],
  [5000, 5050, 503, 503, 503, 3],
  [7500, 7550, 753, 753, 753, 3],
  [10000, 10050, 1003, 1003, 1003, 3],
  [12350, 12400, 1238, 1238, 1238, 4],
  [12400, 12450, 1243, 1243, 1243, 4],
  [17650, 17700, 1873, 1768, 1768, 4],
  [17700, 17750, 1879, 1773, 1773, 4],
  [20000, 20050, 2155, 2003, 2049, 4],
  [24750, 24800, 2725, 2478, 2619, 5],
  [24800, 24850, 2731, 2483, 2625, 5],
  [25200, 25250, 2779, 2531, 2673, 5],
  [25250, 25300, 2785, 2537, 2679, 5],
  [25300, 25350, 2791, 2543, 2685, 5],
  [25350, 25400, 2797, 2549, 2691, 5],
  [30000, 30050, 3355, 3107, 3249, 6],
  [40000, 40050, 4555, 4307, 4449, 7],
  [50350, 50400, 5797, 5549, 5691, 8],
  [50400, 50450, 5806, 5555, 5697, 8],
  [60000, 60050, 7918, 6707, 6849, 9],
  [67400, 67450, 9546, 7595, 7737, 10],
  [67450, 67500, 9557, 7601, 7746, 10],
  [70000, 70050, 10118, 7907, 8307, 10],
  [80000, 80050, 12318, 9107, 10507, 11],
  [90000, 90050, 14518, 10307, 12707, 12],
  [95000, 95050, 15618, 10907, 13807, 13],
  [99900, 99950, 16696, 11495, 14885, 13],
  [99950, 100000, 16707, 11501, 14896, 13],
];

// 2025 Tax Table, I1040-2025 (FINAL). Same layout. PDF page = printed page (pages 68 to 79).
// Includes both sides of the 2025 edges (single 11,925 and 48,475 fall in the middle of a
// row; joint 23,850; head of household 17,000 and 64,850).
const PUBLISHED_2025 = [
  [0, 5, 0, 0, 0, 68],
  [5, 15, 1, 1, 1, 68],
  [15, 25, 2, 2, 2, 68],
  [25, 50, 4, 4, 4, 68],
  [50, 75, 6, 6, 6, 68],
  [75, 100, 9, 9, 9, 68],
  [1000, 1025, 101, 101, 101, 68],
  [2975, 3000, 299, 299, 299, 68],
  [3000, 3050, 303, 303, 303, 69],
  [11900, 11950, 1193, 1193, 1193, 69],
  [11950, 12000, 1199, 1198, 1198, 69],
  [16950, 17000, 1799, 1698, 1698, 70],
  [17000, 17050, 1805, 1703, 1703, 70],
  [23800, 23850, 2621, 2383, 2519, 71],
  [23850, 23900, 2627, 2388, 2525, 71],
  [25300, 25350, 2801, 2562, 2699, 71],
  [48450, 48500, 5579, 5340, 5477, 74],
  [48500, 48550, 5590, 5346, 5483, 74],
  [64800, 64850, 9176, 7302, 7439, 75],
  [64850, 64900, 9187, 7308, 7448, 75],
  [70000, 70050, 10320, 7926, 8581, 76],
  [90000, 90050, 14720, 10326, 12981, 78],
  [99950, 100000, 16909, 11823, 15170, 79],
];

for (const [year, rows, label] of [[2026, PUBLISHED_2026, 'PUB1040-2026-DFT (draft)'], [2025, PUBLISHED_2025, 'I1040-2025 (final)']]) {
  test(`published rows of the ${year} Tax Table, ${label}`, () => {
    assert.ok(rows.length >= 20, 'at least 20 rows per status');
    for (const [lo, hi, single, mfj, hoh, page] of rows) {
      for (const [st, v] of [['single', single], ['marriedFilingJointly', mfj], ['headOfHousehold', hoh]]) {
        const where = `${year} ${st} row ${lo}-${hi}, pdf page ${page}`;
        const opts = { year };
        assert.equal(taxTableTax(lo * 100, st, opts), v * 100, `at least: ${where}`);
        assert.equal(taxTableTax(lo * 100 + 1, st, opts), v * 100, `at least + 1 cent: ${where}`);
        assert.equal(taxTableTax((lo * 100 + hi * 100) / 2, st, opts), v * 100, `midpoint: ${where}`);
        assert.equal(taxTableTax(hi * 100 - 1, st, opts), v * 100, `but less than - 1 cent: ${where}`);
      }
    }
  });
}

test('a row is "at least" inclusive and "but less than" exclusive: the next row starts at the upper limit', () => {
  // 25,300 is in the 25,300-25,350 row ($2,543 joint), not the row below it ($2,537).
  assert.equal(taxTableTax(2_529_999, 'marriedFilingJointly'), 253_700);
  assert.equal(taxTableTax(2_530_000, 'marriedFilingJointly'), 254_300);
  assert.equal(taxTableTax(2_534_999, 'marriedFilingJointly'), 254_300);
  assert.equal(taxTableTax(2_535_000, 'marriedFilingJointly'), 254_900);
});

// ---------------------------------------------------------------------------------------
// 3. Every row of both published tables
// ---------------------------------------------------------------------------------------

for (const [year, table, label] of [[2026, TABLE_2026, 'PUB1040-2026-DFT pp.2-13 (draft)'], [2025, TABLE_2025, 'I1040-2025 pp.68-79 (final)']]) {
  test(`the ${year} table: 2,062 rows tile $0 to $100,000 in the published widths (${label})`, () => {
    const rows = table.rows;
    assert.equal(rows.length, 2062);
    // 3 narrow rows (0-5, 5-15, 15-25), 119 rows of $25 (25 to 3,000), 1,940 rows of $50.
    assert.deepEqual(rows.slice(0, 5).map((r) => [r[0], r[1]]), [[0, 5], [5, 15], [15, 25], [25, 50], [50, 75]]);
    let prevHi = 0;
    for (const r of rows) {
      assert.equal(r[0], prevHi, `no gap or overlap at ${r[0]}`);
      prevHi = r[1];
      const width = r[1] - r[0];
      const expected = r[0] < 25 ? [5, 10, 10][[0, 5, 15].indexOf(r[0])] : r[0] < 3000 ? 25 : 50;
      assert.equal(width, expected, `row width at ${r[0]}`);
      // taxTableBand reproduces the published row for its first cent, last cent and middle.
      for (const x of [r[0] * 100, r[1] * 100 - 1, (r[0] * 100 + r[1] * 100) / 2]) {
        assert.deepEqual(taxTableBand(x), [r[0] * 100, r[1] * 100]);
      }
    }
    assert.equal(prevHi, 100_000);
    // The single and married-filing-separately columns of the published table are identical.
    assert.ok(rows.every((r) => r[2] === r[4]));
  });

  test(`the ${year} table: the tax at every row, for every covered status (${label})`, () => {
    let checked = 0;
    const rows = table.rows;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const next = rows[i + 1];
      for (const st of STATUS) {
        const want = r[COL[st]] * 100;
        const opts = { year };
        assert.equal(taxTableTax(r[0] * 100, st, opts), want, `${year} ${st} at least ${r[0]} (pdf page ${r[6]})`);
        assert.equal(taxTableTax(r[1] * 100 - 1, st, opts), want, `${year} ${st} just below ${r[1]} (pdf page ${r[6]})`);
        assert.equal(taxTableTax((r[0] * 100 + r[1] * 100) / 2, st, opts), want, `${year} ${st} midpoint of ${r[0]}-${r[1]} (pdf page ${r[6]})`);
        if (next) assert.equal(taxTableTax(r[1] * 100, st, opts), next[COL[st]] * 100, `${year} ${st} at ${r[1]} is the next row`);
        checked += next ? 4 : 3; // the last row has no next row to compare with
      }
    }
    // 3 checks for each of 2,062 rows and 3 statuses, plus 1 for each of the 2,061 row changes and 3 statuses.
    assert.equal(checked, 2062 * 3 * 3 + 2061 * 3);
  });

  test(`the ${year} table: the printed rate table at each row's midpoint, half up to a dollar, gives the published value (rule R3)`, () => {
    // Independent of tax.mjs: printed rate tables (typed in this file) and the integer rule.
    for (const r of table.rows) {
      const mid = (r[0] * 100 + r[1] * 100) / 2;
      for (const st of STATUS) {
        let row = RP[year][st][0];
        for (const q of RP[year][st]) if (mid > usd(q[0])) row = q;
        // tax in cents x 100 (hundredths of a cent): base*100 + pct*(mid-over)
        const hundredths = usd(row[1]) * 100 + row[2] * (mid - usd(row[0]));
        const dollars = Math.floor((hundredths + 5000) / 10000);
        assert.equal(dollars, r[COL[st]], `${year} ${st} row ${r[0]}-${r[1]}`);
      }
    }
  });
}

test('known difference: the Tax Table is not the exact rate-table tax, and the difference has both signs', () => {
  // Single, row 25,300-25,350, published value $2,791 (the tax at the midpoint, $25,325).
  // The exact tax from the printed rate table (RP-2025-32 p.11: $1,240 plus 12% of the excess
  // over $12,400) at the income itself:
  //   $25,300 -> 1,240.00 + 12% x 12,900 = 2,788.00 (the table is $3.00 HIGHER)
  //   $25,349 -> 1,240.00 + 12% x 12,949 = 2,793.88 (the table is $2.88 LOWER)
  assert.equal(taxTableTax(2_530_000, 'single'), 279_100);
  assert.equal(refScheduleCents(2026, 'single', 2_530_000), 278_800);
  assert.equal(taxTableTax(2_534_900, 'single'), 279_100);
  assert.equal(refScheduleCents(2026, 'single', 2_534_900), 279_388);
  // At most the rate times half the row width, plus 50 cents of rounding, in every row below
  // $100,000: 22% x $25 + $0.50 = $6.00 in the 22% bracket, 12% x $25 + $0.50 = $3.50 in the 12%
  // bracket, 10% x $12.50 + $0.50 = $1.75 in the 10% bracket below $3,000 (my arithmetic).
  for (const st of STATUS) {
    for (const r of TABLE_2026.rows) {
      const x = r[0] * 100;
      const exact = refScheduleCents(2026, st, x);
      const bound = (r[1] - r[0]) * 11 + 50; // 22% of half the row width, in cents (width in dollars x 100 x 22 / 200), plus 50
      assert.ok(Math.abs(taxTableTax(x, st) - exact) <= bound, `${st} ${r[0]}`);
    }
  }
});

// ---------------------------------------------------------------------------------------
// 4. Range limits of the Tax Table
// ---------------------------------------------------------------------------------------

test('Tax Table refuses outside its range: below $0, and $100,000 or more', () => {
  assert.throws(() => taxTableTax(-1, 'single'), RangeError);
  assert.throws(() => taxTableTax(10_000_000, 'single'), RangeError);
  assert.throws(() => taxTableTax(10_000_000, 'marriedFilingJointly', { year: 2025 }), RangeError);
  assert.throws(() => taxTableTax(50_000_000, 'headOfHousehold'), RangeError);
  // Last cent inside the table: 99,999.99 is in the row 99,950-100,000.
  assert.equal(taxTableTax(9_999_999, 'single'), 1_670_700);
  assert.equal(taxTableTax(9_999_999, 'marriedFilingJointly'), 1_150_100);
  assert.equal(taxTableTax(9_999_999, 'headOfHousehold'), 1_489_600);
  assert.equal(taxTableTax(0, 'single'), 0);
});

// ---------------------------------------------------------------------------------------
// 5. Tax Computation Worksheet
// ---------------------------------------------------------------------------------------

test('PUB1040-2026-DFT p.14-15 worksheet: values at the row edges and beyond (hand-worked)', () => {
  // tax = income x percent - subtraction. Worked by hand from the printed rows.
  const cases = [
    // [status, income, tax]
    ['single', '100,000', '16,712'], // 22% 22,000.00 - 5,288.00
    ['single', '105,700', '17,966'], // 23,254.00 - 5,288.00 (equals the rate table's base)
    ['single', '201,775', '41,024'], // 24% 48,426.00 - 7,402.00
    ['single', '256,225', '58,448'], // 32% 81,992.00 - 23,544.00
    ['single', '640,600', '192,979.25'], // 35% 224,210.00 - 31,230.75
    ['single', '1,000,000', '325,957.25'], // 37% 370,000.00 - 44,042.75
    ['marriedFilingJointly', '100,000', '11,504'], // 12% 12,000.00 - 496.00
    ['marriedFilingJointly', '100,800', '11,600'], // 12,096.00 - 496.00
    ['marriedFilingJointly', '211,400', '35,932'], // 22% 46,508.00 - 10,576.00
    ['marriedFilingJointly', '768,700', '206,583.50'], // 35% 269,045.00 - 62,461.50
    ['marriedFilingJointly', '1,000,000', '292,164.50'], // 37% 370,000.00 - 77,835.50
    ['headOfHousehold', '100,000', '14,901'], // 22% 22,000.00 - 7,099.00
    ['headOfHousehold', '105,700', '16,155'], // 23,254.00 - 7,099.00
    ['headOfHousehold', '201,750', '39,207'], // 24% 48,420.00 - 9,213.00
    ['headOfHousehold', '1,000,000', '324,149'], // 37% 370,000.00 - 45,851.00
  ];
  for (const [st, income, tax] of cases) {
    assert.equal(taxComputationWorksheetTax(usd(income), st), usd(tax), `${st} ${income}`);
  }
});

test('worksheet and printed rate tables agree (two IRS sources): every edge, and 600 incomes per status and year', () => {
  const rng = makeRng(20261117);
  for (const year of [2026, 2025]) {
    for (const st of STATUS) {
      const edges = RP[year][st].map((r) => usd(r[0])).filter((e) => e >= TABLE_LIMIT_CENTS);
      const incomes = [10_000_000, 10_000_100, 20_000_000, 100_000_000];
      for (const e of edges) incomes.push(e - 100, e, e + 100);
      for (let i = 0; i < 600; i++) incomes.push((100_000 + rng(900_000)) * 100);
      for (const x of incomes) {
        assert.equal(
          taxComputationWorksheetTax(x, st, { year }),
          refScheduleCents(year, st, x),
          `${year} ${st} ${x} cents`,
        );
      }
    }
  }
});

test('Tax Computation Worksheet refuses below $100,000; the table and worksheet meet within a few dollars at $100,000', () => {
  assert.throws(() => taxComputationWorksheetTax(9_999_999, 'single'), RangeError);
  assert.throws(() => taxComputationWorksheetTax(0, 'single'), RangeError);
  for (const st of STATUS) {
    const justBelow = taxTableTax(9_999_999, st); // row 99,950-100,000, taxed at 99,975
    const at = taxComputationWorksheetTax(10_000_000, st); // taxed at 100,000
    assert.ok(at >= justBelow && at - justBelow <= 600, `${st}: ${justBelow} then ${at}`);
  }
});

test('ordinaryTax: the Tax Table below $100,000, the worksheet at and above', () => {
  for (const st of STATUS) {
    assert.equal(ordinaryTax(9_999_999, st), taxTableTax(9_999_999, st));
    assert.equal(ordinaryTax(10_000_000, st), taxComputationWorksheetTax(10_000_000, st));
    assert.equal(ordinaryTax(0, st), 0);
    assert.equal(ordinaryTax(2_530_000, st), taxTableTax(2_530_000, st));
    assert.equal(ordinaryTax(50_000_000, st), taxComputationWorksheetTax(50_000_000, st));
  }
  assert.equal(ordinaryTax(2_530_000, 'marriedFilingJointly'), 254_300);
  assert.equal(ordinaryTax(10_000_000, 'single'), 1_671_200);
  assert.throws(() => ordinaryTax(-1, 'single'), RangeError);
});

// ---------------------------------------------------------------------------------------
// 6. Rounding option (rule R4)
// ---------------------------------------------------------------------------------------

test('rounding "dollars" rounds the income first: the half-dollar edge at a Tax Table row', () => {
  // Published rows (married filing jointly): 25,250-25,300 is $2,537 and 25,300-25,350 is $2,543.
  const mfj = 'marriedFilingJointly';
  assert.equal(taxTableTax(2_529_950, mfj), 253_700); // $25,299.50 as is: the row below
  assert.equal(taxTableTax(2_529_950, mfj, { rounding: 'dollars' }), 254_300); // rounds to $25,300
  assert.equal(taxTableTax(2_529_949, mfj, { rounding: 'dollars' }), 253_700); // $25,299.49 -> $25,299
  assert.equal(taxTableTax(2_530_049, mfj, { rounding: 'dollars' }), 254_300); // -> $25,300
  assert.equal(taxTableTax(2_534_950, mfj, { rounding: 'dollars' }), 254_900); // $25,349.50 -> $25,350
  assert.equal(ordinaryTax(9_999_950, 'single', { rounding: 'dollars' }), 1_671_200); // 99,999.50 -> 100,000: worksheet
  assert.throws(() => taxTableTax(9_999_950, 'single', { rounding: 'dollars' }), RangeError);
});

test('Tax Computation Worksheet with cents, and rounding "dollars"', () => {
  // single, 24% row. 123,456.50 x 24% = 29,629.56; - 7,402.00 = 22,227.56.
  assert.equal(taxComputationWorksheetTax(usd('123,456.50'), 'single'), usd('22,227.56'));
  // rounding to dollars: income 123,456.50 -> 123,457; 123,457 x 24% = 29,629.68; - 7,402 = 22,227.68 -> 22,228.
  assert.equal(taxComputationWorksheetTax(usd('123,456.50'), 'single', { rounding: 'dollars' }), usd('22,228'));
  // 123,456.49 -> 123,456; x 24% = 29,629.44; - 7,402 = 22,227.44 -> 22,227.
  assert.equal(taxComputationWorksheetTax(usd('123,456.49'), 'single', { rounding: 'dollars' }), usd('22,227'));
  // Tax of 640,600 single is 192,979.25: dollars mode drops the .25.
  assert.equal(taxComputationWorksheetTax(usd('640,600'), 'single', { rounding: 'dollars' }), usd('192,979'));
  // MFJ at 768,700 is 206,583.50: half up to 206,584.
  assert.equal(taxComputationWorksheetTax(usd('768,700'), 'marriedFilingJointly', { rounding: 'dollars' }), usd('206,584'));
});

// ---------------------------------------------------------------------------------------
// 7. Qualified Dividends and Capital Gain Tax Worksheet
// ---------------------------------------------------------------------------------------

// Hand-worked cases, tax year 2026, amounts in dollars in the case and cents in the lines.
// Each is the worksheet of I1040-2025 p.38 with the 2026 amounts in lines 6 and 13
// (RP-2025-32 p.13: single 49,450 / 545,500; joint 98,900 / 613,700; head of household
// 66,200 / 579,600). Line 22 and line 24 come from the published Tax Table below $100,000
// and from the printed worksheet at or above. `none` is the exact worksheet; `dollars` is the
// worksheet with every product and every tax rounded half up to a whole dollar.
// Lines: [line1, line2, ..., line25].
// Worked in full for Q2: line 5 = 60,000 - 20,000 = 40,000; line 7 = min(60,000; 49,450) =
// 49,450; line 8 = min(40,000; 49,450) = 40,000; line 9 = 9,450 (taxed at 0%); line 10 =
// 20,000; line 12 = 10,550; line 14 = 60,000; line 15 = 49,450; line 16 = 10,550; line 17 =
// 10,550; line 18 = 15% = 1,582.50 (1,583 when rounded); line 20 = 0; line 22 = Tax Table at
// 40,000 = 4,555; line 23 = 6,137.50 (6,138); line 24 = Tax Table at 60,000 = 7,918; line 25 =
// the smaller, 6,137.50 (6,138).
const QD_CASES_2026 = [
  {
    name: 'Q1 single, qualified dividends entirely in the 0% band',
    status: 'single',
    taxableIncome: 40000, qualifiedDividends: 5000, capitalGainDistributions: 0, // dollars
    none: [4000000, 500000, 0, 500000, 3500000, 4945000, 4000000, 3500000, 500000, 500000, 500000, 0, 54550000, 4000000, 4000000, 0, 0, 0, 500000, 0, 0, 395500, 395500, 455500, 395500],
    dollars: [4000000, 500000, 0, 500000, 3500000, 4945000, 4000000, 3500000, 500000, 500000, 500000, 0, 54550000, 4000000, 4000000, 0, 0, 0, 500000, 0, 0, 395500, 395500, 455500, 395500],
  },
  {
    name: 'Q2 single, qualified dividends straddle 0% and 15% (half-dollar line 18)',
    status: 'single',
    taxableIncome: 60000, qualifiedDividends: 20000, capitalGainDistributions: 0, // dollars
    none: [6000000, 2000000, 0, 2000000, 4000000, 4945000, 4945000, 4000000, 945000, 2000000, 945000, 1055000, 54550000, 6000000, 4945000, 1055000, 1055000, 158250, 2000000, 0, 0, 455500, 613750, 791800, 613750],
    dollars: [6000000, 2000000, 0, 2000000, 4000000, 4945000, 4945000, 4000000, 945000, 2000000, 945000, 1055000, 54550000, 6000000, 4945000, 1055000, 1055000, 158300, 2000000, 0, 0, 455500, 613800, 791800, 613800],
  },
  {
    name: 'Q3 married filing jointly, all preferential income at 15%, ordinary part above 100,000',
    status: 'marriedFilingJointly',
    taxableIncome: 200000, qualifiedDividends: 30000, capitalGainDistributions: 10000, // dollars
    none: [20000000, 3000000, 1000000, 4000000, 16000000, 9890000, 9890000, 9890000, 0, 4000000, 0, 4000000, 61370000, 20000000, 16000000, 4000000, 4000000, 600000, 4000000, 0, 0, 2462400, 3062400, 3342400, 3062400],
    dollars: [20000000, 3000000, 1000000, 4000000, 16000000, 9890000, 9890000, 9890000, 0, 4000000, 0, 4000000, 61370000, 20000000, 16000000, 4000000, 4000000, 600000, 4000000, 0, 0, 2462400, 3062400, 3342400, 3062400],
  },
  {
    name: 'Q4 single, preferential income straddles 15% and 20%',
    status: 'single',
    taxableIncome: 600000, qualifiedDividends: 100000, capitalGainDistributions: 0, // dollars
    none: [60000000, 10000000, 0, 10000000, 50000000, 4945000, 4945000, 4945000, 0, 10000000, 0, 10000000, 54550000, 54550000, 50000000, 4550000, 4550000, 682500, 4550000, 5450000, 1090000, 14376925, 16149425, 17876925, 16149425],
    dollars: [60000000, 10000000, 0, 10000000, 50000000, 4945000, 4945000, 4945000, 0, 10000000, 0, 10000000, 54550000, 54550000, 50000000, 4550000, 4550000, 682500, 4550000, 5450000, 1090000, 14376900, 16149400, 17876900, 16149400],
  },
  {
    name: 'Q5 head of household, capital gain distributions straddle 0% and 15%',
    status: 'headOfHousehold',
    taxableIncome: 90000, qualifiedDividends: 0, capitalGainDistributions: 30000, // dollars
    none: [9000000, 0, 3000000, 3000000, 6000000, 6620000, 6620000, 6000000, 620000, 3000000, 620000, 2380000, 57960000, 9000000, 6620000, 2380000, 2380000, 357000, 3000000, 0, 0, 684900, 1041900, 1270700, 1041900],
    dollars: [9000000, 0, 3000000, 3000000, 6000000, 6620000, 6620000, 6000000, 620000, 3000000, 620000, 2380000, 57960000, 9000000, 6620000, 2380000, 2380000, 357000, 3000000, 0, 0, 684900, 1041900, 1270700, 1041900],
  },
  {
    name: 'Q6 single, qualified dividends larger than taxable income',
    status: 'single',
    taxableIncome: 10000, qualifiedDividends: 15000, capitalGainDistributions: 0, // dollars
    none: [1000000, 1500000, 0, 1500000, 0, 4945000, 1000000, 0, 1000000, 1000000, 1000000, 0, 54550000, 1000000, 1000000, 0, 0, 0, 1000000, 0, 0, 0, 0, 100300, 0],
    dollars: [1000000, 1500000, 0, 1500000, 0, 4945000, 1000000, 0, 1000000, 1000000, 1000000, 0, 54550000, 1000000, 1000000, 0, 0, 0, 1000000, 0, 0, 0, 0, 100300, 0],
  },
  {
    name: 'Q7 single, zero taxable income',
    status: 'single',
    taxableIncome: 0, qualifiedDividends: 0, capitalGainDistributions: 0, // dollars
    none: [0, 0, 0, 0, 0, 4945000, 0, 0, 0, 0, 0, 0, 54550000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    dollars: [0, 0, 0, 0, 0, 4945000, 0, 0, 0, 0, 0, 0, 54550000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    name: 'Q8 single, no qualified dividends or capital gain distributions',
    status: 'single',
    taxableIncome: 75000, qualifiedDividends: 0, capitalGainDistributions: 0, // dollars
    none: [7500000, 0, 0, 0, 7500000, 4945000, 4945000, 4945000, 0, 0, 0, 0, 54550000, 7500000, 7500000, 0, 0, 0, 0, 0, 0, 1121800, 1121800, 1121800, 1121800],
    dollars: [7500000, 0, 0, 0, 7500000, 4945000, 4945000, 4945000, 0, 0, 0, 0, 54550000, 7500000, 7500000, 0, 0, 0, 0, 0, 0, 1121800, 1121800, 1121800, 1121800],
  },
  {
    name: 'Q9 married filing jointly, dividends straddle 0% and 15%, line 24 uses the worksheet',
    status: 'marriedFilingJointly',
    taxableIncome: 130000, qualifiedDividends: 40000, capitalGainDistributions: 0, // dollars
    none: [13000000, 4000000, 0, 4000000, 9000000, 9890000, 9890000, 9000000, 890000, 4000000, 890000, 3110000, 61370000, 13000000, 9890000, 3110000, 3110000, 466500, 4000000, 0, 0, 1030700, 1497200, 1802400, 1497200],
    dollars: [13000000, 4000000, 0, 4000000, 9000000, 9890000, 9890000, 9000000, 890000, 4000000, 890000, 3110000, 61370000, 13000000, 9890000, 3110000, 3110000, 466500, 4000000, 0, 0, 1030700, 1497200, 1802400, 1497200],
  },
  {
    name: 'Q10 head of household, preferential income wholly in the 20% band',
    status: 'headOfHousehold',
    taxableIncome: 700000, qualifiedDividends: 50000, capitalGainDistributions: 25000, // dollars
    none: [70000000, 5000000, 2500000, 7500000, 62500000, 6620000, 6620000, 6620000, 0, 7500000, 0, 7500000, 57960000, 57960000, 62500000, 0, 0, 0, 0, 7500000, 1500000, 18571100, 20071100, 21314900, 20071100],
    dollars: [70000000, 5000000, 2500000, 7500000, 62500000, 6620000, 6620000, 6620000, 0, 7500000, 0, 7500000, 57960000, 57960000, 62500000, 0, 0, 0, 0, 7500000, 1500000, 18571100, 20071100, 21314900, 20071100],
  },
  {
    name: 'Q11 single, taxable income exactly at the 0% limit (row 39,450-39,500 for line 22)',
    status: 'single',
    taxableIncome: 49450, qualifiedDividends: 10000, capitalGainDistributions: 0, // dollars
    none: [4945000, 1000000, 0, 1000000, 3945000, 4945000, 4945000, 3945000, 1000000, 1000000, 1000000, 0, 54550000, 4945000, 4945000, 0, 0, 0, 1000000, 0, 0, 448900, 448900, 568900, 448900],
    dollars: [4945000, 1000000, 0, 1000000, 3945000, 4945000, 4945000, 3945000, 1000000, 1000000, 1000000, 0, 54550000, 4945000, 4945000, 0, 0, 0, 1000000, 0, 0, 448900, 448900, 568900, 448900],
  },
  {
    name: 'Q12 married filing jointly, capital gain distributions only, ordinary part above 100,000',
    status: 'marriedFilingJointly',
    taxableIncome: 250000, qualifiedDividends: 0, capitalGainDistributions: 100000, // dollars
    none: [25000000, 0, 10000000, 10000000, 15000000, 9890000, 9890000, 9890000, 0, 10000000, 0, 10000000, 61370000, 25000000, 15000000, 10000000, 10000000, 1500000, 10000000, 0, 0, 2242400, 3742400, 4519600, 3742400],
    dollars: [25000000, 0, 10000000, 10000000, 15000000, 9890000, 9890000, 9890000, 0, 10000000, 0, 10000000, 61370000, 25000000, 15000000, 10000000, 10000000, 1500000, 10000000, 0, 0, 2242400, 3742400, 4519600, 3742400],
  },
  {
    name: 'Q13 single, taxable income just above the 0% limit: line 23 exceeds line 24, so line 25 is line 24',
    status: 'single',
    taxableIncome: 50000, qualifiedDividends: 500, capitalGainDistributions: 0, // dollars
    none: [5000000, 50000, 0, 50000, 4950000, 4945000, 4945000, 4945000, 0, 50000, 0, 50000, 54550000, 5000000, 4950000, 50000, 50000, 7500, 50000, 0, 0, 569500, 577000, 575500, 575500],
    dollars: [5000000, 50000, 0, 50000, 4950000, 4945000, 4945000, 4945000, 0, 50000, 0, 50000, 54550000, 5000000, 4950000, 50000, 50000, 7500, 50000, 0, 0, 569500, 577000, 575500, 575500],
  },
  {
    name: 'Q14 married filing jointly, line 23 exceeds line 24 (both from the Tax Table), line 25 is line 24',
    status: 'marriedFilingJointly',
    taxableIncome: 99500, qualifiedDividends: 400, capitalGainDistributions: 0, // dollars
    none: [9950000, 40000, 0, 40000, 9910000, 9890000, 9890000, 9890000, 0, 40000, 0, 40000, 61370000, 9950000, 9910000, 40000, 40000, 6000, 40000, 0, 0, 1139900, 1145900, 1144700, 1144700],
    dollars: [9950000, 40000, 0, 40000, 9910000, 9890000, 9890000, 9890000, 0, 40000, 0, 40000, 61370000, 9950000, 9910000, 40000, 40000, 6000, 40000, 0, 0, 1139900, 1145900, 1144700, 1144700],
  },
  {
    name: 'Q15 head of household, line 23 exceeds line 24, line 25 is line 24',
    status: 'headOfHousehold',
    taxableIncome: 67000, qualifiedDividends: 300, capitalGainDistributions: 0, // dollars
    none: [6700000, 30000, 0, 30000, 6670000, 6620000, 6620000, 6620000, 0, 30000, 0, 30000, 57960000, 6700000, 6670000, 30000, 30000, 4500, 30000, 0, 0, 765300, 769800, 768900, 768900],
    dollars: [6700000, 30000, 0, 30000, 6670000, 6620000, 6620000, 6620000, 0, 30000, 0, 30000, 57960000, 6700000, 6670000, 30000, 30000, 4500, 30000, 0, 0, 765300, 769800, 768900, 768900],
  },
];

for (const c of QD_CASES_2026) {
  test(`worksheet ${c.name}`, () => {
    const input = {
      taxableIncomeCents: c.taxableIncome * 100,
      qualifiedDividendsCents: c.qualifiedDividends * 100,
      capitalGainDistributionsCents: c.capitalGainDistributions * 100,
      status: c.status,
    };
    for (const mode of ['none', 'dollars']) {
      const got = qualifiedDividendsTax(input, { rounding: mode });
      const want = Object.fromEntries(c[mode].map((v, i) => [`line${i + 1}`, v]));
      assert.deepEqual(got.lines, want, mode);
      assert.equal(got.tax, want.line25, mode);
    }
  });
}

test('worksheet line relations hold for every hand-worked case', () => {
  for (const c of QD_CASES_2026) {
    const L = Object.fromEntries(c.none.map((v, i) => [i + 1, v]));
    assert.equal(L[4], L[2] + L[3]);
    assert.equal(L[5], Math.max(0, L[1] - L[4]));
    assert.equal(L[9], L[7] - L[8]);
    assert.equal(L[12], L[10] - L[11]);
    assert.equal(L[20], L[10] - L[19]);
    assert.equal(L[23], L[18] + L[21] + L[22]);
    assert.equal(L[25], Math.min(L[23], L[24]));
  }
});

test('worksheet, no qualified dividends and no capital gain distributions: the tax is the ordinary tax', () => {
  const rng = makeRng(7);
  for (const st of STATUS) {
    for (let i = 0; i < 100; i++) {
      const ti = rng(400_000) * 100 + (i === 0 ? 0 : rng(100));
      const r = qualifiedDividendsTax({ taxableIncomeCents: ti, qualifiedDividendsCents: 0, capitalGainDistributionsCents: 0, status: st });
      assert.equal(r.tax, ordinaryTax(ti, st));
    }
  }
});

// Stacking cross-check. The preferential income (qualified dividends plus capital gain
// distributions, capped at taxable income) sits on top of ordinary income. The part below the
// zero-rate limit is taxed at 0%, the part up to the 15%-rate limit at 15%, the rest at 20%;
// ordinary income is taxed as ordinary tax; the result is the smaller of that and the
// ordinary tax on all of taxable income. This is a re-derivation of section 1(h) for these
// two kinds of income, written here without the worksheet's line order. Amounts in cents.
function stackingTax(year, st, ti, qd, cgd, mode, limits) {
  const pref = Math.min(ti, qd + cgd);
  const ordinary = ti - pref;
  const inZero = Math.max(0, Math.min(ti, limits.zero) - ordinary);
  const inFifteen = Math.max(0, Math.min(ti, limits.fifteen) - Math.max(ordinary, limits.zero));
  const inTwenty = pref - inZero - inFifteen;
  const part = (cents, pct) => {
    const h = cents * pct; // hundredths of a cent
    return mode === 'dollars' ? Math.floor((h + 5000) / 10000) * 100 : Math.floor((h + 50) / 100);
  };
  const withPreferential = refOrdinary(year, st, ordinary, mode) + part(inFifteen, 15) + part(inTwenty, 20);
  return Math.min(withPreferential, refOrdinary(year, st, ti, mode));
}

// Limits typed from the printed documents. 2026: RP-2025-32 p.13. 2025: RP-2024-40 p.7,
// I1040-2025 p.38 lines 6 and 13, PUB550-2025 p.103 Table 4-4 (all three agree).
const LIMITS = {
  2026: {
    single: { zero: usd('49,450'), fifteen: usd('545,500') },
    marriedFilingJointly: { zero: usd('98,900'), fifteen: usd('613,700') },
    headOfHousehold: { zero: usd('66,200'), fifteen: usd('579,600') },
  },
  2025: {
    single: { zero: usd('48,350'), fifteen: usd('533,400') },
    marriedFilingJointly: { zero: usd('96,700'), fifteen: usd('600,050') },
    headOfHousehold: { zero: usd('64,750'), fifteen: usd('566,700') },
  },
};

test('worksheet equals the stacking cross-check: 1,200 seeded cases per tax year, both rounding modes', () => {
  const rng = makeRng(424242);
  let count = 0;
  for (const year of [2026, 2025]) {
    for (const st of STATUS) {
      const lim = LIMITS[year][st];
      for (let i = 0; i < 200; i++) {
        // Mix of regimes: small incomes, incomes near the limits, and large incomes.
        const scale = [60_000, 150_000, 300_000, 900_000][rng(4)];
        let ti = rng(scale) * 100;
        let qd = rng(Math.max(1, Math.floor(scale / 2))) * 100;
        let cgd = rng(3) === 0 ? 0 : rng(Math.max(1, Math.floor(scale / 3))) * 100;
        if (i % 5 === 1) { // just above the zero-rate limit, where line 23 can exceed line 24
          ti = lim.zero + rng(2500) * 100;
          qd = rng(3000) * 100;
          cgd = 0;
        }
        if (i % 7 === 0) qd = 0;
        if (i % 11 === 0) cgd = 0;
        if (i % 13 === 0) { // land exactly on a limit
          qd = Math.max(0, lim.zero - 100 * rng(500));
          cgd = 0;
        }
        for (const mode of ['none', 'dollars']) {
          const got = qualifiedDividendsTax(
            { taxableIncomeCents: ti, qualifiedDividendsCents: qd, capitalGainDistributionsCents: cgd, status: st },
            { year, rounding: mode },
          ).tax;
          const want = stackingTax(year, st, ti, qd, cgd, mode, lim);
          assert.equal(got, want, `${year} ${st} ${mode}: ti=${ti} qd=${qd} cgd=${cgd}`);
          count++;
        }
      }
    }
  }
  assert.equal(count, 2400);
});

test('worksheet invariants over seeded cases: never above the ordinary tax; lines stay in order', () => {
  const rng = makeRng(99);
  for (const st of STATUS) {
    for (let i = 0; i < 300; i++) {
      const ti = rng(1_000_000) * 100 + rng(100);
      const qd = rng(200_000) * 100 + rng(100);
      const cgd = rng(100_000) * 100;
      const { tax, lines: L } = qualifiedDividendsTax({ taxableIncomeCents: ti, qualifiedDividendsCents: qd, capitalGainDistributionsCents: cgd, status: st });
      assert.ok(tax <= ordinaryTax(ti, st));
      assert.ok(tax >= 0);
      assert.ok(L.line9 <= L.line7 && L.line9 <= L.line10);
      assert.ok(L.line17 <= L.line12 && L.line17 <= L.line16);
      assert.ok(L.line20 >= 0 && L.line12 >= 0 && L.line16 >= 0);
      assert.equal(L.line25, tax);
    }
  }
});

test('worksheet amounts for lines 6 and 13: the 2026 amounts are the Rev. Proc. maximum rate amounts; 2025 matches three documents', () => {
  // RP-2025-32 p.13, section 4.03 (printed): zero rate / 15% rate.
  const rp2026 = { single: ['49,450', '545,500'], marriedFilingJointly: ['98,900', '613,700'], headOfHousehold: ['66,200', '579,600'] };
  // RP-2024-40 p.7, section 2.03 (printed). Equal to I1040-2025 p.38 lines 6 and 13 and to
  // PUB550-2025 p.103 Table 4-4 ($0-96,700 at 0%, $96,701-600,050 at 15%, and so on).
  const rp2025 = { single: ['48,350', '533,400'], marriedFilingJointly: ['96,700', '600,050'], headOfHousehold: ['64,750', '566,700'] };
  for (const [year, printed] of [[2026, rp2026], [2025, rp2025]]) {
    for (const st of STATUS) {
      assert.equal(YEAR_PARAMS[year].qdcg[st].zeroMaxCents, usd(printed[st][0]), `${year} ${st} line 6`);
      assert.equal(YEAR_PARAMS[year].qdcg[st].fifteenMaxCents, usd(printed[st][1]), `${year} ${st} line 13`);
      const lines = qualifiedDividendsTax({ taxableIncomeCents: 0, qualifiedDividendsCents: 0, capitalGainDistributionsCents: 0, status: st }, { year }).lines;
      assert.equal(lines.line6, usd(printed[st][0]));
      assert.equal(lines.line13, usd(printed[st][1]));
    }
  }
});

// ---------------------------------------------------------------------------------------
// 8. Constants against the printed documents; refusals; input checks
// ---------------------------------------------------------------------------------------

test('rate-table constants equal the printed Rev. Proc. tables (2026: RP-2025-32; 2025: RP-2024-40)', () => {
  for (const year of [2026, 2025]) {
    for (const st of STATUS) {
      const got = YEAR_PARAMS[year].brackets[st].map((r) => [r[0], r[1], r[2]]);
      const want = RP[year][st].map((r) => [usd(r[0]), usd(r[1]), r[2]]);
      assert.deepEqual(got, want, `${year} ${st}`);
    }
  }
});

test('only single, married filing jointly and head of household are covered (D-44)', () => {
  assert.deepEqual([...FILING_STATUSES], ['single', 'marriedFilingJointly', 'headOfHousehold']);
  for (const bad of ['marriedFilingSeparately', 'qualifiedSurvivingSpouse', 'SINGLE', '', undefined, null, 3]) {
    assert.throws(() => taxTableTax(100_000, /** @type {any} */ (bad)), RangeError, String(bad));
    assert.throws(() => taxComputationWorksheetTax(20_000_000, /** @type {any} */ (bad)), RangeError, String(bad));
    assert.throws(() => ordinaryTax(100_000, /** @type {any} */ (bad)), RangeError, String(bad));
    assert.throws(
      () => qualifiedDividendsTax({ taxableIncomeCents: 1, qualifiedDividendsCents: 0, capitalGainDistributionsCents: 0, status: /** @type {any} */ (bad) }),
      RangeError,
      String(bad),
    );
  }
});

test('money must be a non-negative whole number of cents within the supported limit', () => {
  for (const bad of [1.5, NaN, Infinity, '100', null, undefined, 2 ** 53, [1]]) {
    assert.throws(() => taxTableTax(/** @type {any} */ (bad), 'single'), TypeError, String(bad));
    assert.throws(() => ordinaryTax(/** @type {any} */ (bad), 'single'), TypeError, String(bad));
  }
  assert.throws(() => taxComputationWorksheetTax(10_000_000_000_001, 'single'), RangeError);
  assert.throws(() => qualifiedDividendsTax({ taxableIncomeCents: 100, qualifiedDividendsCents: -1, capitalGainDistributionsCents: 0, status: 'single' }), RangeError);
  assert.throws(() => qualifiedDividendsTax({ taxableIncomeCents: 100, qualifiedDividendsCents: 0, capitalGainDistributionsCents: 0.5, status: 'single' }), TypeError);
  assert.throws(() => taxTableTax(100, 'single', { year: /** @type {any} */ (2024) }), RangeError);
  assert.throws(() => taxTableTax(100, 'single', { rounding: /** @type {any} */ ('cents') }), RangeError);
  // The supported limit itself works: $100 billion at 37%.
  assert.equal(taxComputationWorksheetTax(10_000_000_000_000, 'single'), usd('37,000,000,000') - usd('44,042.75'));
});
