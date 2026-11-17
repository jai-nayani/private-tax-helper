// @ts-check
/**
 * Independent federal income tax function: Tax Table, Tax Computation Worksheet, and the
 * Qualified Dividends and Capital Gain Tax Worksheet. Tax year 2026 (draft-based), with
 * tax year 2025 (final) kept alongside so the construction rule can be checked against a
 * final published table.
 *
 * Written only from IRS primary sources listed in tests/sources/SOURCES.md. It shares
 * nothing with the engine. No dependencies. All money is integer cents; there is no
 * floating-point arithmetic on money anywhere in this file.
 *
 * Source ids and pages used in the comments below (full list: tests/sources/SOURCES.md):
 *   RP-2025-32        Rev. Proc. 2025-32 (2026 inflation adjustments), final.
 *   RP-2024-40        Rev. Proc. 2024-40 (2025 inflation adjustments), final.
 *   PUB1040-2026-DFT  Publication 1040 (2026) "Tax and Earned Income Credit Tables", DRAFT.
 *                     Page "p.N" is the printed page; the PDF page is N + 1.
 *   I1040-2025        Instructions for Form 1040 (2025), final, Feb 25, 2026. Printed page
 *                     and PDF page are the same.
 *   PUB550-2025       Publication 550 (2025), final.
 *
 * Rules implemented (each is also listed, with its source, in README.md):
 *   R1  Below $100,000 of taxable income the Tax Table is used; at or above, the Tax
 *       Computation Worksheet. I1040-2025 p.36; PUB1040-2026-DFT p.13 and p.14.
 *   R2  The Tax Table has narrow rows at the bottom ($0-5, 5-15, 15-25, 25-50), then rows
 *       $25 wide up to $3,000, then rows $50 wide up to $100,000. "At least" is inclusive,
 *       "but less than" is exclusive. PUB1040-2026-DFT pp.2-13; I1040-2025 pp.68-79.
 *   R3  The tax shown for a row is the tax from the section 1 rate table at the MIDPOINT
 *       of the row, rounded half-up to a whole dollar. No IRS document fetched states
 *       this sentence. It is the rule that reproduces all 2,062 rows x 4 columns of the
 *       2026 draft table and of the 2025 final table (tests prove it). 26 U.S.C. 3(a)(1)
 *       (USC26-S3) says only that table amounts are "computed on the basis of the rates
 *       prescribed by section 1".
 *   R4  Round to whole dollars: drop under 50 cents, raise 50 to 99 cents to the next
 *       dollar ($1.39 becomes $1; $2.50 becomes $3). I1040-2025 p.23.
 *   R5  Qualified Dividends and Capital Gain Tax Worksheet, lines 1 to 25, as printed in
 *       I1040-2025 p.38 (final 2025). The 2026 instructions are not published, so the 2026
 *       worksheet is the 2025 layout with the 2026 amounts for lines 6 and 13 taken from
 *       RP-2025-32 p.13 (DRAFT-BASED).
 */

/** @typedef {'single' | 'marriedFilingJointly' | 'headOfHousehold'} FilingStatus */
/**
 * @typedef {object} Options
 * @property {2025 | 2026} [year] Tax year. Default 2026.
 * @property {'none' | 'dollars'} [rounding] 'none' (default) uses amounts exactly as given.
 *   'dollars' first rounds every input amount to whole dollars and rounds every amount
 *   computed on a worksheet line to whole dollars (rule R4), as a filer who chooses to
 *   round does. The Tax Table result is always a whole-dollar amount, as printed.
 */
/**
 * @typedef {object} QdcgtInput
 * @property {number} taxableIncomeCents Form 1040 line 15. Worksheet line 1.
 * @property {number} qualifiedDividendsCents Form 1040 line 3a. Worksheet line 2.
 * @property {number} capitalGainDistributionsCents Form 1040 line 7a when Schedule D is
 *   not filed (the "No" branch of worksheet line 3). Schedule D is not covered.
 * @property {FilingStatus} status
 */
/**
 * @typedef {object} QdcgtResult
 * @property {number} tax Worksheet line 25 (the amount for Form 1040 line 16), in cents.
 * @property {Record<string, number>} lines Value of every worksheet line, keys line1 to
 *   line25, in cents.
 */

