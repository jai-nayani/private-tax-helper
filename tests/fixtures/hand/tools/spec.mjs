// @ts-check
/**
 * The 68 synthetic households of T-VER-01, as short definitions. build.mjs turns each into
 * Hnn.json and Hnn.worksheet.md using rules.mjs. Everything here is invented: no real person,
 * employer, payer, number or document. Amounts are dollars (an integer, or a string with cents).
 *
 * Each household targets one thing the card's coverage list asks for (rows A to G). Where a
 * taxable income is a target ("ti"), build.mjs fails if the worked return does not land on it.
 */
import { cents } from './rules.mjs';

const pers = (o = {}) => {
  const p = { age65OrOlder: !!o.age65, blind: !!o.blind, claimedOnAnotherReturn: !!o.dep, hasValidSsn: true };
  if (o.age65) p.seniorDeductionEligible = true;
  return p;
};

/** Half-up at the cent, integer arithmetic. */
const pc = (c, num, den) => Math.floor((c * num + den / 2) / den);

/** One Form W-2. box 1 = wages (includes tips and overtime pay); defer = box 12 code D (pre-tax 401(k)), which is in boxes 3 and 5 but not box 1. */
function w2(n, owner, o) {
  const box1 = cents(o.wages);
  const defer = o.defer ? cents(o.defer) : 0;
  const tp = o.tp ? cents(o.tp) : 0;
  const tt = o.tt ? cents(o.tt) : 0;
  const gross = box1 + defer;
  const box3 = gross - tp; // box 3 excludes the tips shown in box 7; box 5 includes them
  const r = {
    id: `w2-${n}`, owner, box1Wages: box1, box2FederalWithheld: cents(o.withheld ?? 0),
    box3SsWages: box3, box4SsWithheld: pc(box3 + tp, 62, 1000), box5MedicareWages: gross, box6MedicareWithheld: pc(gross, 145, 10000),
  };
  if (tp) r.box7SsTips = tp;
  r.box12 = [...(defer ? [{ code: 'D', amount: defer }] : []), ...(tp ? [{ code: 'TP', amount: tp }] : []), ...(tt ? [{ code: 'TT', amount: tt }] : [])];
  r.box13 = { statutoryEmployee: false, retirementPlan: defer > 0, thirdPartySickPay: false };
  if (o.b14b) r.box14b = o.b14b;
  if (tp) r.tipsQualify = true;
  if (tt) r.overtimeQualifies = true;
  return r;
}
const int = (n, owner, o) => ({
  id: `int-${n}`, owner, box1Interest: cents(o.b1 ?? 0),
  ...(o.b3 ? { box3TreasuryInterest: cents(o.b3) } : {}), ...(o.b4 ? { box4FederalWithheld: cents(o.b4) } : {}), ...(o.b8 ? { box8TaxExemptInterest: cents(o.b8) } : {}),
});
const div = (n, owner, o) => ({
  id: `div-${n}`, owner, box1aOrdinary: cents(o.a), box1bQualified: cents(o.q ?? 0),
  ...(o.cg ? { box2aCapGainDistributions: cents(o.cg) } : {}), ...(o.b4 ? { box4FederalWithheld: cents(o.b4) } : {}), ...(o.ex ? { box12ExemptInterestDividends: cents(o.ex) } : {}),
});

const FS = { s: 'single', j: 'marriedFilingJointly', h: 'headOfHousehold' };

/**
 * @param {string} id
 * @param {string} title
 * @param {any} o
 */
function F(id, title, o) {
  const input = {
    schemaVersion: 1, taxYear: 2026, filingStatus: FS[o.f],
    primary: pers(o.p), ...(o.f === 'j' ? { spouse: pers(o.s) } : {}),
    dependents: { childTaxCreditChildren: o.ctc ?? 0, otherDependents: o.odc ?? 0 },
    w2s: (o.w2 ?? []), f1099Int: o.int ?? [], f1099Div: o.div ?? [],
  };
  return { id, title, tags: [FS[o.f], ...(o.tags ?? [])], rows: o.rows, desc: o.desc, input, ti: o.ti, notes: o.notes ?? [], alt: !!o.alt, extraSources: o.src ?? [], extraUnverified: o.unv ?? [], altNote: o.altNote };
}

const KID = 'No unearned income (no interest or dividends), so Form 8615 (tax on a dependent child\'s unearned income) does not apply: it needs more than $2,700 of unearned income (I1040-2025 p.36; the 2026 kiddie-tax amount is $1,350, RP-2025-32 p.12 sec. 3.02).';
const HOH = 'Head of household: the filer is assumed to qualify (card), with the qualifying person described in the household line.';

