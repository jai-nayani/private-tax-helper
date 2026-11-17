// @ts-check
/**
 * The verifier's hand-worked 2026 return, as code (T-VER-01). It turns one household into every
 * amount a correctly prepared 2026 federal return shows, AND the ordered list of steps with the
 * source and page of every rule, so that each worksheet is generated from the same steps that
 * produced the numbers.
 *
 * Independence (D-66): written only from the IRS documents in tests/sources/SOURCES.md. It does
 * not read or call the engine. Its second route is tests/reference/tax2026 (T-VER-02), which
 * build.mjs and check.mjs call and compare.
 *
 * Convention (D-97): the filer rounds every amount to whole dollars. A line that adds several
 * amounts adds them with their cents and rounds only the total (I1040-2025 p.23). All money is
 * integer cents; there is no floating-point arithmetic on money in this file.
 *
 * Source ids are those of tests/sources/SOURCES.md. "p.N" is the page named in that file.
 */
import fs from 'node:fs';

// ------------------------------------------------------------------------------------------
// Money helpers (integer cents)
// ------------------------------------------------------------------------------------------

/** Dollars (an integer number, or a decimal string such as "20000.40") to integer cents. */
export function cents(x) {
  if (typeof x === 'number') {
    if (!Number.isInteger(x)) throw new Error(`money must be an integer number of dollars or a string: ${x}`);
    return x * 100;
  }
  const m = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(x);
  if (!m) throw new Error(`bad money string: ${x}`);
  const v = Number(m[2]) * 100 + Number((m[3] ?? '').padEnd(2, '0'));
  return m[1] === '-' ? -v : v;
}

/** Round non-negative cents to a whole dollar, half up (I1040-2025 p.23: $1.39 -> $1, $2.50 -> $3). */
export function rd(c) {
  if (c < 0) throw new Error('rd() is for non-negative amounts');
  return Math.floor((c + 50) / 100) * 100;
}