/** Most the functions accept: $100 billion. Keeps every product below 2^53. */
export const MAX_CENTS = 10_000_000_000_000;

/** The Tax Table is used below this amount; the worksheet from this amount up. R1.
 *  I1040-2025 p.36 ("less than $100,000 ... Tax Table"); PUB1040-2026-DFT p.13, p.14. */
export const TABLE_LIMIT_CENTS = 10_000_000;

/** Filing statuses covered (decision D-44). The contract's FilingStatus strings. */
export const FILING_STATUSES = Object.freeze(['single', 'marriedFilingJointly', 'headOfHousehold']);

/**
 * Rate tables, section 1(j). Each row is [overCents, baseCents, percent]: for taxable
 * income x above `over` (up to the next row's `over`), tax = base + percent% of (x - over).
 * The first row is "10% of the taxable income" (over 0, base 0).
 * @typedef {[number, number, number]} RateRow
 */

/**
 * Tax Computation Worksheet rows. [upperCents | null, percent, subtractionCents]. A row
 * applies when taxable income is at or below its upper limit (null = no limit); rows are in
 * order and the first row starts at $100,000. Tax = income x percent - subtraction.
 * @typedef {[number | null, number, number]} WorksheetRow
 */

/**
 * @typedef {object} YearParams
 * @property {string} label
 * @property {Record<FilingStatus, RateRow[]>} brackets
 * @property {Record<FilingStatus, WorksheetRow[]>} worksheet
 * @property {Record<FilingStatus, { zeroMaxCents: number, fifteenMaxCents: number }>} qdcg
 */

