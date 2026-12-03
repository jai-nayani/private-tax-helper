// T-INT-07: seeded random numbers and the documents' values. Integer arithmetic only.
// Default seed 20261202. All amounts in integer cents.

/** Mulberry32: 32-bit integer generator with Math.imul and >>> 0. Returns uint32. */
export class Rng {
  constructor(seed = 20261202) {
    this.state = seed >>> 0;
  }

  /** Next uint32 in [0, 2^32-1]. */
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 0x21f0aaad);
    t = (t ^ (t >>> 15)) >>> 0;
    t = Math.imul(t, 0x735a2d97);
    t = (t ^ (t >>> 15)) >>> 0;
    return t;
  }

  /** Integer in [min, max] inclusive. */
  int(min, max) {
    const u = this.next();
    const range = max - min + 1;
    return min + (u % range);
  }

  /** Boolean with given probability (numerator/denominator). */
  bool(numerator, denominator) {
    return (this.next() % denominator) < numerator;
  }

  /** Pick one element from an array. */
  pick(arr) {
    return arr[this.int(0, arr.length - 1)];
  }

  /** Shuffle array in place (Fisher-Yates). */
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
}

/** Round half up to the nearest cent. Input and output are integer cents. */
export function roundHalfUp(cents) {
  return cents;
}

/** 6.2% of an integer-cents amount, rounded half up. */
export function pct6_2(cents) {
  // 6.2% = 62/1000. Multiply by 62, divide by 1000, round half up.
  // (cents * 62 + 500) / 1000
  return Math.floor((cents * 62 + 500) / 1000);
}

/** 1.45% of an integer-cents amount, rounded half up. */
export function pct1_45(cents) {
  // 1.45% = 145/10000. Multiply by 145, divide by 10000, round half up.
  // (cents * 145 + 5000) / 10000
  return Math.floor((cents * 145 + 5000) / 10000);
}

/** Whole percent of an integer-cents amount, rounded half up. pct is 5..20. */
export function wholePct(cents, pct) {
  // pct% = pct/100. (cents * pct + 50) / 100
  return Math.floor((cents * pct + 50) / 100);
}

/** Format cents as dollars with two decimals, no grouping. */
export function formatCents(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const cent = abs % 100;
  return `${sign}${dollars}.${cent.toString().padStart(2, '0')}`;
}

