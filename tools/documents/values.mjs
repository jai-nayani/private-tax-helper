// T-INT-07: seeded random numbers and the documents' values. Every amount is integer cents;
// every percentage of an amount is computed with BigInt. The values are synthetic conventions,
// except where a row of docs/RESEARCH/SCOPE_2026_CHECKED.md is cited.
import { HELD_OUT_LAYOUTS, TRAIN_LAYOUTS } from './split.mjs';

export const DEFAULT_SEED = 20261202;

/** mulberry32: a seeded 32-bit generator using integer operations only. */
export class Rng {
  constructor(seed = DEFAULT_SEED) {
    this.state = seed >>> 0;
  }

  /** The next uint32. */
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  /** An integer in [min, max]. */
  int(min, max) {
    return min + (this.next() % (max - min + 1));
  }

  pick(items) {
    return items[this.int(0, items.length - 1)];
  }

  /** A shuffled copy (Fisher-Yates). */
  shuffle(items) {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
}

/** numerator/denominator of an amount in cents, rounded half up to the cent. */
function share(cents, numerator, denominator) {
  return Number((BigInt(cents) * BigInt(numerator) * 2n + BigInt(denominator)) / (2n * BigInt(denominator)));
}

/** 6.2% of an amount, rounded half up to the cent (SCOPE_2026_CHECKED.md row W2-4). */
export const pct6_2 = (cents) => share(cents, 62, 1000);

/** 1.45% of an amount, rounded half up to the cent (row W2-6). */
export const pct1_45 = (cents) => share(cents, 145, 10000);

/** A whole percent of an amount, rounded half up to the cent. */
export const wholePct = (cents, percent) => share(cents, percent, 100);

/** "52340.17" */
export function formatCents(cents) {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new Error(`not an amount in cents: ${cents}`);
  const cent = cents % 100;
  return `${(cents - cent) / 100}.${String(cent).padStart(2, '0')}`;
}

/** "52,340.17" */
export function formatCentsComma(cents) {
  const [whole, cent] = formatCents(cents).split('.');
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cent}`;
}

/** "$52,340.17" */
export const formatCentsDollarComma = (cents) => `$${formatCentsComma(cents)}`;

/** The three amount styles; a document prints every amount in one of them. */
export const AMOUNT_FORMATS = Object.freeze([formatCentsComma, formatCents, formatCentsDollarComma]);

/** Box 12 codes the documents use: all class I in SCOPE_2026_CHECKED.md. */
export const BOX12_CODES = Object.freeze(['C', 'D', 'E', 'AA', 'BB', 'DD', 'J']);

/** Codes whose presence checks box 13 "Retirement plan" in these documents. */
const RETIREMENT_CODES = new Set(['D', 'E', 'AA', 'BB']);

/** A fake organisation name containing SAMPLE or TEST, e.g. "SAMPLE WIDGET CO 03". */
function orgName(rng) {
  const first = rng.pick(['SAMPLE', 'TEST']);
  const middle = rng.pick(['WIDGET', 'ANVIL', 'LANTERN', 'PEBBLE', 'MAPLE', 'HARBOR', 'COMET', 'FERN']);
  const last = rng.pick(['CO', 'INC', 'LLC', 'CORP', 'GROUP', 'TRUST', 'BANK', 'FUNDS']);
  return `${first} ${middle} ${last} ${String(rng.int(1, 99)).padStart(2, '0')}`;
}

/** W-2 values, without id, owner and provenance. `options` says which optional boxes print. */
function w2Values(rng, options) {
  const box1Wages = rng.int(1_800_000, 15_000_000);
  const box2FederalWithheld = wholePct(box1Wages, rng.int(5, 20));
  const codes = rng.shuffle(BOX12_CODES).slice(0, rng.int(0, 3));
  const box12 = codes.map((code) => ({ code, amount: rng.int(10_000, 1_000_000) }));
  // Boxes 3 and 5 are box 1 plus the elective deferrals (a synthetic convention). With box 1 at
  // most 150,000.00 and two codes of at most 10,000.00 each they stay under the 184,500.00 wage
  // base (row W2-3) and the 200,000.00 of row W2-5; box 7 stays blank.
  const deferrals = box12.filter((e) => e.code === 'D' || e.code === 'E').reduce((sum, e) => sum + e.amount, 0);
  const box3SsWages = box1Wages + deferrals;
  const box5MedicareWages = box1Wages + deferrals;
  const values = {
    employerName: orgName(rng),
    box1Wages,
    box2FederalWithheld,
    box3SsWages,
    box4SsWithheld: pct6_2(box3SsWages),
    box5MedicareWages,
    box6MedicareWithheld: pct1_45(box5MedicareWages),
  };
  if (options.box10) values.box10DependentCare = rng.int(10_000, 500_000);
  if (options.box11) values.box11Nonqualified = rng.int(10_000, 500_000);
  values.box12 = box12;
  values.box13 = {
    statutoryEmployee: false,
    retirementPlan: box12.some((e) => RETIREMENT_CODES.has(e.code)),
    thirdPartySickPay: false,
  };
  return values;
}

/** 1099-INT values. `options` names the optional boxes that print. */
function intValues(rng, options) {
  const values = { payerName: orgName(rng), box1Interest: rng.int(100, 400_000) };
  if (options.has('box3')) values.box3TreasuryInterest = rng.int(100, 200_000);
  if (options.has('box4')) values.box4FederalWithheld = rng.int(100, 50_000);
  if (options.has('box8')) values.box8TaxExemptInterest = rng.int(100, 200_000);
  return values;
}

/** 1099-DIV values; box 1b never exceeds box 1a (row DIV-1b). */
function divValues(rng, options) {
  const box1aOrdinary = rng.int(500, 600_000);
  const values = { payerName: orgName(rng), box1aOrdinary, box1bQualified: rng.int(0, box1aOrdinary) };
  if (options.has('box2a')) values.box2aCapGainDistributions = rng.int(100, 200_000);
  if (options.has('box4')) values.box4FederalWithheld = rng.int(100, 50_000);
  if (options.has('box5')) values.box5Section199A = rng.int(100, 200_000);
  if (options.has('box7')) values.box7ForeignTax = rng.int(100, 50_000);
  if (options.has('box12')) values.box12ExemptInterestDividends = rng.int(100, 200_000);
  return values;
}

/** Ids count from 01 within each layout: "w2-grid-01", "int-statement-02", "consolidated-01". */
function withIds(docs) {
  const counts = new Map();
  return docs.map((doc) => {
    const n = (counts.get(doc.layout) ?? 0) + 1;
    counts.set(doc.layout, n);
    return { id: `${doc.layout}-${String(n).padStart(2, '0')}`, ...doc };
  });
}

/**
 * The 24 source documents' values: 12 W-2 (4 per layout), 5 1099-INT, 5 1099-DIV and 2
 * consolidated statements, each { id, layout, forms: [{ form, values }] }.
 */
export function buildValues(seed = DEFAULT_SEED) {
  const rng = new Rng(seed);
  const docs = [];
  // Optional boxes, spread so each W-2 layout prints box 10 once and box 11 once.
  for (const layout of ['w2-grid', 'w2-four-up', 'w2-list']) {
    for (let i = 0; i < 4; i++) {
      const values = w2Values(rng, { box10: i === 1, box11: i === 2 });
      docs.push({ layout, forms: [{ form: 'W-2', values }] });
    }
  }
  const intPlan = [
    ['int-grid', ['box3', 'box8']],
    ['int-grid', ['box4']],
    ['int-statement', ['box8']],
    ['int-statement', ['box3']],
    ['int-statement', ['box4']],
  ];
  for (const [layout, boxes] of intPlan) docs.push({ layout, forms: [{ form: '1099-INT', values: intValues(rng, new Set(boxes)) }] });
  const divPlan = [
    ['div-grid', ['box2a', 'box5']],
    ['div-grid', ['box4', 'box7']],
    ['div-statement', ['box12']],
    ['div-statement', ['box2a', 'box7']],
    ['div-statement', ['box4', 'box5', 'box12']],
  ];
  for (const [layout, boxes] of divPlan) docs.push({ layout, forms: [{ form: '1099-DIV', values: divValues(rng, new Set(boxes)) }] });
  const consolidatedPlan = [
    [['box4'], ['box2a', 'box5']],
    [['box8'], ['box4', 'box7']],
  ];
  for (const [intBoxes, divBoxes] of consolidatedPlan) {
    const int = intValues(rng, new Set(intBoxes));
    // One broker issues both forms.
    const div = { ...divValues(rng, new Set(divBoxes)), payerName: int.payerName };
    docs.push({ layout: 'consolidated', forms: [{ form: '1099-INT', values: int }, { form: '1099-DIV', values: div }] });
  }
  return withIds(docs);
}

export function layoutsForSplit(split) {
  if (split === 'train') return TRAIN_LAYOUTS;
  if (split === 'validation') return [...TRAIN_LAYOUTS, ...HELD_OUT_LAYOUTS];
  throw new Error('TRAIN_SPLIT: --split must be train or validation');
}

export function checkTrainingSize(seed, count) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || seed === DEFAULT_SEED) {
    throw new Error('TRAIN_SEED: --seed must be an unsigned 32-bit integer different from the gate seed');
  }
  if (!Number.isInteger(count) || count < 1 || count > 5000) {
    throw new Error('TRAIN_COUNT: --count must be an integer from 1 to 5000');
  }
}

/** One independently drawn choice for each optional box; Box 12 keeps its existing generator. */
export function buildTrainingValues({ seed, count, split }) {
  checkTrainingSize(seed, count);
  const layouts = layoutsForSplit(split);
  const rng = new Rng(seed);
  const selected = (boxes) => new Set(boxes.filter(() => rng.int(1, 100) <= 35));
  const int = () => intValues(rng, selected(['box3', 'box4', 'box8']));
  const div = () => divValues(rng, selected(['box2a', 'box4', 'box5', 'box7', 'box12']));
  const docs = Array.from({ length: count }, () => {
    const layout = rng.pick(layouts);
    if (layout.startsWith('w2-')) {
      const boxes = selected(['box10', 'box11']);
      const values = w2Values(rng, { box10: boxes.has('box10'), box11: boxes.has('box11') });
      return { layout, forms: [{ form: 'W-2', values }] };
    }
    if (layout.startsWith('int-')) return { layout, forms: [{ form: '1099-INT', values: int() }] };
    if (layout.startsWith('div-')) return { layout, forms: [{ form: '1099-DIV', values: div() }] };
    const interest = int();
    const dividends = { ...div(), payerName: interest.payerName };
    return { layout, forms: [{ form: '1099-INT', values: interest }, { form: '1099-DIV', values: dividends }] };
  });
  return withIds(docs);
}