/** @type {Record<2025 | 2026, YearParams>} */
export const YEAR_PARAMS = Object.freeze({
  2026: {
    label: '2026 (rates final; Tax Table and worksheet DRAFT)',
    brackets: {
      // RP-2025-32 p.11, Table 3, section 1(j)(2)(C), unmarried individuals.
      single: [
        [0, 0, 10],
        [1_240_000, 124_000, 12], // over $12,400: $1,240 plus 12%
        [5_040_000, 580_000, 22], // over $50,400: $5,800 plus 22%
        [10_570_000, 1_796_600, 24], // over $105,700: $17,966 plus 24%
        [20_177_500, 4_102_400, 32], // over $201,775: $41,024 plus 32%
        [25_622_500, 5_844_800, 35], // over $256,225: $58,448 plus 35%
        [64_060_000, 19_297_925, 37], // over $640,600: $192,979.25 plus 37%
      ],
      // RP-2025-32 p.10, Table 1, section 1(j)(2)(A), married filing jointly.
      marriedFilingJointly: [
        [0, 0, 10],
        [2_480_000, 248_000, 12], // over $24,800: $2,480 plus 12%
        [10_080_000, 1_160_000, 22], // over $100,800: $11,600 plus 22%
        [21_140_000, 3_593_200, 24], // over $211,400: $35,932 plus 24%
        [40_355_000, 8_204_800, 32], // over $403,550: $82,048 plus 32%
        [51_245_000, 11_689_600, 35], // over $512,450: $116,896 plus 35%
        [76_870_000, 20_658_350, 37], // over $768,700: $206,583.50 plus 37%
      ],
      // RP-2025-32 pp.10-11, Table 2, section 1(j)(2)(B), heads of households.
      headOfHousehold: [
        [0, 0, 10],
        [1_770_000, 177_000, 12], // over $17,700: $1,770 plus 12%
        [6_745_000, 774_000, 22], // over $67,450: $7,740 plus 22%
        [10_570_000, 1_615_500, 24], // over $105,700: $16,155 plus 24%
        [20_175_000, 3_920_700, 32], // over $201,750: $39,207 plus 32%
        [25_620_000, 5_663_100, 35], // over $256,200: $56,631 plus 35%
        [64_060_000, 19_117_100, 37], // over $640,600: $191,171 plus 37%
      ],
    },
    worksheet: {
      // PUB1040-2026-DFT p.14 (pdf 15), 2026 Tax Computation Worksheet, Section A, Single.
      single: [
        [10_570_000, 22, 528_800], // at least $100,000 but not over $105,700: x 22% - $5,288.00
        [20_177_500, 24, 740_200], // over $105,700 but not over $201,775: x 24% - $7,402.00
        [25_622_500, 32, 2_354_400], // over $201,775 but not over $256,225: x 32% - $23,544.00
        [64_060_000, 35, 3_123_075], // over $256,225 but not over $640,600: x 35% - $31,230.75
        [null, 37, 4_404_275], // over $640,600: x 37% - $44,042.75
      ],
      // PUB1040-2026-DFT p.14 (pdf 15), Section B, Married filing jointly.
      marriedFilingJointly: [
        [10_080_000, 12, 49_600], // at least $100,000 but not over $100,800: x 12% - $496.00
        [21_140_000, 22, 1_057_600], // over $100,800 but not over $211,400: x 22% - $10,576.00
        [40_355_000, 24, 1_480_400], // over $211,400 but not over $403,550: x 24% - $14,804.00
        [51_245_000, 32, 4_708_800], // over $403,550 but not over $512,450: x 32% - $47,088.00
        [76_870_000, 35, 6_246_150], // over $512,450 but not over $768,700: x 35% - $62,461.50
        [null, 37, 7_783_550], // over $768,700: x 37% - $77,835.50
      ],
      // PUB1040-2026-DFT p.15 (pdf 16), Section D, Head of household.
      headOfHousehold: [
        [10_570_000, 22, 709_900], // at least $100,000 but not over $105,700: x 22% - $7,099.00
        [20_175_000, 24, 921_300], // over $105,700 but not over $201,750: x 24% - $9,213.00
        [25_620_000, 32, 2_535_300], // over $201,750 but not over $256,200: x 32% - $25,353.00
        [64_060_000, 35, 3_303_900], // over $256,200 but not over $640,600: x 35% - $33,039.00
        [null, 37, 4_585_100], // over $640,600: x 37% - $45,851.00
      ],
    },
    // RP-2025-32 p.13, section 4.03 "Maximum Capital Gains Rate": maximum zero rate amount
    // and maximum 15% rate amount. They are the amounts for worksheet lines 6 and 13
    // (mapping checked for 2025 below). Single = "All Other Individuals".
    qdcg: {
      single: { zeroMaxCents: 4_945_000, fifteenMaxCents: 54_550_000 }, // $49,450 / $545,500
      marriedFilingJointly: { zeroMaxCents: 9_890_000, fifteenMaxCents: 61_370_000 }, // $98,900 / $613,700
      headOfHousehold: { zeroMaxCents: 6_620_000, fifteenMaxCents: 57_960_000 }, // $66,200 / $579,600
    },
  },
  2025: {
    label: '2025 (final)',
    brackets: {
      // RP-2024-40 p.6, Table 3, unmarried individuals.
      single: [
        [0, 0, 10],
        [1_192_500, 119_250, 12], // over $11,925: $1,192.50 plus 12%
        [4_847_500, 557_850, 22], // over $48,475: $5,578.50 plus 22%
        [10_335_000, 1_765_100, 24], // over $103,350: $17,651 plus 24%
        [19_730_000, 4_019_900, 32], // over $197,300: $40,199 plus 32%
        [25_052_500, 5_723_100, 35], // over $250,525: $57,231 plus 35%
        [62_635_000, 18_876_975, 37], // over $626,350: $188,769.75 plus 37%
      ],
      // RP-2024-40 p.5, Table 1, married filing jointly.
      marriedFilingJointly: [
        [0, 0, 10],
        [2_385_000, 238_500, 12], // over $23,850: $2,385 plus 12%
        [9_695_000, 1_115_700, 22], // over $96,950: $11,157 plus 22%
        [20_670_000, 3_530_200, 24], // over $206,700: $35,302 plus 24%
        [39_460_000, 8_039_800, 32], // over $394,600: $80,398 plus 32%
        [50_105_000, 11_446_200, 35], // over $501,050: $114,462 plus 35%
        [75_160_000, 20_215_450, 37], // over $751,600: $202,154.50 plus 37%
      ],
      // RP-2024-40 p.5, Table 2, heads of households.
      headOfHousehold: [
        [0, 0, 10],
        [1_700_000, 170_000, 12], // over $17,000: $1,700 plus 12%
        [6_485_000, 744_200, 22], // over $64,850: $7,442 plus 22%
        [10_335_000, 1_591_200, 24], // over $103,350: $15,912 plus 24%
        [19_730_000, 3_846_000, 32], // over $197,300: $38,460 plus 32%
        [25_050_000, 5_548_400, 35], // over $250,500: $55,484 plus 35%
        [62_635_000, 18_703_150, 37], // over $626,350: $187,031.50 plus 37%
      ],
    },
    worksheet: {
      // I1040-2025 p.80, 2025 Tax Computation Worksheet, Section A, Single.
      single: [
        [10_335_000, 22, 508_600], // at least $100,000 but not over $103,350: x 22% - $5,086.00
        [19_730_000, 24, 715_300], // over $103,350 but not over $197,300: x 24% - $7,153.00
        [25_052_500, 32, 2_293_700], // over $197,300 but not over $250,525: x 32% - $22,937.00
        [62_635_000, 35, 3_045_275], // over $250,525 but not over $626,350: x 35% - $30,452.75
        [null, 37, 4_297_975], // over $626,350: x 37% - $42,979.75
      ],
      // I1040-2025 p.80, Section B, Married filing jointly.
      marriedFilingJointly: [
        [20_670_000, 22, 1_017_200], // at least $100,000 but not over $206,700: x 22% - $10,172.00
        [39_460_000, 24, 1_430_600], // over $206,700 but not over $394,600: x 24% - $14,306.00
        [50_105_000, 32, 4_587_400], // over $394,600 but not over $501,050: x 32% - $45,874.00
        [75_160_000, 35, 6_090_550], // over $501,050 but not over $751,600: x 35% - $60,905.50
        [null, 37, 7_593_750], // over $751,600: x 37% - $75,937.50
      ],
      // I1040-2025 p.80, Section D, Head of household.
      headOfHousehold: [
        [10_335_000, 22, 682_500], // at least $100,000 but not over $103,350: x 22% - $6,825.00
        [19_730_000, 24, 889_200], // over $103,350 but not over $197,300: x 24% - $8,892.00
        [25_050_000, 32, 2_467_600], // over $197,300 but not over $250,500: x 32% - $24,676.00
        [62_635_000, 35, 3_219_100], // over $250,500 but not over $626,350: x 35% - $32,191.00
        [null, 37, 4_471_800], // over $626,350: x 37% - $44,718.00
      ],
    },
    // I1040-2025 p.38, Qualified Dividends and Capital Gain Tax Worksheet, lines 6 and 13.
    // Same amounts: RP-2024-40 p.7 section 2.03; PUB550-2025 p.103 Table 4-4.
    qdcg: {
      single: { zeroMaxCents: 4_835_000, fifteenMaxCents: 53_340_000 }, // $48,350 / $533,400
      marriedFilingJointly: { zeroMaxCents: 9_670_000, fifteenMaxCents: 60_005_000 }, // $96,700 / $600,050
      headOfHousehold: { zeroMaxCents: 6_475_000, fifteenMaxCents: 56_670_000 }, // $64,750 / $566,700
    },
  },
});