/** Format cents as dollars: "$12,345" or "$12,345.50". */
export function fmt(c) {
  const neg = c < 0;
  const a = Math.abs(c);
  const d = Math.floor(a / 100);
  const k = a % 100;
  const s = String(d).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${neg ? '-' : ''}$${s}${k ? '.' + String(k).padStart(2, '0') : ''}`;
}

const sum = (a) => a.reduce((x, y) => x + y, 0);
/** pct% of an amount that is a whole number of dollars, exact in cents. */
const pctOf = (c, p) => {
  if (c % 100 !== 0) throw new Error('pctOf expects whole dollars');
  return (c / 100) * p; // dollars * p cents = exact cents
};

// ------------------------------------------------------------------------------------------
// 2026 constants, each with its source (page numbers as in SOURCES.md)
// ------------------------------------------------------------------------------------------

export const STATUS_LABEL = { single: 'Single', marriedFilingJointly: 'Married filing jointly', headOfHousehold: 'Head of household' };

/** Basic standard deduction. F1040-2026-DFT p.2 (PDF p.3) margin of line 12e; RP-2025-32 p.18 sec. 3.14(1). */
export const STD = { single: 1_610_000, marriedFilingJointly: 3_220_000, headOfHousehold: 2_415_000 };
/** Additional standard deduction per box (aged or blind): $1,650; $2,050 if unmarried. RP-2025-32 p.18 sec. 3.14(3). */
export const STD_ADD = { single: 205_000, marriedFilingJointly: 165_000, headOfHousehold: 205_000 };
/** Dependent: greater of $1,350 or $450 + earned income, not above the basic amount. RP-2025-32 p.18 sec. 3.14(2). */
export const DEP_MIN = 135_000;
export const DEP_PLUS = 45_000;

/** Tax Computation Worksheet rows [upTo, percent, subtract], upTo null = no limit. PUB1040-2026-DFT p.14-15 (PDF p.15-16). */
export const TCW = {
  single: [[10_570_000, 22, 528_800], [20_177_500, 24, 740_200], [25_622_500, 32, 2_354_400], [64_060_000, 35, 3_123_075], [null, 37, 4_404_275]],
  marriedFilingJointly: [[10_080_000, 12, 49_600], [21_140_000, 22, 1_057_600], [40_355_000, 24, 1_480_400], [51_245_000, 32, 4_708_800], [76_870_000, 35, 6_246_150], [null, 37, 7_783_550]],
  headOfHousehold: [[10_570_000, 22, 709_900], [20_175_000, 24, 921_300], [25_620_000, 32, 2_535_300], [64_060_000, 35, 3_303_900], [null, 37, 4_585_100]],
};
/** Section 1(j) rate schedules [over, base, percent]. RP-2025-32 pp.10-11 (Tables 3, 1, 2). Used as a cross-check of the worksheet. */
export const RATE = {
  single: [[0, 0, 10], [1_240_000, 124_000, 12], [5_040_000, 580_000, 22], [10_570_000, 1_796_600, 24], [20_177_500, 4_102_400, 32], [25_622_500, 5_844_800, 35], [64_060_000, 19_297_925, 37]],
  marriedFilingJointly: [[0, 0, 10], [2_480_000, 248_000, 12], [10_080_000, 1_160_000, 22], [21_140_000, 3_593_200, 24], [40_355_000, 8_204_800, 32], [51_245_000, 11_689_600, 35], [76_870_000, 20_658_350, 37]],
  headOfHousehold: [[0, 0, 10], [1_770_000, 177_000, 12], [6_745_000, 774_000, 22], [10_570_000, 1_615_500, 24], [20_175_000, 3_920_700, 32], [25_620_000, 5_663_100, 35], [64_060_000, 19_117_100, 37]],
};
/** Worksheet lines 6 and 13: maximum zero rate amount and maximum 15% rate amount. RP-2025-32 p.13 sec. 4.03. */
export const QD = {
  single: { zero: 4_945_000, fifteen: 54_550_000 },
  marriedFilingJointly: { zero: 9_890_000, fifteen: 61_370_000 },
  headOfHousehold: { zero: 6_620_000, fifteen: 57_960_000 },
};

/** Earned income credit (2026) completed phase-out amounts by number of qualifying children, [all other statuses, joint]. RP-2025-32 p.15 sec. 3.06(1). */
export const EIC_END = { 0: [1_954_000, 2_682_000], 1: [5_159_300, 5_886_300], 2: [5_862_900, 6_589_900], 3: [6_297_400, 7_024_400] };
/** Investment income limit for the earned income credit. RP-2025-32 p.15 sec. 3.06(2). */
export const EIC_INVEST = 1_220_000;

const table = JSON.parse(fs.readFileSync(new URL('../../../reference/tax2026/data/tax_table_2026_draft.json', import.meta.url), 'utf8'));
const COL = { single: 2, marriedFilingJointly: 3, headOfHousehold: 5 };

/** The printed Tax Table row (PUB1040-2026-DFT) for a taxable income in cents; the IRS prints the table in whole dollars. */
export function tableRow(tiCents, status) {
  if (tiCents < 0 || tiCents >= 10_000_000) throw new Error('Tax Table covers $0 up to $100,000');
  for (const r of table.rows) {
    if (tiCents >= r[0] * 100 && tiCents < r[1] * 100) {
      return { atLeast: r[0] * 100, butLess: r[1] * 100, tax: r[COL[status]] * 100, pdfPage: r[6] };
    }
  }
  throw new Error('no table row');
}

/** Tax Computation Worksheet (taxable income $100,000 or more), the filer rounding each product to a whole dollar. */
export function tcwTax(tiCents, status) {
  if (tiCents < 10_000_000) throw new Error('worksheet is for $100,000 or more');
  for (const [upTo, p, sub] of TCW[status]) {
    if (upTo === null || tiCents <= upTo) {
      const product = rd((tiCents * p) / 100);
      return { percent: p, product, subtract: sub, tax: product - sub, upTo };
    }
  }
  throw new Error('unreachable');
}

/** Section 1(j) schedule tax at a whole-dollar income, rounded to a whole dollar: a cross-check of the worksheet. */
export function rateTax(tiCents, status) {
  let row = RATE[status][0];
  for (const r of RATE[status]) if (tiCents > r[0]) row = r;
  const part = (tiCents - row[0]) * row[2]; // cents * percent
  return rd(row[1] + part / 100);
}

/** Tax on a whole-dollar taxable income: table below $100,000, worksheet at or above. Returns the figure and how it was found. */
export function ordinary(tiCents, status) {
  if (tiCents < 10_000_000) {
    const r = tableRow(tiCents, status);
    return { tax: r.tax, how: 'table', row: r };
  }
  const w = tcwTax(tiCents, status);
  return { tax: w.tax, how: 'worksheet', w, schedule: rateTax(tiCents, status) };
}

// ------------------------------------------------------------------------------------------
// Citations used in the steps (short; build.mjs also prints the quoted sentences for newLaw)
// ------------------------------------------------------------------------------------------

export const CITE = {
  round: 'I1040-2025 p.23 (rounding; 2026 wording unverified, D-97)',
  l1a: 'F1040-2026-DFT p.1 line 1a; W2-2026 box 1',
  l2b: 'F1040-2026-DFT p.1 line 2b; I1040-2025 p.25 "Line 2b"; F1099INT-2024 p.5 boxes 1 and 3',
  l2a: 'F1040-2026-DFT p.1 line 2a; I1040-2025 p.25 "Line 2a"; F1099INT-2024 p.5 box 8; F1099DIV-2024 p.5 box 12',
  l3: 'F1040-2026-DFT p.1 lines 3a, 3b; F1099DIV-2024 p.5 boxes 1a, 1b; I1040-2025 p.25',
  l7a: 'F1040-2026-DFT p.1 lines 7a, 7b; I1040-2025 p.31 "Line 7a" Exception 1; F1099DIV-2024 p.5 box 2a',
  l9: 'F1040-2026-DFT p.1 line 9',
  l11: 'F1040-2026-DFT p.1 lines 10, 11a; p.2 line 11b',
  std: 'F1040-2026-DFT p.2 line 12e margin; RP-2025-32 p.18 sec. 3.14(1), (3)',
  stdDep: 'I1040-2025 p.35 Standard Deduction Worksheet for Dependents; RP-2025-32 p.18 sec. 3.14(2), (3)',
  sch1a: 'SCH1A-2026-DFT p.2-4 (PDF)',
  l15: 'F1040-2026-DFT p.2 lines 12e-15',
  table: 'I1040-2025 p.36 (below $100,000 use the Tax Table); PUB1040-2026-DFT p.2-13 (printed row)',
  tcw: 'I1040-2025 p.36 ($100,000 or more: Tax Computation Worksheet); PUB1040-2026-DFT p.14-15 (worksheet); RP-2025-32 pp.10-11 (rate schedule check)',
  qdcg: 'I1040-2025 p.36 and p.38 (Qualified Dividends and Capital Gain Tax Worksheet); RP-2025-32 p.13 sec. 4.03 (lines 6, 13); 2026 layout DRAFT-BASED',
  s8812: 'SCH8812-2026 p.1-2; SCH8812-INSTR-2026-DFT p.2-9 (PDF)',
  l24: 'F1040-2026-DFT p.2 lines 16-24c',
  pay: 'F1040-2026-DFT p.2 lines 25a-33; I1040-2025 p.39 "Line 25a", "Line 25b"',
  s3a: 'F1040-2026-DFT p.2 line 32b; SCH3A-2026-DFT p.2 (PDF) line 8',
  res: 'F1040-2026-DFT p.2 lines 34, 37',
};

// ------------------------------------------------------------------------------------------
// The return
// ------------------------------------------------------------------------------------------

/**
 * @typedef {object} Person
 * @property {boolean} age65  born before January 2, 1962 (F1040-2026-DFT line 12d)
 * @property {boolean} blind
 * @property {boolean} dep    can be claimed on another person's return
 * @property {boolean} ssn    valid social security number
 */

/**
 * @param {any} h a household as written in spec.mjs (money already in cents)
 */
export function work(h) {
  const st = h.filingStatus;
  const joint = st === 'marriedFilingJointly';
  const steps = [];
  const add = (line, what, calc, value, cite) => steps.push({ line, what, calc, value, cite });
  const x = {}; // expected amounts, cents
  const L = {}; // named lines for the worksheet and the checks

  // --- Income -------------------------------------------------------------------------------
  const box1 = h.w2s.map((w) => w.box1Wages);
  const wagesExact = sum(box1);
  L.l1a = rd(wagesExact);
  add('1a (1z)', 'Total amount from Form(s) W-2, box 1', box1.length > 1 ? `${box1.map(fmt).join(' + ')} = ${fmt(wagesExact)}, rounded` : `${fmt(wagesExact)}${wagesExact % 100 ? ', rounded' : ''}`, L.l1a, `${CITE.l1a}; ${CITE.round}`);

  const intTaxableExact = sum(h.f1099Int.map((i) => i.box1Interest + (i.box3TreasuryInterest ?? 0)));
  L.l2b = rd(intTaxableExact);
  if (h.f1099Int.length) {
    const parts = h.f1099Int.flatMap((i) => [fmt(i.box1Interest), ...(i.box3TreasuryInterest ? [fmt(i.box3TreasuryInterest) + ' (box 3)'] : [])]);
    add('2b', 'Taxable interest: Form 1099-INT box 1 plus box 3', `${parts.join(' + ')} = ${fmt(intTaxableExact)}${intTaxableExact % 100 ? ', rounded' : ''}`, L.l2b, CITE.l2b);
  } else L.l2b = 0;

  const exemptExact = sum(h.f1099Int.map((i) => i.box8TaxExemptInterest ?? 0)) + sum(h.f1099Div.map((d) => d.box12ExemptInterestDividends ?? 0));
  L.l2a = rd(exemptExact);
  if (exemptExact) add('2a', 'Tax-exempt interest: 1099-INT box 8 plus 1099-DIV box 12 (not taxed; not in AGI)', `${fmt(exemptExact)}${exemptExact % 100 ? ', rounded' : ''}`, L.l2a, CITE.l2a);

  const ordExact = sum(h.f1099Div.map((d) => d.box1aOrdinary));
  const qdExact = sum(h.f1099Div.map((d) => d.box1bQualified));
  const cgdExact = sum(h.f1099Div.map((d) => d.box2aCapGainDistributions ?? 0));
  L.l3b = rd(ordExact);
  L.l3a = rd(qdExact);
  L.l7a = rd(cgdExact);
  if (h.f1099Div.length) {
    add('3b', 'Ordinary dividends: 1099-DIV box 1a (box 1b is part of 1a, not added again)', `${fmt(ordExact)}${ordExact % 100 ? ', rounded' : ''}`, L.l3b, CITE.l3);
    add('3a', 'Qualified dividends: 1099-DIV box 1b', `${fmt(qdExact)}${qdExact % 100 ? ', rounded' : ''}`, L.l3a, CITE.l3);
    if (cgdExact) add('7a', 'Capital gain distributions: 1099-DIV box 2a (no other capital gain or loss; box 7b "Schedule D not required" checked)', `${fmt(cgdExact)}${cgdExact % 100 ? ', rounded' : ''}`, L.l7a, CITE.l7a);
  }
  L.l9 = L.l1a + L.l2b + L.l3b + L.l7a;
  add('9', 'Total income = lines 1z + 2b + 3b + 7a (4b, 5b, 6b, 8 are zero)', `${fmt(L.l1a)} + ${fmt(L.l2b)} + ${fmt(L.l3b)} + ${fmt(L.l7a)}`, L.l9, CITE.l9);
  L.l10 = 0;
  L.l11 = L.l9 - L.l10;
  add('10, 11a, 11b', 'Adjustments to income 0; adjusted gross income', `${fmt(L.l9)} - ${fmt(L.l10)}`, L.l11, CITE.l11);

  // --- Standard deduction ---------------------------------------------------------------------
  const p = h.primary;
  const sp = h.spouse;
  const boxes = [p.age65OrOlder, p.blind, joint && sp?.age65OrOlder, joint && sp?.blind].filter(Boolean).length;
  let std;
  if (p.claimedOnAnotherReturn) {
    const earned = L.l1a; // earned income = Form 1040 line 1z (no other earned income here)
    const l2 = Math.max(DEP_MIN, earned + DEP_PLUS);
    const l3 = STD[st];
    const l4a = Math.min(l2, l3);
    const l4b = boxes * STD_ADD[st];
    std = l4a + l4b;
    add('12e', 'Standard deduction, someone can claim the filer as a dependent (worksheet line 2: greater of $1,350 or earned income + $450)', `line 2 = max(${fmt(DEP_MIN)}, ${fmt(earned)} + ${fmt(DEP_PLUS)}) = ${fmt(l2)}; line 3 = ${fmt(l3)}; line 4a = smaller = ${fmt(l4a)}; line 4b = ${boxes} x ${fmt(STD_ADD[st])} = ${fmt(l4b)}; line 4c = ${fmt(std)}`, std, CITE.stdDep);
    L.depLines = { l2, l3, l4a, l4b };
  } else {
    std = STD[st] + boxes * STD_ADD[st];
    add('12e', 'Standard deduction', `${fmt(STD[st])} basic (${STATUS_LABEL[st]})${boxes ? ` + ${boxes} x ${fmt(STD_ADD[st])} for age 65+ or blind boxes checked on line 12d` : ''}`, std, CITE.std);
  }
  L.l12e = std;
  L.boxes = boxes;

  // --- Schedule 1-A ---------------------------------------------------------------------------
  const magi = L.l11;
  const tp = sum(h.w2s.filter((w) => w.tipsQualify).flatMap((w) => w.box12.filter((b) => b.code === 'TP').map((b) => b.amount)));
  const tt = sum(h.w2s.filter((w) => w.overtimeQualifies).flatMap((w) => w.box12.filter((b) => b.code === 'TT').map((b) => b.amount)));
  let tips = 0, ot = 0, senior = 0;
  const phase = (thr) => {
    const diff = magi - thr;
    if (diff <= 0) return { diff, l13: 0, l14: 0 };
    const l13 = Math.floor(diff / 100_000);
    return { diff, l13, l14: l13 * 10_000 };
  };
  if (tp > 0) {
    const codes = h.w2s.filter((w) => w.tipsQualify).flatMap((w) => w.box14b ?? []);
    add('W-2 to Sch 1-A line 4', 'How the W-2 leads to the deductible tips: box 12 code TP is the total cash tips reported to the employer; box 14b must list a Treasury Tipped Occupation Code, and "000" would mean some tips were in a nonqualifying occupation', `box 12 code TP = ${fmt(tp)}; box 14b = ${codes.join(', ')} (a listed occupation, not 000), so the whole TP amount is qualified tips and goes in line 4a column (iii); Form 4137 is not filed, so column (iv) is $0 and column (v) is the larger, ${fmt(tp)}`, tp, 'IW2W3-2026 PDF p.23-24 (Code TP; Box 14b); SCH1A-2026-DFT p.2 (PDF) line 4; I1040-2025 p.103 (occupation codes)');
    const l9 = Math.min(tp, 2_500_000);
    const thr = joint ? 30_000_000 : 15_000_000;
    const ph = phase(thr);
    tips = Math.max(0, l9 - ph.l14);
    add('Sch 1-A 4-9', 'Qualified tips: W-2 box 12 code TP (line 4a col. iii; Form 4137 none), smaller of line 8 or $25,000', `${fmt(tp)} -> line 5 = line 8 = ${fmt(tp)}; line 9 = min(${fmt(tp)}, $25,000) = ${fmt(l9)}`, l9, `${CITE.sch1a}; IW2W3-2026 PDF p.23-24`);
    add('Sch 1-A 10-15', 'Phase-out: MAGI over $150,000 ($300,000 joint) cuts $100 for each $1,000 (rounded down)', `line 10 = ${fmt(magi)}; line 11 = ${fmt(thr)}; line 12 = ${fmt(Math.max(0, ph.diff))}; line 13 = ${ph.l13}; line 14 = ${fmt(ph.l14)}; line 15 = ${fmt(l9)} - ${fmt(ph.l14)}`, tips, CITE.sch1a);
    L.tips = { tp, l9, ...ph };
  }
  if (tt > 0) {
    add('W-2 to Sch 1-A line 16', 'How the W-2 leads to the deductible overtime: box 12 code TT is the total qualified overtime compensation, the "half" of time-and-a-half; it is already included in box 1', `box 12 code TT = ${fmt(tt)} goes in line 16 column (iii) (line 17 = line 20 = ${fmt(tt)}; no Form 1099-NEC or 1099-MISC, line 19 = $0)`, tt, 'IW2W3-2026 PDF p.23 (Code TT); SCH1A-2026-DFT p.3 (PDF) lines 16-20; I1040-2025 p.106');
    const cap = joint ? 2_500_000 : 1_250_000;
    const l21 = Math.min(tt, cap);
    const thr = joint ? 30_000_000 : 15_000_000;
    const ph = phase(thr);
    ot = Math.max(0, l21 - ph.l14);
    add('Sch 1-A 16-21', 'Qualified overtime: W-2 box 12 code TT (line 16 col. iii), smaller of line 20 or $12,500 ($25,000 joint)', `${fmt(tt)} -> line 20 = ${fmt(tt)}; line 21 = min(${fmt(tt)}, ${fmt(cap)}) = ${fmt(l21)}`, l21, `${CITE.sch1a}; IW2W3-2026 PDF p.23`);
    add('Sch 1-A 22-27', 'Phase-out: MAGI over $150,000 ($300,000 joint) cuts $100 for each $1,000 (rounded down)', `line 22 = ${fmt(magi)}; line 23 = ${fmt(thr)}; line 24 = ${fmt(Math.max(0, ph.diff))}; line 25 = ${ph.l13}; line 26 = ${fmt(ph.l14)}; line 27 = ${fmt(l21)} - ${fmt(ph.l14)}`, ot, CITE.sch1a);
    L.ot = { tt, l21, ...ph };
  }
  const eligP = p.age65OrOlder && p.hasValidSsn;
  const eligS = joint && sp.age65OrOlder && sp.hasValidSsn;
  if (eligP || eligS) {
    const thr = joint ? 15_000_000 : 7_500_000;
    const l39 = magi - thr;
    let l41;
    let l40 = 0;
    if (l39 <= 0) l41 = 600_000;
    else {
      l40 = rd(pctOf(l39, 6));
      l41 = Math.max(0, 600_000 - l40);
    }
    const l42a = eligP ? l41 : 0;
    const l42b = eligS ? l41 : 0;
    senior = l42a + l42b;
    add('Sch 1-A 37-43', 'Enhanced deduction for seniors: $6,000 per eligible person, less 6% of MAGI over $75,000 ($150,000 joint)', `line 37 = ${fmt(magi)}; line 38 = ${fmt(thr)}; line 39 = ${l39 <= 0 ? 'zero or less, so line 41 = $6,000' : fmt(l39)}; line 40 = 6% x line 39 = ${fmt(l40)}; line 41 = $6,000 - ${fmt(l40)} = ${fmt(l41)}; line 42a = ${fmt(l42a)}; line 42b = ${fmt(l42b)}; line 43 = ${fmt(senior)}`, senior, CITE.sch1a);
    L.senior = { l39, l40, l41, l42a, l42b };
  }
  L.l13a = tips + ot + senior; // Schedule 1-A line 44 (line 36, car loan interest, is zero)
  if (L.l13a) add('Sch 1-A 44, 1040 13a', 'Additional deductions = tips (line 15) + overtime (line 27) + car loan interest (line 36, none) + seniors (line 43)', `${fmt(tips)} + ${fmt(ot)} + $0 + ${fmt(senior)}`, L.l13a, CITE.sch1a);
  x.tipsDeduction = tips; x.overtimeDeduction = ot; x.seniorDeduction = senior;

  L.l14 = L.l12e + 0 + L.l13a + 0;
  L.l15 = Math.max(0, L.l11 - L.l14);
  add('14, 15', 'Total deductions (12e + 12f + 13a + 13b; 12f and 13b are zero) and taxable income = line 11b - line 14, not below zero', `${fmt(L.l12e)} + ${fmt(L.l13a)} = ${fmt(L.l14)}; ${fmt(L.l11)} - ${fmt(L.l14)}${L.l11 - L.l14 < 0 ? ' is below zero, so -0-' : ''}`, L.l15, CITE.l15);

  // --- Tax (line 16) ----------------------------------------------------------------------------
  const useQd = L.l3a > 0 || L.l7a > 0;
  if (!useQd) {
    const o = ordinary(L.l15, st);
    L.l16 = o.tax;
    L.taxHow = o;
    if (o.how === 'table') add('16', `Tax from the Tax Table, ${STATUS_LABEL[st]} column`, `row "at least ${fmt(o.row.atLeast)} but less than ${fmt(o.row.butLess)}" (PUB1040-2026-DFT p.${o.row.pdfPage - 1} printed) shows ${fmt(o.tax)}`, o.tax, CITE.table);
    else add('16', `Tax Computation Worksheet, ${STATUS_LABEL[st]}`, `${fmt(L.l15)} x ${o.w.percent}% = ${fmt(o.w.product)}; minus ${fmt(o.w.subtract)} = ${fmt(o.tax)}. Check, section 1(j) schedule: ${fmt(o.schedule)}`, o.tax, CITE.tcw);
  } else {
    const q = qdcg(L.l15, L.l3a, L.l7a, st);
    L.l16 = q.tax;
    L.qd = q;
    add('16', 'Qualified Dividends and Capital Gain Tax Worksheet (lines 1-25), because line 3a or line 7a is more than zero', q.lines.map((l) => `L${l[0]}=${fmt(l[1])}`).join(' '), q.tax, CITE.qdcg);
  }
  L.l17 = 0;
  L.l18 = L.l16 + L.l17;

  // --- Schedule 8812 ----------------------------------------------------------------------------
  const nChild = h.dependents.childTaxCreditChildren;
  const nOther = h.dependents.otherDependents;
  let ctc = 0, actc = 0;
  L.s8812 = null;
  if (nChild + nOther > 0) {
    const s = {};
    s.l1 = L.l11; s.l3 = s.l1; s.l4 = nChild;
    s.l5 = nChild * 220_000;
    s.l6 = nOther; s.l7 = nOther * 50_000; s.l8 = s.l5 + s.l7;
    s.l9 = joint ? 40_000_000 : 20_000_000;
    const over = Math.max(0, s.l3 - s.l9);
    s.l10 = over === 0 ? 0 : Math.ceil(over / 100_000) * 100_000;
    s.l11 = pctOf(s.l10, 5);
    s.l12 = s.l8 > s.l11 ? s.l8 - s.l11 : 0;
    s.l13 = L.l18; // Credit Limit Worksheet A: tax on line 18 less Schedule 3 credits (none) and line 4 (none)
    s.l14 = Math.min(s.l12, s.l13);
    ctc = s.l14;
    add('Sch 8812 1-14', 'Child tax credit and credit for other dependents (Part I)', `line 4 = ${nChild} x $2,200 = ${fmt(s.l5)}; line 6 = ${nOther} x $500 = ${fmt(s.l7)}; line 8 = ${fmt(s.l8)}; line 9 = ${fmt(s.l9)}; line 10 = ${fmt(s.l10)}; line 11 = ${fmt(s.l11)}; line 12 = ${fmt(s.l12)}; line 13 (Credit Limit Worksheet A, tax ${fmt(L.l18)}) = ${fmt(s.l13)}; line 14 = smaller of 12 or 13 = ${fmt(s.l14)}`, s.l14, `${CITE.s8812}`);
    // Part II-A / II-B
    if (nChild > 0 && s.l12 > s.l14) {
      s.l16a = s.l12 - s.l14;
      s.l16b = nChild * 170_000;
      s.l17 = Math.min(s.l16a, s.l16b);
      s.l18a = L.l1a; // earned income: Form 1040 line 1z (Earned Income Worksheet line 1a; no SE income, no combat pay)
      s.l19 = s.l18a > 250_000 ? s.l18a - 250_000 : 0;
      s.l20 = pctOf(s.l19, 15);
      let route;
      if (s.l16b < 510_000) {
        s.l27 = Math.min(s.l17, s.l20);
        route = `line 16b is under $5,100, so skip Part II-B: line 27 = smaller of line 17 (${fmt(s.l17)}) or line 20 (${fmt(s.l20)})`;
      } else if (s.l20 >= s.l17) {
        s.l27 = s.l17;
        route = `line 16b is $5,100 or more and line 20 is equal to or more than line 17, so skip Part II-B: line 27 = line 17`;
      } else {
        s.l21 = rd(sum(h.w2s.map((w) => w.box4SsWithheld + w.box6MedicareWithheld)));
        s.l22 = 0;
        s.l23 = s.l21 + s.l22;
        s.l24 = 0; // EIC (line 27a) and Schedule 3 line 11: both zero for this household
        s.l25 = Math.max(0, s.l23 - s.l24);
        s.l26 = Math.max(s.l20, s.l25);
        s.l27 = Math.min(s.l17, s.l26);
        route = `line 16b is $5,100 or more and line 20 (${fmt(s.l20)}) is less than line 17 (${fmt(s.l17)}), so Part II-B: line 21 = ${fmt(s.l21)}; line 23 = ${fmt(s.l23)}; line 24 = $0; line 25 = ${fmt(s.l25)}; line 26 = larger of 20 or 25 = ${fmt(s.l26)}; line 27 = smaller of 17 or 26`;
        s.partIIB = true;
      }
      actc = s.l27;
      add('Sch 8812 16a-27', 'Additional child tax credit (Parts II-A, II-B, II-C)', `line 16a = ${fmt(s.l12)} - ${fmt(s.l14)} = ${fmt(s.l16a)}; line 16b = ${nChild} x $1,700 = ${fmt(s.l16b)}; line 17 = ${fmt(s.l17)}; line 18a earned income = ${fmt(s.l18a)}; line 19 = ${fmt(s.l19)}; line 20 = 15% = ${fmt(s.l20)}; ${route}`, actc, CITE.s8812);
    }
    L.s8812 = s;
  }
  L.l19 = ctc;
  L.l21 = ctc; // line 20 (Schedule 3, line 8) is zero
  L.l22 = Math.max(0, L.l18 - L.l21);
  L.l23 = 0;
  L.l24a = L.l22 + L.l23;
  L.l24b = 0;
  L.l24c = L.l24a + L.l24b;
  add('16-24c', 'Tax 16 + Schedule 2 line 3 (0) = 18; minus credits (line 19; line 20 is zero) = 22; plus other taxes (0) = 24a, the total tax; line 24b (Form 1062, farmland sale deferral) is zero, so 24c = 24a', `${fmt(L.l18)} - ${fmt(L.l21)} = ${fmt(L.l22)}`, L.l24c, CITE.l24);

  // --- Payments ---------------------------------------------------------------------------------
  L.l25a = rd(sum(h.w2s.map((w) => w.box2FederalWithheld)));
  L.l25b = rd(sum(h.f1099Int.map((i) => i.box4FederalWithheld ?? 0)) + sum(h.f1099Div.map((d) => d.box4FederalWithheld ?? 0)));
  L.l25d = L.l25a + L.l25b + 0;
  add('25a, 25b, 25d', 'Federal income tax withheld: W-2 box 2 (25a); 1099-INT and 1099-DIV box 4 (25b); other forms 0', `${fmt(sum(h.w2s.map((w) => w.box2FederalWithheld)))}${sum(h.w2s.map((w) => w.box2FederalWithheld)) % 100 ? ' rounded' : ''} (25a) + ${fmt(L.l25b)} (25b) = ${fmt(L.l25d)}`, L.l25d, CITE.pay);
  L.l27a = 0; // earned income credit: the household is not eligible (see the statement)
  L.l32a = L.l27a + actc + 0 + 0 + 0;
  L.l32b = 0; // Schedule 3-A line 8: U.S. citizens, so -0-
  L.l32c = L.l32a - L.l32b;
  L.l33 = L.l25d + 0 + L.l32c;
  add('27a-33', 'Refundable credits: EIC 0 (not eligible), additional child tax credit (line 28), others 0; Schedule 3-A amount (line 32b) 0 for U.S. citizens; total payments = 25d + 26 (0) + 32c', `${fmt(L.l25d)} + ${fmt(L.l32c)}`, L.l33, `${CITE.pay}; ${CITE.s3a}`);
  L.l34 = Math.max(0, L.l33 - L.l24c);
  L.l37 = Math.max(0, L.l24c - L.l33);
  add('34 / 37', 'If line 33 is more than line 24c, the difference is overpaid (line 34, refunded); otherwise line 24c - line 33 is the amount owed (line 37)', `${fmt(L.l33)} - ${fmt(L.l24c)} = ${fmt(L.l33 - L.l24c)}`, L.l34 > 0 ? L.l34 : L.l37, CITE.res);

  // --- Expected, in the card's names --------------------------------------------------------------
  Object.assign(x, {
    wages: L.l1a, taxableInterest: L.l2b, taxExemptInterest: L.l2a, ordinaryDividends: L.l3b, qualifiedDividends: L.l3a,
    capitalGainDistributions: L.l7a, totalIncome: L.l9, adjustments: L.l10, agi: L.l11, standardDeduction: L.l12e,
    totalDeductions: L.l14, taxableIncome: L.l15, taxBeforeCredits: L.l16, nonrefundableChildAndDependentCredits: ctc,
    totalTax: L.l24c, withholdingW2: L.l25a, withholding1099: L.l25b, additionalChildTaxCredit: actc, totalPayments: L.l33,
    refund: L.l34, amountOwed: L.l37,
  });
  return { x, L, steps };
}

// ------------------------------------------------------------------------------------------
// Qualified Dividends and Capital Gain Tax Worksheet (lines 1-25), whole-dollar filer.
// Layout: I1040-2025 p.38 (final 2025); amounts of lines 6 and 13: RP-2025-32 p.13 (2026).
// ------------------------------------------------------------------------------------------
export function qdcg(ti, qd, cgd, st) {
  const t = QD[st];
  const l = {};
  l[1] = ti; l[2] = qd; l[3] = cgd; l[4] = l[2] + l[3];
  l[5] = Math.max(0, l[1] - l[4]);
  l[6] = t.zero; l[7] = Math.min(l[1], l[6]); l[8] = Math.min(l[5], l[7]); l[9] = l[7] - l[8];
  l[10] = Math.min(l[1], l[4]); l[11] = l[9]; l[12] = l[10] - l[11];
  l[13] = t.fifteen; l[14] = Math.min(l[1], l[13]); l[15] = l[5] + l[9]; l[16] = Math.max(0, l[14] - l[15]);
  l[17] = Math.min(l[12], l[16]); l[18] = rd(pctOf(l[17], 15)); l[19] = l[9] + l[17]; l[20] = l[10] - l[19];
  l[21] = rd(pctOf(l[20], 20));
  l[22] = ordinary(l[5], st).tax; l[23] = l[18] + l[21] + l[22]; l[24] = ordinary(l[1], st).tax; l[25] = Math.min(l[23], l[24]);
  return { tax: l[25], lines: Object.entries(l).map(([k, v]) => [Number(k), v]), l };
}

// ------------------------------------------------------------------------------------------
// The filer who does not round at all (D-97 allows it; fixtures keep it only as an alternative)
// ------------------------------------------------------------------------------------------
export function noRounding(h) {
  const st = h.filingStatus;
  const wages = sum(h.w2s.map((w) => w.box1Wages));
  const interest = sum(h.f1099Int.map((i) => i.box1Interest + (i.box3TreasuryInterest ?? 0)));
  const ord = sum(h.f1099Div.map((d) => d.box1aOrdinary));
  const agi = wages + interest + ord;
  const std = STD[st] + 0; // the alternatives are only built for households without age or blindness boxes
  const ti = Math.max(0, agi - std);
  let tax;
  if (ti < 10_000_000) tax = tableRow(ti, st).tax;
  else throw new Error('noRounding alternative is built for the Tax Table range only');
  const pay = sum(h.w2s.map((w) => w.box2FederalWithheld)) + sum(h.f1099Int.map((i) => i.box4FederalWithheld ?? 0)) + sum(h.f1099Div.map((d) => d.box4FederalWithheld ?? 0));
  return { wages, agi, taxableIncome: ti, taxBeforeCredits: tax, totalTax: tax, totalPayments: pay, refund: Math.max(0, pay - tax), amountOwed: Math.max(0, tax - pay) };
}

// ------------------------------------------------------------------------------------------
// Earned income credit: why the household is not eligible (one line per worksheet)
// ------------------------------------------------------------------------------------------
export function eicReason(h, L) {
  const st = h.filingStatus;
  const joint = st === 'marriedFilingJointly';
  const n = Math.min(3, h.dependents.childTaxCreditChildren);
  const invest = L.l2a + L.l2b + L.l3b + L.l7a;
  const earned = L.l1a;
  const end = EIC_END[n][joint ? 1 : 0];
  const greater = Math.max(L.l11, earned);
  if (invest > EIC_INVEST) {
    return { eligible: false, test: 'investmentIncome', value: invest, limit: EIC_INVEST,
      text: `Not eligible for the earned income credit: investment income (lines 2a + 2b + 3b + 7a = ${fmt(invest)}) is more than the $12,200 limit (I1040-2025 p.40 "Investment Income" Step 2, 2025 limit $11,950; RP-2025-32 p.15 sec. 3.06(2), 2026 limit $12,200).` };
  }
  if (n === 0 && h.primary.claimedOnAnotherReturn) {
    return { eligible: false, test: 'claimedAsDependent', value: 1, limit: 0,
      text: 'Not eligible for the earned income credit: the filer can be claimed as a dependent on someone else\'s return (I1040-2025 p.42 "Filers Without a Qualifying Child" question 6: "Yes. STOP You can\'t take the credit").' };
  }
  if (greater >= end) {
    return { eligible: false, test: 'incomeAtOrAboveLimit', value: greater, limit: end,
      text: `Not eligible for the earned income credit: the larger of AGI (${fmt(L.l11)}) and earned income (${fmt(earned)}) is ${fmt(greater)}, at or above the 2026 completed phase-out amount of ${fmt(end)} for ${joint ? 'married filing jointly' : 'all other filing statuses'} with ${n === 3 ? 'three or more' : n} qualifying ${n === 1 ? 'child' : 'children'} (RP-2025-32 p.15 sec. 3.06(1)); the credit is zero there.` };
  }
  if (n === 0 && !joint && h.primary.age65OrOlder) {
    return { eligible: false, test: 'ageOver64', value: 1, limit: 0,
      text: 'Not eligible for the earned income credit: no qualifying child, and the filer is 65 or older; the filer must be "at least age 25 but under age 65" (I1040-2025 p.41 "Filers Without a Qualifying Child" question 2; statute and wording unchanged for 2026, 2026 text unverified).' };
  }
  return { eligible: true, text: 'UNRESOLVED: the household could be eligible for the earned income credit' };
}