/** Format cents with comma grouping. */
export function formatCentsComma(cents) {
  const s = formatCents(cents);
  const parts = s.split('.');
  const withComma = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${withComma}.${parts[1]}`;
}

/** Format cents with dollar sign and comma grouping. */
export function formatCentsDollarComma(cents) {
  return `$${formatCentsComma(cents)}`;
}

/** SSN masked: "XXX-XX-" + 4 digits. */
export function fakeSsn(rng) {
  return `XXX-XX-${rng.int(1000, 9999)}`;
}

/** EIN/payer TIN: "00-00000" + 2 digits. */
export function fakeEin(rng) {
  return `00-00000${rng.int(10, 99)}`;
}

/** Account: "TEST-" + 6 digits. */
export function fakeAccount(rng) {
  return `TEST-${rng.int(100000, 999999)}`;
}

/** Fake employer/payer name with SAMPLE or TEST. */
export function fakeOrgName(rng, kind) {
  const prefixes = ['SAMPLE', 'TEST'];
  const middles = ['WIDGET', 'ALPHA', 'BETA', 'GAMMA', 'DELTA', 'OMEGA', 'SIGMA', 'ZETA'];
  const suffixes = ['CO', 'INC', 'LLC', 'CORP', 'GROUP', 'PARTNERS', 'ASSOCIATES'];
  const prefix = rng.pick(prefixes);
  const middle = rng.pick(middles);
  const suffix = rng.pick(suffixes);
  const num = rng.int(1, 99).toString().padStart(2, '0');
  return `${prefix} ${middle} ${suffix} ${kind.toUpperCase()} ${num}`;
}

/** Fake address. */
export function fakeAddress(rng) {
  const num = rng.int(100, 9999);
  const streets = ['TEST STREET', 'SAMPLE AVENUE', 'FAKE ROAD', 'MOCK BOULEVARD', 'DUMMY LANE', 'SYNTHETIC DRIVE'];
  const towns = ['SAMPLETOWN', 'TESTVILLE', 'FAKE CITY', 'MOCKTON', 'DUMMYBURG', 'SYNTHETIC SPRINGS'];
  const states = ['ZZ', 'YY', 'XX', 'WW', 'VV', 'UU'];
  const zip = rng.int(10000, 99999).toString().padStart(5, '0');
  return `${num} ${rng.pick(streets)}, ${rng.pick(towns)} ${rng.pick(states)} ${zip}`;
}

/** Box 12 codes allowed in the synthetic documents (class I per SCOPE_2026_CHECKED.md). */
export const BOX12_CODES = ['C', 'D', 'E', 'AA', 'BB', 'DD', 'J'];

/** Build a single W-2 document's values. */
export function buildW2(rng, index) {
  // box1Wages: 18,000.00 to 150,000.00
  const box1 = rng.int(1800000, 15000000);

  // box2: whole percent 5..20 of box 1
  const pct = rng.int(5, 20);
  const box2 = wholePct(box1, pct);

  // box12: 0..3 entries, codes from BOX12_CODES, no repeats, amounts 100.00..10,000.00
  const numBox12 = rng.int(0, 3);
  const codes = rng.shuffle([...BOX12_CODES]).slice(0, numBox12);
  const box12 = codes.map((code) => ({
    code,
    amount: rng.int(10000, 1000000), // 100.00 to 10,000.00
  }));

  // box3 = box5 = box1 + (code D or E amount if present)
  let deferral = 0;
  for (const entry of box12) {
    if (entry.code === 'D' || entry.code === 'E') {
      deferral += entry.amount;
    }
  }
  let box3 = box1 + deferral;
  let box5 = box1 + deferral;

  // Cap box 3 + box 7 <= 184,500.00 (18,450,000 cents); box 7 stays blank (0)
  // Cap box 5 <= 200,000.00 (20,000,000 cents)
  if (box3 > 18450000) box3 = 18450000;
  if (box5 > 20000000) box5 = 20000000;

  // box4 = 6.2% of box3
  const box4 = pct6_2(box3);

  // box6 = 1.45% of box5
  const box6 = pct1_45(box5);

  // box13: retirementPlan true when D, E, AA, BB present
  const hasDeferral = box12.some((e) => ['D', 'E', 'AA', 'BB'].includes(e.code));
  const box13 = {
    statutoryEmployee: false,
    retirementPlan: hasDeferral,
    thirdPartySickPay: false,
  };

  // Optional boxes: box10 on at least 2 docs, box11 on at least 1
  // We'll use index to ensure coverage: first two get box10, first gets box11
  const box10 = (index < 2) ? rng.int(10000, 500000) : undefined; // 100.00 to 5,000.00
  const box11 = (index === 0) ? rng.int(10000, 500000) : undefined;

  // box7 and box8 stay blank (their codes are refused, D-45)
  const box7 = undefined;
  const box8 = undefined;

  // box14b stays blank (D-45)

  return {
    box1Wages: box1,
    box2FederalWithheld: box2,
    box3SsWages: box3,
    box4SsWithheld: box4,
    box5MedicareWages: box5,
    box6MedicareWithheld: box6,
    box7SsTips: box7,
    box8AllocatedTips: box8,
    box10DependentCare: box10,
    box11Nonqualified: box11,
    box12,
    box13,
    box14b: undefined,
    employerName: fakeOrgName(rng, 'w2'),
  };
}

/** Build a single 1099-INT document's values. */
export function build1099Int(rng, index) {
  // box1Interest: 1.00 to 4,000.00
  const box1 = rng.int(100, 400000);

  // box3TreasuryInterest, box4FederalWithheld, box8TaxExemptInterest each on at least one
  // Use index to ensure coverage: first gets box3, second gets box4, third gets box8
  const box3 = (index === 0) ? rng.int(100, 200000) : undefined;
  const box4 = (index === 1) ? rng.int(100, 50000) : undefined;
  const box8 = (index === 2) ? rng.int(100, 200000) : undefined;

  // Others blank
  const box2 = undefined;
  const box5 = undefined;
  const box6 = undefined;
  const box9 = undefined;
  const box10 = undefined;
  const box11 = undefined;
  const box12 = undefined;
  const box13 = undefined;

  return {
    box1Interest: box1,
    box2EarlyWithdrawalPenalty: box2,
    box3TreasuryInterest: box3,
    box4FederalWithheld: box4,
    box5InvestmentExpenses: box5,
    box6ForeignTax: box6,
    box8TaxExemptInterest: box8,
    box9PrivateActivityBond: box9,
    box10MarketDiscount: box10,
    box11BondPremium: box11,
    box12TreasuryBondPremium: box12,
    box13TaxExemptBondPremium: box13,
    payerName: fakeOrgName(rng, 'int'),
  };
}

/** Build a single 1099-DIV document's values. */
export function build1099Div(rng, index) {
  // box1aOrdinary: 5.00 to 6,000.00
  const box1a = rng.int(500, 600000);

  // box1bQualified <= box1a
  const box1b = rng.int(0, box1a);

  // box2a, box4, box5, box7, box12 each on at least one
  const box2a = (index === 0) ? rng.int(100, 200000) : undefined;
  const box4 = (index === 1) ? rng.int(100, 50000) : undefined;
  const box5 = (index === 2) ? rng.int(100, 200000) : undefined;
  const box7 = (index === 3) ? rng.int(100, 50000) : undefined;
  const box12 = (index === 4) ? rng.int(100, 200000) : undefined;

  // Others blank
  const box2b = undefined;
  const box2c = undefined;
  const box2d = undefined;
  const box2e = undefined;
  const box2f = undefined;
  const box3 = undefined;
  const box6 = undefined;
  const box9 = undefined;
  const box10 = undefined;
  const box13 = undefined;

  return {
    box1aOrdinary: box1a,
    box1bQualified: box1b,
    box2aCapGainDistributions: box2a,
    box2bUnrecapturedSection1250Gain: box2b,
    box2cSection1202Gain: box2c,
    box2dCollectiblesGain: box2d,
    box2eSection897OrdinaryDividends: box2e,
    box2fSection897CapitalGain: box2f,
    box3Nondividend: box3,
    box4FederalWithheld: box4,
    box5Section199A: box5,
    box6InvestmentExpenses: box6,
    box7ForeignTax: box7,
    box9CashLiquidation: box9,
    box10NoncashLiquidation: box10,
    box12ExemptInterestDividends: box12,
    box13PrivateActivityBond: box13,
    payerName: fakeOrgName(rng, 'div'),
  };
}

/** All document types built from a seed. Returns an array of document objects with id, type, layout, values. */
export function buildDocuments(seed = 20261202) {
  const rng = new Rng(seed);
  const docs = [];

  // 12 W-2: 4 each in w2-grid, w2-four-up, w2-list
  const w2Layouts = ['w2-grid', 'w2-four-up', 'w2-list'];
  for (const layout of w2Layouts) {
    for (let i = 0; i < 4; i++) {
      const idx = docs.filter((d) => d.type === 'W-2').length;
      docs.push({
        id: `w2-${layout.replace('w2-', '')}-${(i + 1).toString().padStart(2, '0')}`,
        type: 'W-2',
        layout,
        values: buildW2(rng, idx),
      });
    }
  }

  // 5 1099-INT: at least 2 each in int-grid, int-statement
  const intLayouts = ['int-grid', 'int-grid', 'int-statement', 'int-statement', 'int-statement'];
  for (let i = 0; i < 5; i++) {
    docs.push({
      id: `int-${intLayouts[i]}-${(i + 1).toString().padStart(2, '0')}`,
      type: '1099-INT',
      layout: intLayouts[i],
      values: build1099Int(rng, i),
    });
  }

  // 5 1099-DIV: at least 2 each in div-grid, div-statement
  const divLayouts = ['div-grid', 'div-grid', 'div-statement', 'div-statement', 'div-statement'];
  for (let i = 0; i < 5; i++) {
    docs.push({
      id: `div-${divLayouts[i]}-${(i + 1).toString().padStart(2, '0')}`,
      type: '1099-DIV',
      layout: divLayouts[i],
      values: build1099Div(rng, i),
    });
  }

  // 2 consolidated: 1099-INT page 1, 1099-DIV page 2
  for (let i = 0; i < 2; i++) {
    docs.push({
      id: `consolidated-${(i + 1).toString().padStart(2, '0')}`,
      type: 'consolidated',
      layout: 'consolidated',
      values: {
        int: build1099Int(rng, 5 + i),
        div: build1099Div(rng, 5 + i),
      },
    });
  }

  return docs;
}