// ---------------------------------------------------------------------------------------
// Integer helpers
// ---------------------------------------------------------------------------------------

/** Floor of a / b for integers a >= 0, b > 0, with no floating-point division. */
function divFloor(a, b) {
  return (a - (a % b)) / b;
}

/**
 * Round a non-negative amount of cents to a whole dollar, half up (rule R4).
 * I1040-2025 p.23: "drop amounts under 50 cents and increase amounts from 50 to 99 cents
 * to the next dollar. For example, $1.39 becomes $1 and $2.50 becomes $3."
 * @param {number} cents
 * @returns {number} cents, a multiple of 100
 */
export function roundToWholeDollarCents(cents) {
  checkCents('cents', cents);
  return divFloor(cents + 50, 100) * 100;
}

/** @param {string} name @param {unknown} v */
function checkCents(name, v) {
  if (typeof v !== 'number' || !Number.isSafeInteger(v)) {
    throw new TypeError(`${name} must be an integer number of cents`);
  }
  if (v < 0) throw new RangeError(`${name} must not be negative`);
  if (v > MAX_CENTS) throw new RangeError(`${name} is above the supported limit of ${MAX_CENTS} cents`);
}

/** @param {Options} options */
function yearParams(options) {
  const year = options.year === undefined ? 2026 : options.year;
  const p = YEAR_PARAMS[/** @type {2025 | 2026} */ (year)];
  if (!p) throw new RangeError(`tax year ${year} is not supported (2025 and 2026 only)`);
  return p;
}