export const FIXTURES = [
  // ---------- A. Single: bracket edges (12,400 / 50,400 / 105,700) and the top of the Tax Table ----------
  F('H01', 'Single, taxable income $12,399, one dollar below the 10%/12% edge', { f: 's', rows: 'A', ti: 1239900, tags: ['bracket-edge', 'below-edge', 'tax-table'],
    desc: 'A single filer with one W-2 and nothing else; the last dollar of taxable income that is still in the 10% bracket. Withholding is larger than the tax, so a refund.',
    w2: [w2(1, 'primary', { wages: 28499, withheld: 2500 })] }),
  F('H02', 'Single age 65 or older, taxable income $12,400, exactly at the 10%/12% edge', { f: 's', p: { age65: true }, rows: 'A,B', ti: 1240000, tags: ['bracket-edge', 'at-edge', 'tax-table', 'age65'],
    desc: 'A single filer born before January 2, 1962, one W-2 of $36,550. The standard deduction carries the $2,050 additional amount and the $6,000 senior deduction applies, so taxable income lands exactly on the bracket edge. Withholding is smaller than the tax, so an amount owed.',
    w2: [w2(1, 'primary', { wages: 36550, withheld: 1000 })] }),
  F('H03', 'Single blind, taxable income $12,401, one dollar above the 10%/12% edge, tax equals withholding', { f: 's', p: { blind: true }, rows: 'A,B,F', ti: 1240100, tags: ['bracket-edge', 'above-edge', 'tax-table', 'blind'],
    desc: 'A blind single filer, one W-2. Withholding equals the tax exactly, so neither a refund nor an amount is due.',
    w2: [w2(1, 'primary', { wages: 30551, withheld: 1243 })] }),
  F('H04', 'Single, taxable income $50,399, below the 12%/22% edge; wages plus interest with tax-exempt interest', { f: 's', rows: 'A,C', ti: 5039900, tags: ['bracket-edge', 'below-edge', 'tax-table', 'interest', 'tax-exempt-interest', 'form-1099-int-box3-box8'],
    desc: 'A single filer with one W-2 and one Form 1099-INT showing ordinary interest (box 1), Treasury interest (box 3) and tax-exempt interest (box 8). Only boxes 1 and 3 are taxed.',
    w2: [w2(1, 'primary', { wages: 60000, withheld: 6000 })], int: [int(1, 'primary', { b1: 6000, b3: 499, b8: 2000 })] }),
  F('H05', 'Single, taxable income $50,400, exactly at the 12%/22% edge; two W-2s for one person', { f: 's', rows: 'A,F', ti: 5040000, tags: ['bracket-edge', 'at-edge', 'tax-table', 'two-w2s'],
    desc: 'A single filer who held two jobs in the year, each with its own W-2. Wages and withholding are added across both forms.',
    w2: [w2(1, 'primary', { wages: 40000, withheld: 4000 }), w2(2, 'primary', { wages: 26500, withheld: 2500 })] }),
  F('H06', 'Single, taxable income $50,401, one dollar above the 12%/22% edge; wages plus dividends, none qualified', { f: 's', rows: 'A,C', ti: 5040100, tags: ['bracket-edge', 'above-edge', 'tax-table', 'dividends', 'no-qualified-dividends'],
    desc: 'A single filer with one W-2 and a Form 1099-DIV whose box 1a is all ordinary and box 1b is zero, so the plain Tax Table applies.',
    w2: [w2(1, 'primary', { wages: 60000, withheld: 5500 })], div: [div(1, 'primary', { a: 6501, q: 0 })] }),
  F('H07', 'Single, taxable income $99,999, the last dollar in the Tax Table', { f: 's', rows: 'A', ti: 9999900, tags: ['table-top', 'below-100k', 'tax-table'],
    desc: 'A single filer with one W-2. Taxable income is $99,999, so the Tax Table (the "$99,950 but less than $100,000" row) gives the tax.',
    w2: [w2(1, 'primary', { wages: 116099, withheld: 18000 })] }),
  F('H08', 'Single, taxable income $100,000, the first dollar that uses the Tax Computation Worksheet', { f: 's', rows: 'A', ti: 10000000, tags: ['table-top', 'at-100k', 'tax-computation-worksheet'],
    desc: 'A single filer with one W-2. Taxable income is exactly $100,000, where the Tax Table has ended and the Tax Computation Worksheet begins.',
    w2: [w2(1, 'primary', { wages: 116100, withheld: 16000 })] }),
  F('H09', 'Single, taxable income $105,699, one dollar below the 22%/24% edge', { f: 's', rows: 'A', ti: 10569900, tags: ['bracket-edge', 'below-edge', 'tax-computation-worksheet'],
    desc: 'A single filer with one W-2, taxable income one dollar below the point where the 24% bracket starts.', w2: [w2(1, 'primary', { wages: 121799, withheld: 20000 })] }),
  F('H10', 'Single, taxable income $105,700, exactly at the 22%/24% edge', { f: 's', rows: 'A', ti: 10570000, tags: ['bracket-edge', 'at-edge', 'tax-computation-worksheet'],
    desc: 'A single filer with one W-2, taxable income exactly at the start of the 24% bracket.', w2: [w2(1, 'primary', { wages: 121800, withheld: 17000 })] }),
  F('H11', 'Single, taxable income $105,701, one dollar above the 22%/24% edge', { f: 's', rows: 'A', ti: 10570100, tags: ['bracket-edge', 'above-edge', 'tax-computation-worksheet'],
    desc: 'A single filer with one W-2, taxable income one dollar into the 24% bracket.', w2: [w2(1, 'primary', { wages: 121801, withheld: 18500 })] }),

  // ---------- A. Married filing jointly: edges (24,800 / 100,800 / 211,400) and the top of the Tax Table ----------
  F('H12', 'Married filing jointly, taxable income $24,799, one dollar below the 10%/12% edge; one W-2 each', { f: 'j', rows: 'A,F', ti: 2479900, tags: ['bracket-edge', 'below-edge', 'tax-table', 'one-w2-each'],
    desc: 'A married couple filing jointly, each spouse with one W-2.', w2: [w2(1, 'primary', { wages: 30000, withheld: 1600 }), w2(2, 'spouse', { wages: 26999, withheld: 1400 })] }),
  F('H13', 'Married filing jointly, one spouse 65 or older, taxable income $24,800, exactly at the 10%/12% edge', { f: 'j', p: { age65: true }, rows: 'A,B,F', ti: 2480000, tags: ['bracket-edge', 'at-edge', 'tax-table', 'one-spouse-age65', 'one-w2-each'],
    desc: 'A married couple filing jointly; the primary filer was born before January 2, 1962, the spouse was not. One W-2 each; the $1,650 additional standard deduction and one $6,000 senior deduction apply.',
    w2: [w2(1, 'primary', { wages: 36650, withheld: 2000 }), w2(2, 'spouse', { wages: 28000, withheld: 800 })] }),
  F('H14', 'Married filing jointly, taxable income $24,801, one dollar above the 10%/12% edge; credit for other dependents', { f: 'j', odc: 1, rows: 'A,D,F', ti: 2480100, tags: ['bracket-edge', 'above-edge', 'tax-table', 'credit-for-other-dependents', 'one-w2-each'],
    desc: 'A married couple filing jointly claiming one adult relative as a dependent (a $500 credit for other dependents, no child tax credit).',
    w2: [w2(1, 'primary', { wages: 30001, withheld: 1800 }), w2(2, 'spouse', { wages: 27000, withheld: 1300 })] }),
  F('H15', 'Married filing jointly, taxable income $99,999, the last dollar in the Tax Table', { f: 'j', rows: 'A,F', ti: 9999900, tags: ['table-top', 'below-100k', 'tax-table', 'one-w2-each'],
    desc: 'A married couple filing jointly, one W-2 each, taxable income $99,999.', w2: [w2(1, 'primary', { wages: 70000, withheld: 8000 }), w2(2, 'spouse', { wages: 62199, withheld: 5000 })] }),
  F('H16', 'Married filing jointly, taxable income $100,000, the first dollar that uses the Tax Computation Worksheet', { f: 'j', rows: 'A,F', ti: 10000000, tags: ['table-top', 'at-100k', 'tax-computation-worksheet', 'one-w2-each'],
    desc: 'A married couple filing jointly, one W-2 each, taxable income exactly $100,000 (still in the 12% bracket, which runs to $100,800).', w2: [w2(1, 'primary', { wages: 70000, withheld: 7500 }), w2(2, 'spouse', { wages: 62200, withheld: 5000 })] }),
  F('H17', 'Married filing jointly, taxable income $100,799, one dollar below the 12%/22% edge', { f: 'j', rows: 'A,F', ti: 10079900, tags: ['bracket-edge', 'below-edge', 'tax-computation-worksheet', 'one-w2-each'],
    desc: 'A married couple filing jointly, one W-2 each, taxable income one dollar below the 22% bracket.', w2: [w2(1, 'primary', { wages: 72999, withheld: 8000 }), w2(2, 'spouse', { wages: 60000, withheld: 3500 })] }),
  F('H18', 'Married filing jointly, taxable income $100,800, exactly at the 12%/22% edge', { f: 'j', rows: 'A,F', ti: 10080000, tags: ['bracket-edge', 'at-edge', 'tax-computation-worksheet', 'one-w2-each'],
    desc: 'A married couple filing jointly, one W-2 each, taxable income exactly at the start of the 22% bracket.', w2: [w2(1, 'primary', { wages: 73000, withheld: 8000 }), w2(2, 'spouse', { wages: 60000, withheld: 3600 })] }),
  F('H19', 'Married filing jointly, taxable income $100,801, one dollar above the 12%/22% edge; one child', { f: 'j', ctc: 1, rows: 'A,D,F', ti: 10080100, tags: ['bracket-edge', 'above-edge', 'tax-computation-worksheet', 'child-tax-credit', 'one-child', 'one-w2-each'],
    desc: 'A married couple filing jointly with one child under 17 (a $2,200 child tax credit used in full), one W-2 each.', w2: [w2(1, 'primary', { wages: 73001, withheld: 8000 }), w2(2, 'spouse', { wages: 60000, withheld: 3000 })] }),
  F('H20', 'Married filing jointly, taxable income $211,399, one dollar below the 22%/24% edge; one child', { f: 'j', ctc: 1, rows: 'A,D,F', ti: 21139900, tags: ['bracket-edge', 'below-edge', 'tax-computation-worksheet', 'child-tax-credit', 'one-child', 'one-w2-each'],
    desc: 'A married couple filing jointly with one child under 17, one W-2 each; AGI $243,599 is under the $250,000 v1 ceiling.', w2: [w2(1, 'primary', { wages: 123599, withheld: 28000 }), w2(2, 'spouse', { wages: 120000, withheld: 27000 })] }),
  F('H21', 'Married filing jointly, taxable income $211,400, exactly at the 22%/24% edge; three children', { f: 'j', ctc: 3, rows: 'A,D,F', ti: 21140000, tags: ['bracket-edge', 'at-edge', 'tax-computation-worksheet', 'child-tax-credit', 'three-children', 'one-w2-each'],
    desc: 'A married couple filing jointly with three children under 17 (a $6,600 child tax credit, no phase-out), one W-2 each.', w2: [w2(1, 'primary', { wages: 123600, withheld: 28000 }), w2(2, 'spouse', { wages: 120000, withheld: 20000 })] }),
  F('H22', 'Married filing jointly, taxable income $211,401, one dollar above the 22%/24% edge; two children and one other dependent', { f: 'j', ctc: 2, odc: 1, rows: 'A,D,F', ti: 21140100, tags: ['bracket-edge', 'above-edge', 'tax-computation-worksheet', 'child-tax-credit', 'credit-for-other-dependents', 'one-w2-each'],
    desc: 'A married couple filing jointly with two children under 17 and one adult relative claimed as a dependent: the child tax credit and the credit for other dependents together ($4,400 + $500).', w2: [w2(1, 'primary', { wages: 123601, withheld: 29000 }), w2(2, 'spouse', { wages: 120000, withheld: 26000 })] }),

  // ---------- A. Head of household: edges (17,700 / 67,450 / 105,700) and the top of the Tax Table ----------
  F('H23', 'Head of household, taxable income $17,699, one dollar below the 10%/12% edge; credit for other dependents', { f: 'h', odc: 1, rows: 'A,D', ti: 1769900, tags: ['bracket-edge', 'below-edge', 'tax-table', 'credit-for-other-dependents'],
    desc: 'A head-of-household filer whose qualifying person is a dependent parent (the parent is also the one other dependent for the $500 credit). One W-2.', notes: [HOH],
    w2: [w2(1, 'primary', { wages: 41849, withheld: 3500 })] }),
  F('H24', 'Head of household, blind, taxable income $17,700, exactly at the 10%/12% edge; credit for other dependents', { f: 'h', p: { blind: true }, odc: 1, rows: 'A,B,D', ti: 1770000, tags: ['bracket-edge', 'at-edge', 'tax-table', 'blind', 'credit-for-other-dependents'],
    desc: 'A blind head-of-household filer whose qualifying person is a dependent parent. The additional standard deduction for an unmarried filer is $2,050.', notes: [HOH],
    w2: [w2(1, 'primary', { wages: 43900, withheld: 3000 })] }),
  F('H25', 'Head of household, taxable income $17,701, one dollar above the 10%/12% edge; credit for other dependents', { f: 'h', odc: 1, rows: 'A,D', ti: 1770100, tags: ['bracket-edge', 'above-edge', 'tax-table', 'credit-for-other-dependents'],
    desc: 'A head-of-household filer whose qualifying person is a dependent parent, one W-2.', notes: [HOH], w2: [w2(1, 'primary', { wages: 41851, withheld: 2000 })] }),
  F('H26', 'Head of household, taxable income $67,449, one dollar below the 12%/22% edge; one child', { f: 'h', ctc: 1, rows: 'A,D', ti: 6744900, tags: ['bracket-edge', 'below-edge', 'tax-table', 'child-tax-credit', 'one-child'],
    desc: 'A head-of-household filer with one child under 17, one W-2.', notes: [HOH], w2: [w2(1, 'primary', { wages: 91599, withheld: 9000 })] }),
  F('H27', 'Head of household, taxable income $67,450, exactly at the 12%/22% edge; one child', { f: 'h', ctc: 1, rows: 'A,D', ti: 6745000, tags: ['bracket-edge', 'at-edge', 'tax-table', 'child-tax-credit', 'one-child'],
    desc: 'A head-of-household filer with one child under 17, one W-2.', notes: [HOH], w2: [w2(1, 'primary', { wages: 91600, withheld: 8000 })] }),
  F('H28', 'Head of household, taxable income $67,451, one dollar above the 12%/22% edge; one child', { f: 'h', ctc: 1, rows: 'A,D', ti: 6745100, tags: ['bracket-edge', 'above-edge', 'tax-table', 'child-tax-credit', 'one-child'],
    desc: 'A head-of-household filer with one child under 17, one W-2.', notes: [HOH], w2: [w2(1, 'primary', { wages: 91601, withheld: 7000 })] }),
  F('H29', 'Head of household, taxable income $99,999, the last dollar in the Tax Table; two children', { f: 'h', ctc: 2, rows: 'A,D', ti: 9999900, tags: ['table-top', 'below-100k', 'tax-table', 'child-tax-credit'],
    desc: 'A head-of-household filer with two children under 17, one W-2.', notes: [HOH], w2: [w2(1, 'primary', { wages: 124149, withheld: 15000 })] }),
  F('H30', 'Head of household, taxable income $100,000, the first dollar that uses the Tax Computation Worksheet; one other dependent', { f: 'h', odc: 1, rows: 'A,D', ti: 10000000, tags: ['table-top', 'at-100k', 'tax-computation-worksheet', 'credit-for-other-dependents'],
    desc: 'A head-of-household filer whose qualifying person is a dependent parent, one W-2.', notes: [HOH], w2: [w2(1, 'primary', { wages: 124150, withheld: 18000 })] }),
  F('H31', 'Head of household, taxable income $105,699, one dollar below the 22%/24% edge; one child', { f: 'h', ctc: 1, rows: 'A,D', ti: 10569900, tags: ['bracket-edge', 'below-edge', 'tax-computation-worksheet', 'child-tax-credit', 'one-child'],
    desc: 'A head-of-household filer with one child under 17, one W-2.', notes: [HOH], w2: [w2(1, 'primary', { wages: 129849, withheld: 17000 })] }),
  F('H32', 'Head of household, taxable income $105,700, exactly at the 22%/24% edge; one other dependent', { f: 'h', odc: 1, rows: 'A,D', ti: 10570000, tags: ['bracket-edge', 'at-edge', 'tax-computation-worksheet', 'credit-for-other-dependents'],
    desc: 'A head-of-household filer whose qualifying person is a dependent parent, one W-2.', notes: [HOH], w2: [w2(1, 'primary', { wages: 129850, withheld: 19000 })] }),
  F('H33', 'Head of household, taxable income $105,701, one dollar above the 22%/24% edge; one child', { f: 'h', ctc: 1, rows: 'A,D', ti: 10570100, tags: ['bracket-edge', 'above-edge', 'tax-computation-worksheet', 'child-tax-credit', 'one-child'],
    desc: 'A head-of-household filer with one child under 17, one W-2.', notes: [HOH], w2: [w2(1, 'primary', { wages: 129851, withheld: 20000 })] }),

  // ---------- A and B. The lowest Tax Table rows; zero taxable income; the dependent filer's three branches ----------
  F('H34', 'Single filer who can be claimed as a dependent, wages $600: standard deduction is the $1,350 floor, taxable income zero', { f: 's', p: { dep: true }, rows: 'A,B', ti: 0, tags: ['dependent-filer', 'zero-taxable-income', 'dependent-branch-floor', 'low-income-with-withholding'],
    desc: 'A student claimed as a dependent on a parent\'s return, one small W-2 with a little tax withheld. Worksheet line 2 answers "No", so the deduction is $1,350 and the withholding is refunded.',
    notes: [KID],
    w2: [w2(1, 'primary', { wages: 600, withheld: 40 })] }),
  F('H35', 'Single filer who can be claimed as a dependent, wages $5,000: standard deduction is earned income plus $450, taxable income zero', { f: 's', p: { dep: true }, rows: 'A,B', ti: 0, tags: ['dependent-filer', 'zero-taxable-income', 'dependent-branch-earned-plus-450'],
    desc: 'A dependent filer with one W-2 and no withholding; the standard deduction is wages plus $450, more than $1,350 and less than the basic amount.',
    notes: [KID],
    w2: [w2(1, 'primary', { wages: 5000, withheld: 0 })] }),
  F('H36', 'Single filer who can be claimed as a dependent, wages $16,112: standard deduction capped at the basic $16,100, taxable income $12', { f: 's', p: { dep: true }, rows: 'A,B', ti: 1200, tags: ['dependent-filer', 'dependent-branch-capped', 'lowest-table-rows', 'tax-table'],
    desc: 'A dependent filer with a full-year job: earned income plus $450 is above $16,100, so the basic amount caps the deduction and $12 is taxable, in the Tax Table row "at least $5 but less than $15".',
    notes: [KID],
    w2: [w2(1, 'primary', { wages: 16112, withheld: 100 })] }),
  F('H37', 'Blind single filer who can be claimed as a dependent, wages $18,172: capped deduction plus $2,050 for blindness, taxable income $22', { f: 's', p: { dep: true, blind: true }, rows: 'A,B', ti: 2200, tags: ['dependent-filer', 'dependent-branch-capped-plus-blind', 'lowest-table-rows', 'tax-table', 'blind'],
    desc: 'A blind dependent filer with a full-year job: worksheet line 4a is the $16,100 cap and line 4b adds $2,050. Taxable income $22 is in the Tax Table row "at least $15 but less than $25".',
    notes: [KID],
    w2: [w2(1, 'primary', { wages: 18172, withheld: 0 })] }),
  F('H38', 'Single filer who can be claimed as a dependent, wages $16,130: taxable income $30, the "$25 but less than $50" Tax Table row', { f: 's', p: { dep: true }, rows: 'A,B', ti: 3000, tags: ['dependent-filer', 'dependent-branch-capped', 'lowest-table-rows', 'tax-table'],
    desc: 'A dependent filer with a full-year job; $30 of taxable income, and withholding that equals the tax.',
    notes: [KID],
    w2: [w2(1, 'primary', { wages: 16130, withheld: 4 })] }),
  F('H39', 'Single age 65 or older, wages $17,000 below the standard deduction, tax withheld is refunded', { f: 's', p: { age65: true }, rows: 'A,B', ti: 0, tags: ['age65', 'zero-taxable-income', 'income-below-standard-deduction', 'low-income-with-withholding'],
    desc: 'A single filer born before January 2, 1962 with one W-2 of $17,000; the standard deduction ($16,100 + $2,050) alone is larger, so taxable income is zero (the $6,000 senior deduction adds nothing, since taxable income cannot go below zero) and the $300 withheld comes back.',
    w2: [w2(1, 'primary', { wages: 17000, withheld: 300 })] }),
  F('H40', 'Married filing jointly, wages $30,000 below the standard deduction, tax withheld is refunded', { f: 'j', rows: 'A,F', ti: 0, tags: ['zero-taxable-income', 'income-below-standard-deduction', 'low-income-with-withholding', 'one-w2-each'],
    desc: 'A married couple filing jointly, one W-2 each, total wages $30,000, under the $32,200 standard deduction; the $1,200 withheld comes back.',
    w2: [w2(1, 'primary', { wages: 18000, withheld: 700 }), w2(2, 'spouse', { wages: 12000, withheld: 500 })] }),

  // ---------- C. Interest and dividends ----------
  F('H41', 'Single age 65 or older, interest only (1099-INT boxes 1 and 3), taxable income zero, backup withholding on the 1099 refunded', { f: 's', p: { age65: true }, rows: 'C,F', ti: 0, tags: ['age65', 'interest-only', 'form-1099-int-box3', 'form-1099-withholding', 'zero-taxable-income'],
    desc: 'A retired single filer born before January 2, 1962 with no wages and one Form 1099-INT: $9,000 in box 1, $2,500 of Treasury interest in box 3, and $150 of backup withholding in box 4. Interest is below the deductions, so taxable income is zero.',
    int: [int(1, 'primary', { b1: 9000, b3: 2500, b4: 150 })] }),
  F('H42', 'Single age 65 or older, interest only, taxable income $10,850, amount owed after 1099 withholding', { f: 's', p: { age65: true }, rows: 'C,F', ti: 1085000, tags: ['age65', 'interest-only', 'form-1099-int-box3', 'form-1099-withholding', 'tax-table'],
    desc: 'A retired single filer born before January 2, 1962 with no wages and one Form 1099-INT: $31,000 in box 1, $4,000 of Treasury interest in box 3, $500 of backup withholding in box 4. The standard deduction ($18,150) and the $6,000 senior deduction apply.',
    int: [int(1, 'primary', { b1: 31000, b3: 4000, b4: 500 })] }),
  F('H43', 'Single, wages plus interest and dividends with tax-exempt interest (1099-INT box 8) and exempt-interest dividends (1099-DIV box 12)', { f: 's', rows: 'C', ti: 3710000, tags: ['interest', 'dividends', 'no-qualified-dividends', 'tax-exempt-interest', 'form-1099-int-box8', 'form-1099-div-box12', 'tax-table'],
    desc: 'A single filer with one W-2, a Form 1099-INT with $800 taxable and $3,000 tax-exempt interest, and a Form 1099-DIV with $400 of ordinary dividends (none qualified) and $1,500 of exempt-interest dividends. Tax-exempt amounts are shown on line 2a and are not taxed.',
    w2: [w2(1, 'primary', { wages: 52000, withheld: 4500 })], int: [int(1, 'primary', { b1: 800, b8: 3000 })], div: [div(1, 'primary', { a: 400, q: 0, ex: 1500 })] }),
  F('H44', 'Single, qualified dividends entirely in the 0% band', { f: 's', rows: 'C', ti: 3690000, tags: ['qualified-dividends', 'zero-percent-band', 'qdcg-worksheet', 'tax-table'],
    desc: 'A single filer with one W-2 and $8,000 of qualified dividends; taxable income ($36,900) is below the $49,450 top of the 0% band, so all of it is taxed at 0%.',
    w2: [w2(1, 'primary', { wages: 45000, withheld: 3300 })], div: [div(1, 'primary', { a: 8000, q: 8000 })] }),
  F('H45', 'Single, qualified dividends straddling the 0% and 15% bands', { f: 's', rows: 'C', ti: 5890000, tags: ['qualified-dividends', 'straddle-0-15', 'qdcg-worksheet', 'tax-table'],
    desc: 'A single filer with one W-2 and $20,000 of qualified dividends; the ordinary part of taxable income ($38,900) leaves $10,550 of the 0% band, and $9,450 of dividends is taxed at 15%.',
    w2: [w2(1, 'primary', { wages: 55000, withheld: 5000 })], div: [div(1, 'primary', { a: 20000, q: 20000 })] }),
  F('H46', 'Single, qualified dividends with taxable income above the Tax Table range ($145,900); backup withholding on the 1099-DIV', { f: 's', rows: 'C,F', ti: 14590000, tags: ['qualified-dividends', 'qdcg-worksheet', 'tax-computation-worksheet', 'above-100k', 'form-1099-div-withholding', 'dividends-15-percent'],
    desc: 'A single filer with one W-2 and a Form 1099-DIV with $12,000 of ordinary dividends of which $10,000 are qualified, and $300 of backup withholding (box 4). Worksheet lines 22 and 24 use the Tax Computation Worksheet.',
    w2: [w2(1, 'primary', { wages: 150000, withheld: 30000 })], div: [div(1, 'primary', { a: 12000, q: 10000, b4: 300 })] }),
  F('H47', 'Single, 1099-DIV box 2a capital gain distributions with no other gains, taxed partly at 0% and partly at 15%', { f: 's', rows: 'C', ti: 5090000, tags: ['capital-gain-distributions', 'scopePending', 'qdcg-worksheet', 'straddle-0-15', 'tax-table'],
    desc: 'A single filer with one W-2 and a Form 1099-DIV with box 1a $3,000, box 1b $2,000 and box 2a $4,000, and no other capital gain or loss, so line 7a carries the distributions and Schedule D is not required.',
    w2: [w2(1, 'primary', { wages: 60000, withheld: 5000 })], div: [div(1, 'primary', { a: 3000, q: 2000, cg: 4000 })],
    notes: ['Tagged scopePending: this fixture settles whether v1 can support 1099-DIV box 2a (SCOPE.md section 6 leaves it open). The 1099-DIV has no box 2b, 2c or 2d amount, which is the condition for reporting box 2a on line 7a without Schedule D (I1040-2025 p.31 "Line 7a", Exception 1).'] }),
  F('H48', 'Married filing jointly, 1099-DIV box 2a capital gain distributions only, all taxed at 0%', { f: 'j', rows: 'C,F', ti: 6730000, tags: ['capital-gain-distributions', 'scopePending', 'qdcg-worksheet', 'zero-percent-band', 'tax-table', 'one-w2-each'],
    desc: 'A married couple filing jointly, one W-2 each, with a Form 1099-DIV showing $500 of ordinary dividends (box 1a; none qualified) and $9,000 of capital gain distributions (box 2a), and no other capital gain or loss.',
    w2: [w2(1, 'primary', { wages: 50000, withheld: 4000 }), w2(2, 'spouse', { wages: 40000, withheld: 3000 })], div: [div(1, 'joint', { a: 500, q: 0, cg: 9000 })],
    notes: ['Tagged scopePending: see H47. Here worksheet line 4 is $9,000 (line 3 carries box 2a), and all of it falls in the 0% band.'] }),

  // ---------- D. Credits ----------
  F('H49', 'Head of household, two children, tax smaller than the credit: additional child tax credit (Part II-A, limited by unused credit)', { f: 'h', ctc: 2, rows: 'D', ti: 3585000, tags: ['child-tax-credit', 'additional-child-tax-credit', 'part-II-A', 'tax-table'],
    desc: 'A head-of-household filer with two children under 17 and one W-2 of $60,000. The tax ($3,951) is smaller than the $4,400 credit, so $449 of it is refundable; AGI is just above the point where the earned income credit ends.',
    notes: [HOH], w2: [w2(1, 'primary', { wages: 60000, withheld: 4000 })] }),
  F('H50', 'Married filing jointly, two children, additional child tax credit limited to 15% of earned income over $2,500', { f: 'j', ctc: 2, rows: 'D,C', ti: 1980000, tags: ['child-tax-credit', 'additional-child-tax-credit', 'part-II-A', 'line-20-binds', 'tax-table', 'interest'],
    desc: 'A married couple filing jointly with two children under 17, one W-2 of $12,000 (one spouse works) and $40,000 of interest. Part II-A line 20 (15% of earned income over $2,500) is smaller than the unused credit, so it limits the refundable credit; the large interest income also removes the earned income credit.',
    w2: [w2(1, 'primary', { wages: 12000, withheld: 600 })], int: [int(1, 'joint', { b1: 40000 })] }),
  F('H51', 'Head of household, three children, Part II-B gives a larger additional child tax credit than Part II-A (W-2 boxes 3, 4, 5, 6 exceed box 1)', { f: 'h', ctc: 3, rows: 'D,C', ti: 4185000, tags: ['child-tax-credit', 'additional-child-tax-credit', 'part-II-B', 'three-children', 'retirement-deferral', 'tax-table', 'interest', 'dividends'],
    desc: 'A head-of-household filer with three children under 17 and one W-2: gross pay of $38,000 of which $24,000 went into a 401(k) (box 12 code D), so box 1 is $14,000 while boxes 3 and 5 are $38,000. Interest and dividends of $52,000 bring AGI to $66,000. The Social Security and Medicare tax withheld ($2,907) is more than 15% of earned income over $2,500 ($1,725), so Part II-B decides.',
    notes: [HOH, 'Retirement saving: the box 12 code D deferral ($24,000) is within the 2026 elective deferral limit of $24,500 (N2025-67 p.1). The saver\'s credit (a class C item) does not apply: AGI of $66,000 is above the head-of-household limit of $60,375 (N2025-67 p.4), so the credit is zero.'],
    src: ['N2025-67'],
    w2: [w2(1, 'primary', { wages: 14000, defer: 24000, withheld: 1000 })], int: [int(1, 'primary', { b1: 20000 })], div: [div(1, 'primary', { a: 32000, q: 0 })] }),

  // ---------- E. Deductions new for 2026 (newLaw) ----------
  F('H52', 'Single age 65 or older, senior deduction below the phase-out (AGI $60,000)', { f: 's', p: { age65: true }, rows: 'B,E', ti: 3585000, tags: ['newLaw', 'senior-deduction', 'below-phase-out', 'age65', 'tax-table'],
    desc: 'A single filer born before January 2, 1962 with one W-2 of $60,000; MAGI is under $75,000, so the full $6,000 deduction applies on top of the $18,150 standard deduction.', w2: [w2(1, 'primary', { wages: 60000, withheld: 5000 })] }),
  F('H53', 'Single age 65 or older, senior deduction inside the phase-out (AGI $100,000)', { f: 's', p: { age65: true }, rows: 'B,E', ti: 7735000, tags: ['newLaw', 'senior-deduction', 'inside-phase-out', 'age65', 'tax-table'],
    desc: 'A single filer born before January 2, 1962 with one W-2 of $100,000; MAGI is $25,000 over $75,000, so the $6,000 is cut by $1,500 to $4,500.', w2: [w2(1, 'primary', { wages: 100000, withheld: 12000 })] }),
  F('H54', 'Single age 65 or older, senior deduction fully phased out (AGI $180,000)', { f: 's', p: { age65: true }, rows: 'B,E', ti: 16185000, tags: ['newLaw', 'senior-deduction', 'beyond-phase-out', 'age65', 'tax-computation-worksheet'],
    desc: 'A single filer born before January 2, 1962 with one W-2 of $180,000; MAGI is $105,000 over $75,000, so 6% is $6,300, more than $6,000, and the deduction is zero.', w2: [w2(1, 'primary', { wages: 180000, withheld: 35000 })] }),
  F('H55', 'Married filing jointly, one spouse 65 or older: senior deduction for one eligible spouse (AGI $130,000)', { f: 'j', p: { age65: true }, rows: 'B,E,F', ti: 9015000, tags: ['newLaw', 'senior-deduction', 'one-eligible-spouse', 'one-spouse-age65', 'tax-table', 'one-w2-each'],
    desc: 'A married couple filing jointly, one W-2 each, AGI $130,000 (under $150,000); only the primary filer was born before January 2, 1962, so one $6,000 deduction, not $12,000.',
    w2: [w2(1, 'primary', { wages: 70000, withheld: 8000 }), w2(2, 'spouse', { wages: 60000, withheld: 6000 })] }),
  F('H56', 'Married filing jointly, both spouses 65 or older: senior deduction for two eligible spouses, inside the phase-out (AGI $200,000)', { f: 'j', p: { age65: true }, s: { age65: true }, rows: 'B,E,F', ti: 15850000, tags: ['newLaw', 'senior-deduction', 'two-eligible-spouses', 'inside-phase-out', 'tax-computation-worksheet', 'one-w2-each'],
    desc: 'A married couple filing jointly, both born before January 2, 1962, one W-2 each, AGI $200,000: MAGI is $50,000 over $150,000, 6% is $3,000, so each spouse gets $3,000.',
    w2: [w2(1, 'primary', { wages: 110000, withheld: 20000 }), w2(2, 'spouse', { wages: 90000, withheld: 16000 })] }),
  F('H57', 'Single, qualified tips below the cap: restaurant server, W-2 box 12 code TP $8,000, box 14b code 102', { f: 's', rows: 'E', ti: 1390000, tags: ['newLaw', 'scopePending', 'qualified-tips', 'below-cap', 'tax-table'],
    desc: 'A single filer who waits tables: one W-2 with box 1 of $38,000 (which includes $8,000 of cash tips), box 7 and box 12 code TP of $8,000, and box 14b showing occupation code 102.',
    w2: [w2(1, 'primary', { wages: 38000, withheld: 2800, tp: 8000, b14b: ['102'] })] }),
  F('H58', 'Single, qualified tips at the $25,000 cap: bartender, box 12 code TP $25,000, box 14b code 101', { f: 's', rows: 'E', ti: 1890000, tags: ['newLaw', 'scopePending', 'qualified-tips', 'at-cap', 'tax-table'],
    desc: 'A single filer who tends bar: one W-2 with box 1 of $60,000 including $25,000 of cash tips (box 7, box 12 code TP) and box 14b code 101.',
    w2: [w2(1, 'primary', { wages: 60000, withheld: 5000, tp: 25000, b14b: ['101'] })] }),
  F('H59', 'Single, qualified tips inside the phase-out (AGI $160,000), box 12 code TP $20,000, box 14b code 109', { f: 's', rows: 'E', ti: 12490000, tags: ['newLaw', 'scopePending', 'qualified-tips', 'inside-phase-out', 'tax-computation-worksheet'],
    desc: 'A single filer, host staff at a restaurant, whose one W-2 has box 1 of $160,000 including $20,000 of cash tips (box 12 code TP, box 14b code 109). MAGI is $10,000 over $150,000, so the deduction is cut by $1,000.',
    w2: [w2(1, 'primary', { wages: 160000, withheld: 30000, tp: 20000, b14b: ['109'] })] }),
  F('H60', 'Single, qualified overtime below the cap: W-2 box 12 code TT $6,000', { f: 's', rows: 'E', ti: 2990000, tags: ['newLaw', 'scopePending', 'qualified-overtime', 'below-cap', 'tax-table'],
    desc: 'A single filer paid hourly: one W-2 with box 1 of $52,000 and box 12 code TT of $6,000 (the "half" of time-and-a-half).', w2: [w2(1, 'primary', { wages: 52000, withheld: 5000, tt: 6000 })] }),
  F('H61', 'Single, qualified overtime at the $12,500 cap: W-2 box 12 code TT $12,500', { f: 's', rows: 'E', ti: 3540000, tags: ['newLaw', 'scopePending', 'qualified-overtime', 'at-cap', 'tax-table'],
    desc: 'A single filer paid hourly: one W-2 with box 1 of $64,000 and box 12 code TT of $12,500.', w2: [w2(1, 'primary', { wages: 64000, withheld: 7000, tt: 12500 })] }),
  F('H62', 'Married filing jointly, qualified overtime on a joint return: both spouses have code TT, combined $29,000 limited to $25,000', { f: 'j', rows: 'E,F', ti: 9280000, tags: ['newLaw', 'scopePending', 'qualified-overtime', 'joint-cap', 'tax-table', 'one-w2-each'],
    desc: 'A married couple filing jointly, one W-2 each, each with box 12 code TT ($15,000 and $14,000). The $25,000 limit applies to the combined amount, not to each spouse.',
    w2: [w2(1, 'primary', { wages: 80000, withheld: 9000, tt: 15000 }), w2(2, 'spouse', { wages: 70000, withheld: 9000, tt: 14000 })] }),
  F('H63', 'Single, qualified tips and qualified overtime on the same return', { f: 's', rows: 'E', ti: 3890000, tags: ['newLaw', 'scopePending', 'qualified-tips', 'qualified-overtime', 'tips-and-overtime', 'tax-table'],
    desc: 'A single filer, a line cook paid hourly: one W-2 with box 1 of $70,000, box 12 code TP of $10,000 (box 14b code 105) and box 12 code TT of $5,000. The overtime is not part of the tips.',
    w2: [w2(1, 'primary', { wages: 70000, withheld: 6000, tp: 10000, tt: 5000, b14b: ['105'] })] }),

  // ---------- B. One filer both 65 or older and blind ----------
  F('H67', 'Single, both 65 or older and blind: two additional standard deduction amounts, taxable income $30,000', { f: 's', p: { age65: true, blind: true }, rows: 'B', ti: 3000000, tags: ['age65', 'blind', 'both-age65-and-blind', 'tax-table'],
    desc: 'A single filer born before January 2, 1962 who is also blind: both boxes on line 12d are checked, so the standard deduction is $16,100 plus two amounts of $2,050, and the $6,000 senior deduction applies.',
    w2: [w2(1, 'primary', { wages: 56200, withheld: 3200 })] }),

  // ---------- B and C. A dependent filer with unearned income below the Form 8615 threshold (added after review) ----------
  F('H68', 'Single filer who can be claimed as a dependent, wages $9,000 plus interest $1,200 and dividends $700: standard deduction is earned income plus $450, taxable income $1,450', { f: 's', p: { dep: true }, rows: 'B,C', ti: 145000, tags: ['dependent-filer', 'dependent-branch-earned-plus-450', 'unearned-income', 'interest', 'dividends', 'no-qualified-dividends', 'lowest-table-rows', 'tax-table'],
    desc: 'A student claimed as a dependent on a parent\'s return, with a W-2 of $9,000, a Form 1099-INT with $1,200 in box 1 and a Form 1099-DIV with $700 of ordinary dividends (none qualified). Worksheet line 2 (earned income + $450 = $9,450) is below the $16,100 basic amount, so the standard deduction is $9,450 and the $1,900 of unearned income, less the $450, is taxable.',
    notes: ['Unearned income is $1,900 ($1,200 interest + $700 ordinary dividends), not more than $2,700, so Form 8615 (tax on a dependent child\'s unearned income) does not apply (I1040-2025 p.36, condition 1; the 2026 kiddie-tax amount is $1,350, RP-2025-32 p.12 sec. 3.02, and the $2,700 filing threshold is twice that, 2026 wording unverified). A dependent with unearned income above that threshold is outside the fixtures.'],
    unv: ['The Form 8615 threshold for 2026 ($2,700) is the 2025 figure in I1040-2025 p.36, which is twice the 2026 kiddie-tax amount of $1,350 in RP-2025-32 p.12 sec. 3.02; the 2026 instruction text is not published. Settled by: the final Instructions for Form 1040 (2026) (T-VER-09).'],
    w2: [w2(1, 'primary', { wages: 9000, withheld: 200 })], int: [int(1, 'primary', { b1: 1200 })], div: [div(1, 'primary', { a: 700, q: 0 })] }),

  // ---------- G. Rounding (cents in the inputs) ----------
  F('H64', 'Single, two W-2s with cents: add with cents, then round, moves taxable income into the next Tax Table row', { f: 's', rows: 'G,F', ti: 3400000, alt: true, tags: ['rounding', 'cents-in-inputs', 'two-w2s', 'tax-table', 'row-edge'],
    desc: 'A single filer with two W-2s whose box 1 amounts have cents ($30,000.45 and $20,099.35). Adding them gives $50,099.80, which rounds to $50,100; rounding each first would give $50,099 and a different Tax Table row.',
    altNote: 'A filer who rounded each W-2 first ($30,000 + $20,099 = $50,099) would not be following the instruction to add with cents and round only the total (I1040-2025 p.23); that route gives taxable income $33,999 and tax $3,829 and is NOT an allowed result.',
    w2: [w2(1, 'primary', { wages: '30000.45', withheld: '2500.10' }), w2(2, 'primary', { wages: '20099.35', withheld: '1500.20' })] }),
  F('H65', 'Married filing jointly, two W-2s with cents, total wages $57,499.50: the published Sample Table example, whole-dollar $2,543 against un-rounded $2,537', { f: 'j', rows: 'G,F', ti: 2530000, alt: true, tags: ['rounding', 'cents-in-inputs', 'half-dollar', 'one-w2-each', 'tax-table', 'row-edge'],
    desc: 'A married couple filing jointly, one W-2 each, box 1 of $30,000.25 and $27,499.25, total $57,499.50. Rounded to whole dollars the total is $57,500, taxable income is $25,300 and the printed Tax Table example gives $2,543; entered with cents, taxable income is $25,299.50 and the row below gives $2,537.',
    w2: [w2(1, 'primary', { wages: '30000.25', withheld: '1500.00' }), w2(2, 'spouse', { wages: '27499.25', withheld: '1200.00' })] }),
  F('H66', 'Single, half-dollar rounding edges: $0.49 interest rounds down, $0.50 dividends round up, withholding $2,658.50 rounds up to equal the tax', { f: 's', rows: 'G,C', ti: 2420100, alt: true, tags: ['rounding', 'cents-in-inputs', 'half-dollar', 'interest', 'dividends', 'no-qualified-dividends', 'tax-table'],
    desc: 'A single filer with one W-2 of $40,000 with $2,658.50 withheld, a Form 1099-INT with $100.49 and a Form 1099-DIV with $200.50 of ordinary dividends. Rounded to whole dollars the interest is $100, the dividends $201 and the withholding $2,659, exactly the tax; with cents the filer would owe $0.50.',
    w2: [w2(1, 'primary', { wages: 40000, withheld: '2658.50' })], int: [int(1, 'primary', { b1: '100.49' })], div: [div(1, 'primary', { a: '200.50', q: 0 })] }),
  // ---------- E. Tips and overtime, added for T-SCOPE-02: the rules that card quotes ----------
  F('H69', 'Married filing jointly, qualified tips on both W-2s: TP $18,000 and $12,000, combined $30,000 limited to the one $25,000 cap', { f: 'j', rows: 'E,F', ti: 5280000, tags: ['newLaw', 'scopePending', 'qualified-tips', 'joint-cap', 'both-spouses', 'one-w2-each', 'tax-table'],
    desc: 'A married couple filing jointly, one W-2 each, both with box 12 code TP: $18,000 (box 14b code 102) and $12,000 (box 14b codes 101 and 109, two occupations). The $25,000 limit applies to the combined $30,000, not to each spouse.',
    w2: [w2(1, 'primary', { wages: 60000, withheld: 6000, tp: 18000, b14b: ['102'] }), w2(2, 'spouse', { wages: 50000, withheld: 5000, tp: 12000, b14b: ['101', '109'] })] }),
  F('H70', 'Single, qualified overtime inside the phase-out with a part of $1,000: MAGI $152,500 is 2.5 thousand over, counted as 2, deduction cut by $200', { f: 's', rows: 'E', ti: 12660000, tags: ['newLaw', 'scopePending', 'qualified-overtime', 'inside-phase-out', 'partial-thousand-rounded-down', 'tax-computation-worksheet'],
    desc: 'A single filer paid hourly: one W-2 with box 1 of $152,500 and box 12 code TT of $10,000. MAGI is $2,500 over $150,000; the form divides by $1,000 and decreases 2.5 to 2, so the deduction is cut by $200, not $300.',
    w2: [w2(1, 'primary', { wages: 152500, withheld: 28000, tt: 10000 })] }),
  F('H71', 'Single, qualified tips with MAGI $999 over the threshold: a part of $1,000 below one whole thousand counts as zero, no reduction', { f: 's', rows: 'E', ti: 12589900, tags: ['newLaw', 'scopePending', 'qualified-tips', 'at-phase-out-start', 'partial-thousand-rounded-down', 'tax-computation-worksheet'],
    desc: 'A single filer, a server: one W-2 with box 1 of $150,999 including $9,000 of cash tips (box 12 code TP, box 14b code 102). MAGI is $999 over $150,000; the form divides by $1,000 and decreases 0.999 to 0, so nothing is cut.',
    w2: [w2(1, 'primary', { wages: 150999, withheld: 27000, tp: 9000, b14b: ['102'] })] }),
  F('H72', 'Single, qualified overtime from two employers: two W-2s each with code TT ($4,000 and $3,500), combined $7,500', { f: 's', rows: 'E,F', ti: 5140000, tags: ['newLaw', 'scopePending', 'qualified-overtime', 'two-employers', 'two-w2s', 'tax-table'],
    desc: 'A single filer who held two hourly jobs: two W-2s, each with box 12 code TT. The amounts are added on Schedule 1-A line 16 (one row per employer) before the $12,500 limit.',
    w2: [w2(1, 'primary', { wages: 45000, withheld: 4500, tt: 4000 }), w2(2, 'primary', { wages: 30000, withheld: 3000, tt: 3500 })] }),
];