/** @param {Options} options */
function roundingMode(options) {
  const r = options.rounding === undefined ? 'none' : options.rounding;
  if (r !== 'none' && r !== 'dollars') throw new RangeError(`rounding must be 'none' or 'dollars'`);
  return r;
}

/** @param {string} status */
function checkStatus(status) {
  if (!FILING_STATUSES.includes(/** @type {FilingStatus} */ (status))) {
    throw new RangeError(
      `filing status ${JSON.stringify(status)} is not covered; ` +
        `v1 covers single, marriedFilingJointly, headOfHousehold only (decision D-44)`,
    );
  }
  return /** @type {FilingStatus} */ (status);
}

/** Validate an amount, and round it to whole dollars first when rounding is 'dollars'. */
function prepare(name, v, options) {
  checkCents(name, v);
  return roundingMode(options) === 'dollars' ? roundToWholeDollarCents(v) : v;
}

// ---------------------------------------------------------------------------------------
// Tax Table
// ---------------------------------------------------------------------------------------

/**
 * The Tax Table row (band) that contains a taxable income, as [atLeastCents, butLessThanCents].
 * Rule R2. Narrow rows at the bottom: $0-5, $5-15, $15-25 (PUB1040-2026-DFT p.2: rows "0 5",
 * "5 15", "15 25"); then $25 wide from $25 (first row "25 50") up to $3,000; then $50 wide
 * from $3,000 (first row "3,000 3,050") up to $100,000 (last row "99,950 100,000",
 * PUB1040-2026-DFT p.13). Same row structure in I1040-2025 pp.68-79.
 * @param {number} taxableIncomeCents at least 0 and below $100,000
 * @returns {[number, number]}
 */
export function taxTableBand(taxableIncomeCents) {
  const x = taxableIncomeCents;
  if (x < 500) return [0, 500]; // row "0 5": PUB1040-2026-DFT p.2; I1040-2025 p.68
  if (x < 1_500) return [500, 1_500]; // row "5 15": same pages
  if (x < 2_500) return [1_500, 2_500]; // row "15 25": same pages
  if (x < 300_000) {
    // From $25 (row "25 50") to $3,000 the rows are $25 wide (2_500 cents): PUB1040-2026-DFT p.2.
    const low = 2_500 + divFloor(x - 2_500, 2_500) * 2_500;
    return [low, low + 2_500];
  }
  // From $3,000 (row "3,000 3,050") to $100,000 the rows are $50 wide (5_000 cents):
  // PUB1040-2026-DFT p.3 to p.13; I1040-2025 pp.69-79.
  const low = 300_000 + divFloor(x - 300_000, 5_000) * 5_000;
  return [low, low + 5_000];
}

/**
 * The tax from the rate table, at income `midCents`, rounded half up to a whole dollar.
 * tax$ = (base + pct% x (mid - over)); computed as an exact integer ratio then rounded.
 * @param {RateRow[]} brackets
 * @param {number} midCents
 * @returns {number} cents (multiple of 100)
 */
function scheduleTaxToWholeDollar(brackets, midCents) {
  let row = brackets[0];
  for (const r of brackets) {
    if (midCents > r[0]) row = r;
  }
  const [over, base, pct] = row;
  // Tax in dollars = (base_c * 100 + pct * (mid_c - over_c)) / 10000. Half up to a dollar (R3, R4:
  // the +5_000 is half of 10_000; I1040-2025 p.23).
  const numerator = base * 100 + pct * (midCents - over);
  return divFloor(numerator + 5_000, 10_000) * 100;
}

/**
 * The tax a person reads from the Tax Table for a taxable income. Rule R3.
 * Throws if the amount is outside the table: negative, or $100,000 or more.
 * @param {number} taxableIncomeCents Form 1040 line 15, in cents.
 * @param {FilingStatus} status
 * @param {Options} [options]
 * @returns {number} tax in cents (a whole-dollar amount, as printed in the table)
 */
export function taxTableTax(taxableIncomeCents, status, options = {}) {
  const p = yearParams(options);
  const st = checkStatus(status);
  const x = prepare('taxableIncomeCents', taxableIncomeCents, options);
  if (x >= TABLE_LIMIT_CENTS) {
    throw new RangeError('taxable income of $100,000 or more is outside the Tax Table; use the Tax Computation Worksheet');
  }
  const [low, high] = taxTableBand(x);
  const mid = (low + high) / 2; // low and high are multiples of 500, so this is an integer
  return scheduleTaxToWholeDollar(p.brackets[st], mid);
}

// ---------------------------------------------------------------------------------------
// Tax Computation Worksheet
// ---------------------------------------------------------------------------------------

/**
 * Tax Computation Worksheet - Line 16, for taxable income of $100,000 or more.
 * Row: pick the first row whose upper limit is not below the income. Column (c) = (a) x (b),
 * tax = (c) - (d). Throws below $100,000 (the worksheet's first row is "At least $100,000").
 * With rounding 'none' the result is exact to the cent (half-up at the cent if the income
 * itself has cents; the IRS states no rule for that case). With rounding 'dollars' the
 * income and the result are whole dollars (rule R4).
 * @param {number} taxableIncomeCents
 * @param {FilingStatus} status
 * @param {Options} [options]
 * @returns {number} tax in cents
 */
export function taxComputationWorksheetTax(taxableIncomeCents, status, options = {}) {
  const p = yearParams(options);
  const st = checkStatus(status);
  const mode = roundingMode(options);
  const x = prepare('taxableIncomeCents', taxableIncomeCents, options);
  if (x < TABLE_LIMIT_CENTS) {
    throw new RangeError('taxable income below $100,000 is outside the Tax Computation Worksheet; use the Tax Table');
  }
  let row = p.worksheet[st][p.worksheet[st].length - 1];
  for (const r of p.worksheet[st]) {
    if (r[0] === null || x <= r[0]) {
      row = r;
      break;
    }
  }
  const [, pct, subtractionCents] = row;
  // Tax in cents = x * pct / 100 - subtraction. Work in hundredths of a cent so it is exact.
  const hundredthsOfCent = x * pct - subtractionCents * 100;
  return mode === 'dollars'
    ? divFloor(hundredthsOfCent + 5_000, 10_000) * 100
    : divFloor(hundredthsOfCent + 50, 100);
}

/**
 * The tax on a taxable income, choosing between the Tax Table and the Tax Computation
 * Worksheet as the instructions direct (rule R1): Tax Table below $100,000, worksheet at or
 * above. With rounding 'dollars' the choice is made on the rounded income.
 * @param {number} taxableIncomeCents
 * @param {FilingStatus} status
 * @param {Options} [options]
 * @returns {number} tax in cents
 */
export function ordinaryTax(taxableIncomeCents, status, options = {}) {
  const x = prepare('taxableIncomeCents', taxableIncomeCents, options);
  return x < TABLE_LIMIT_CENTS
    ? taxTableTax(x, status, options)
    : taxComputationWorksheetTax(x, status, options);
}

// ---------------------------------------------------------------------------------------
// Qualified Dividends and Capital Gain Tax Worksheet
// ---------------------------------------------------------------------------------------

/**
 * pct% of an amount, rounded half up: to a whole dollar when rounding is 'dollars', else to
 * the cent. Used for worksheet lines 18 and 21 (x 15%, x 20%).
 */
function percentOf(cents, pct, mode) {
  const hundredthsOfCent = cents * pct;
  return mode === 'dollars'
    ? divFloor(hundredthsOfCent + 5_000, 10_000) * 100
    : divFloor(hundredthsOfCent + 50, 100);
}

/**
 * Qualified Dividends and Capital Gain Tax Worksheet - Line 16 (the case with no Schedule D
 * and no Form 2555). One named step per worksheet line; line numbers are the worksheet's.
 * Layout: I1040-2025 p.38 (final 2025). For 2026 only lines 6 and 13 change, to the amounts
 * in RP-2025-32 p.13; the 2026 worksheet itself is not published (DRAFT-BASED).
 * @param {QdcgtInput} input
 * @param {Options} [options]
 * @returns {QdcgtResult}
 */
export function qualifiedDividendsTax(input, options = {}) {
  const p = yearParams(options);
  const status = checkStatus(input.status);
  const mode = roundingMode(options);
  const t = p.qdcg[status];

  // Line 1: taxable income (Form 1040 line 15).
  const line1 = prepare('taxableIncomeCents', input.taxableIncomeCents, options);
  // Line 2: qualified dividends (Form 1040 line 3a).
  const line2 = prepare('qualifiedDividendsCents', input.qualifiedDividendsCents, options);
  // Line 3: not filing Schedule D, so the amount from Form 1040 line 7a.
  const line3 = prepare('capitalGainDistributionsCents', input.capitalGainDistributionsCents, options);
  // Line 4: add lines 2 and 3.
  const line4 = line2 + line3;
  // Line 5: subtract line 4 from line 1; if zero or less, -0-.
  const line5 = Math.max(0, line1 - line4);
  // Line 6: $48,350 (2025) single or MFS, $96,700 MFJ, $64,750 HOH. 2026: RP-2025-32 p.13.
  const line6 = t.zeroMaxCents;
  // Line 7: smaller of line 1 or line 6.
  const line7 = Math.min(line1, line6);
  // Line 8: smaller of line 5 or line 7.
  const line8 = Math.min(line5, line7);
  // Line 9: subtract line 8 from line 7. This amount is taxed at 0%.
  const line9 = line7 - line8;
  // Line 10: smaller of line 1 or line 4.
  const line10 = Math.min(line1, line4);
  // Line 11: the amount from line 9.
  const line11 = line9;
  // Line 12: subtract line 11 from line 10.
  const line12 = line10 - line11;
  // Line 13: $533,400 (2025) single, $300,000 MFS, $600,050 MFJ, $566,700 HOH. 2026: RP-2025-32 p.13.
  const line13 = t.fifteenMaxCents;
  // Line 14: smaller of line 1 or line 13.
  const line14 = Math.min(line1, line13);
  // Line 15: add lines 5 and 9.
  const line15 = line5 + line9;
  // Line 16: subtract line 15 from line 14; if zero or less, -0-.
  const line16 = Math.max(0, line14 - line15);
  // Line 17: smaller of line 12 or line 16.
  const line17 = Math.min(line12, line16);
  // Line 18: multiply line 17 by 15% (0.15). I1040-2025 p.38.
  const line18 = percentOf(line17, 15, mode);
  // Line 19: add lines 9 and 17.
  const line19 = line9 + line17;
  // Line 20: subtract line 19 from line 10.
  const line20 = line10 - line19;
  // Line 21: multiply line 20 by 20% (0.20). I1040-2025 p.38.
  const line21 = percentOf(line20, 20, mode);
  // Line 22: tax on the amount on line 5: Tax Table if under $100,000, else the worksheet.
  const line22 = ordinaryTax(line5, status, options);
  // Line 23: add lines 18, 21 and 22.
  const line23 = line18 + line21 + line22;
  // Line 24: tax on the amount on line 1, the same way.
  const line24 = ordinaryTax(line1, status, options);
  // Line 25: tax on all taxable income: smaller of line 23 or line 24 (Form 1040 line 16).
  const line25 = Math.min(line23, line24);

  return {
    tax: line25,
    lines: {
      line1, line2, line3, line4, line5, line6, line7, line8, line9, line10,
      line11, line12, line13, line14, line15, line16, line17, line18, line19, line20,
      line21, line22, line23, line24, line25,
    },
  };
}
