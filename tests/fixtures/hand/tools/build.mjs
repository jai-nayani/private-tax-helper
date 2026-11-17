// @ts-check
/**
 * Builds tests/fixtures/hand/Hnn.json, Hnn.worksheet.md and INDEX.md from spec.mjs.
 *   node tests/fixtures/hand/tools/build.mjs
 * It works each household with rules.mjs, then REFUSES to write a fixture unless
 *   (1) the taxable income is the one the specification targets,
 *   (2) the tax equals the figure from tests/reference/tax2026 (T-VER-02) in 'dollars' mode,
 *       and for the Qualified Dividends worksheet every one of the 25 lines is equal,
 *   (3) the household is not eligible for the earned income credit, with a stated reason.
 * Independence (D-66): reads only the IRS-derived rules in rules.mjs, the printed Tax Table data
 * in tests/reference/tax2026/data, and the reference function. Nothing from packages/ or tools/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { work, fmt, noRounding, eicReason, rd, ordinary, STATUS_LABEL } from './rules.mjs';
import { FIXTURES } from './spec.mjs';
import { Q } from './quotes.mjs';
import * as ref from '../../../reference/tax2026/tax.mjs';

const OUT = path.resolve(import.meta.dirname, '..');

const FORM_LINES = {
  wages: 'Form 1040 line 1a (and line 1z)',
  taxableInterest: 'Form 1040 line 2b',
  taxExemptInterest: 'Form 1040 line 2a',
  ordinaryDividends: 'Form 1040 line 3b',
  qualifiedDividends: 'Form 1040 line 3a',
  capitalGainDistributions: 'Form 1040 line 7a',
  totalIncome: 'Form 1040 line 9',
  adjustments: 'Form 1040 line 10',
  agi: 'Form 1040 line 11a (line 11b repeats it)',
  standardDeduction: 'Form 1040 line 12e',
  tipsDeduction: 'Schedule 1-A line 15',
  overtimeDeduction: 'Schedule 1-A line 27',
  seniorDeduction: 'Schedule 1-A line 43',
  totalDeductions: 'Form 1040 line 14 (12e + 12f + 13a + 13b; 13a is Schedule 1-A line 44)',
  taxableIncome: 'Form 1040 line 15',
  taxBeforeCredits: 'Form 1040 line 16 (line 18 repeats it; Schedule 2 line 3 is zero)',
  nonrefundableChildAndDependentCredits: 'Form 1040 line 19 (Schedule 8812 line 14)',
  totalTax: 'Form 1040 line 24a (line 24c equals it: line 24b, from Form 1062, is zero)',
  withholdingW2: 'Form 1040 line 25a',
  withholding1099: 'Form 1040 line 25b',
  additionalChildTaxCredit: 'Form 1040 line 28 (Schedule 8812 line 27)',
  totalPayments: 'Form 1040 line 33',
  refund: 'Form 1040 line 34 (the amount overpaid; line 35a when all of it is refunded)',
  amountOwed: 'Form 1040 line 37',
};
const KEY_ORDER = Object.keys(FORM_LINES);

const COMMON_UNVERIFIED = [
  'Form 1040 (2026) is a draft (F1040-2026-DFT, "Created 8/19/26"): every line id in formLines may change in the final form. Settled by: the final Form 1040 (2026).',
  'The 2026 Instructions for Form 1040 are not published: the rounding rule, the dependent standard deduction worksheet and the earned income credit rules are read from the final 2025 instructions (I1040-2025) with 2026 amounts from RP-2025-32. Settled by: the final Instructions for Form 1040 (2026) (T-VER-09).',
  'Tax Table / Tax Computation Worksheet figures come from the draft Publication 1040 (2026) (PUB1040-2026-DFT, D-98). Settled by: the final Instructions for Form 1040 (2026) (T-VER-09). The rate schedules in RP-2025-32 (final) agree with every figure used.',
];

const money = (c) => (c === 0 ? '$0' : fmt(c));
const esc = (s) => String(s).replace(/\|/g, '\\|');

function sourcesFor(h, L, extra) {
  const s = ['F1040-2026-DFT', 'PUB1040-2026-DFT', 'RP-2025-32', 'I1040-2025'];
  if (h.w2s.length) s.push('W2-2026');
  if (L.l13a || L.tips || L.ot || L.senior) s.push('SCH1A-2026-DFT');
  if (L.tips || L.ot) s.push('IW2W3-2026');
  if (L.s8812) s.push('SCH8812-2026', 'SCH8812-INSTR-2026-DFT');
  if (L.s8812 && L.s8812.l27) s.push('SCH3A-2026-DFT');
  if (h.f1099Int.length) s.push('F1099INT-2024', 'I1099INT-2026-DFT');
  if (h.f1099Div.length) s.push('F1099DIV-2024');
  return [...new Set([...s, ...extra])];
}

function unverifiedFor(h, L, extra) {
  const u = [...COMMON_UNVERIFIED];
  if (L.qd) u.push('The 2026 Qualified Dividends and Capital Gain Tax Worksheet is not published: its layout is the 2025 worksheet (I1040-2025 p.38) with the 2026 amounts of lines 6 and 13 from RP-2025-32 p.13. Settled by: the final Instructions for Form 1040 (2026).');
  if (L.tips || L.ot || L.senior) u.push('Schedule 1-A (2026) is a draft (SCH1A-2026-DFT, "Created 6/16/26") and the 2026 Instructions for Schedule 1-A are not published: the rules are read from the final 2025 instructions (I1040-2025 pp.101-110, tax year 2025). Settled by: the final 2026 Schedule 1-A and its instructions.');
  if (L.tips || L.ot) u.push('How box 12 codes TP and TT and box 14b reach Schedule 1-A lines 4 and 16 rests on the form\'s own column headings (SCH1A-2026-DFT) and on the final 2026 W-2 instructions (IW2W3-2026); the 2026 instructions for those lines are not published. v1 refuses codes TP and TT until D-45 is lifted.');
  if (L.s8812) u.push('The 2026 Instructions for Schedule 8812 and Schedule 3-A (2026) are drafts (SCH8812-INSTR-2026-DFT, "Aug 18, 2026"; SCH3A-2026-DFT, "Created 6/24/26"); the Schedule 8812 form (SCH8812-2026) is final. Settled by: the final 2026 instructions.');
  if (h.f1099Div.some((d) => d.box2aCapGainDistributions)) u.push('Whether v1 supports 1099-DIV box 2a is an open scope question (SCOPE.md section 6); the reporting rule used is I1040-2025 p.31 (2025 text).');
  return [...u, ...extra];
}

function buildJson(fx, r, eic, alts) {
  const h = fx.input;
  const tags = [...fx.tags];
  const expected = {};
  for (const k of KEY_ORDER) expected[k] = r.x[k];
  expected.formLines = Object.fromEntries(KEY_ORDER.map((k) => [k, FORM_LINES[k]]));
  const j = {
    fixtureId: fx.id,
    title: fx.title,
    tags,
    coverageRows: fx.rows.split(','),
    status: 'DRAFT-BASED',
    unverified: unverifiedFor(h, r.L, fx.extraUnverified),
    sources: sourcesFor(h, r.L, fx.extraSources),
    input: h,
    expected,
    earnedIncomeCredit: { eligible: false, test: eic.test, value: eic.value ?? null, limit: eic.limit ?? null },
  };
  if (alts) j.alternatives = alts;
  return j;
}

// ------------------------------------------------------------------------------------------------
// Worksheet text
// ------------------------------------------------------------------------------------------------
const QD_LABEL = {
  1: 'Taxable income (Form 1040 line 15)', 2: 'Qualified dividends (line 3a)', 3: 'Not filing Schedule D: amount from line 7a', 4: 'Add lines 2 and 3',
  5: 'Subtract line 4 from line 1', 6: 'Top of the 0% band (RP-2025-32 p.13)', 7: 'Smaller of line 1 or line 6', 8: 'Smaller of line 5 or line 7', 9: 'Subtract line 8 from line 7: taxed at 0%',
  10: 'Smaller of line 1 or line 4', 11: 'Amount from line 9', 12: 'Subtract line 11 from line 10', 13: 'Top of the 15% band (RP-2025-32 p.13)', 14: 'Smaller of line 1 or line 13',
  15: 'Add lines 5 and 9', 16: 'Subtract line 15 from line 14', 17: 'Smaller of line 12 or line 16', 18: 'Multiply line 17 by 15%', 19: 'Add lines 9 and 17', 20: 'Subtract line 19 from line 10',
  21: 'Multiply line 20 by 20%', 22: 'Tax on line 5 (Tax Table or Tax Computation Worksheet)', 23: 'Add lines 18, 21 and 22', 24: 'Tax on line 1 (same method)', 25: 'Smaller of line 23 or line 24 -> Form 1040 line 16',
};

function howTax(c, st) {
  const o = ordinary(c, st);
  return o.how === 'table' ? `Tax Table row ${fmt(o.row.atLeast)} to under ${fmt(o.row.butLess)} = ${fmt(o.tax)}` : `Tax Computation Worksheet = ${fmt(o.tax)}`;
}

function quotesFor(fx, L) {
  const t = new Set(fx.tags);
  const out = [];
  if (t.has('senior-deduction')) out.push(...Q.senior);
  if (t.has('qualified-tips')) out.push(...Q.tips);
  if (t.has('qualified-overtime')) out.push(...Q.overtime);
  if (L.s8812) out.push(...Q.credits.filter((q) => (q[0] !== 'SCH8812-2026' || L.s8812.l16a !== undefined) && (q[0] !== 'SCH3A-2026-DFT' || L.s8812.l27)));
  if (L.depLines) out.push(...Q.dependent);
  if (L.boxes) out.push(...Q.addl);
  if (t.has('rounding')) out.push(...Q.rounding);
  if (t.has('unearned-income')) out.push(...Q.kiddie);
  return out;
}

function ceilingStatement(h, L) {
  const joint = h.filingStatus === 'marriedFilingJointly';
  const box5 = {};
  for (const w of h.w2s) box5[w.owner] = (box5[w.owner] ?? 0) + w.box5MedicareWages;
  const maxBox5 = Math.max(0, ...Object.values(box5));
  return `**Income ceiling (D-60):** AGI ${fmt(L.l11)} is not above ${joint ? '$250,000' : '$200,000'}; the largest total of box 5 for one person is ${fmt(maxBox5)} (limit $200,000); every W-2 shows box 4 = 6.2% and box 6 = 1.45% of the wage boxes, so no Additional Medicare Tax is withheld.`;
}

function worksheet(fx, r, eic, alts) {
  const h = fx.input;
  const { x, L, steps } = r;
  const j = buildJson(fx, r, eic, alts);
  const o = [];
  o.push(`# ${fx.id}: ${fx.title}`);
  o.push('');
  o.push(`**Status: DRAFT-BASED.** Sources: ${j.sources.join(', ')}.`);
  o.push('');
  o.push(`**Tags:** ${fx.tags.join(', ')}. **Coverage rows (T-VER-01):** ${fx.rows}.`);
  o.push('');
  o.push('## The household');
  o.push('');
  o.push(fx.desc);
  for (const n of fx.notes) o.push('', `*Note:* ${n}`);
  o.push('');
  if (h.f1099Int.some((i) => i.box3TreasuryInterest)) o.push('', '*Note:* Form 1099-INT box 3 (Treasury and savings bond interest) is exempt from state and local tax but is taxed federally; it is assumed fully taxable (no savings bond education exclusion, Form 8815) (F1099INT-2024 p.5 box 3).');
  if (L.l2b > 150_000) o.push('', '*Note:* Taxable interest is over $1,500, so Schedule B (Form 1040) is also filed (I1040-2025 p.25 "Line 2b"); it changes no amount.');
  if (h.dependents.childTaxCreditChildren + h.dependents.otherDependents > 0) o.push('', '*Note:* Every dependent claimed is assumed to meet the dependency tests, to be a U.S. citizen with a valid SSN (or, for the credit for other dependents, an SSN or ITIN), and the children to be under 17 at the end of 2026; the dependents checklist is outside this card (SCH8812-INSTR-2026-DFT p.3-4 (PDF) states the conditions).');
  o.push(`Filing status: ${STATUS_LABEL[h.filingStatus]}. Primary: ${flags(h.primary)}.${h.spouse ? ` Spouse: ${flags(h.spouse)}.` : ''} Dependents: ${h.dependents.childTaxCreditChildren} child${h.dependents.childTaxCreditChildren === 1 ? '' : 'ren'} under 17 with valid SSNs (child tax credit), ${h.dependents.otherDependents} other dependent${h.dependents.otherDependents === 1 ? '' : 's'} (credit for other dependents). Everyone has a valid social security number and is a U.S. citizen. All names and payers are fictional.`);
  o.push('');
  o.push('## Documents');
  o.push('');
  if (h.w2s.length) {
    o.push('| W-2 | Owner | Box 1 | Box 2 | Box 3 | Box 4 | Box 5 | Box 6 | Box 7 | Box 12 | Box 14b |');
    o.push('|---|---|---|---|---|---|---|---|---|---|---|');
    for (const w of h.w2s) o.push(`| ${w.id} | ${w.owner} | ${fmt(w.box1Wages)} | ${fmt(w.box2FederalWithheld)} | ${fmt(w.box3SsWages)} | ${fmt(w.box4SsWithheld)} | ${fmt(w.box5MedicareWages)} | ${fmt(w.box6MedicareWithheld)} | ${w.box7SsTips ? fmt(w.box7SsTips) : ''} | ${w.box12.map((b) => `${b.code} ${fmt(b.amount)}`).join(', ')} | ${(w.box14b ?? []).join(', ')} |`);
    o.push('');
  }
  if (h.f1099Int.length) {
    o.push('| 1099-INT | Payer | Box 1 | Box 3 | Box 4 | Box 8 |', '|---|---|---|---|---|---|');
    for (const i of h.f1099Int) o.push(`| ${i.id} | ${i.owner} | ${fmt(i.box1Interest)} | ${i.box3TreasuryInterest ? fmt(i.box3TreasuryInterest) : ''} | ${i.box4FederalWithheld ? fmt(i.box4FederalWithheld) : ''} | ${i.box8TaxExemptInterest ? fmt(i.box8TaxExemptInterest) : ''} |`);
    o.push('');
  }
  if (h.f1099Div.length) {
    o.push('| 1099-DIV | Owner | Box 1a | Box 1b | Box 2a | Box 4 | Box 12 |', '|---|---|---|---|---|---|---|');
    for (const d of h.f1099Div) o.push(`| ${d.id} | ${d.owner} | ${fmt(d.box1aOrdinary)} | ${fmt(d.box1bQualified)} | ${d.box2aCapGainDistributions ? fmt(d.box2aCapGainDistributions) : ''} | ${d.box4FederalWithheld ? fmt(d.box4FederalWithheld) : ''} | ${d.box12ExemptInterestDividends ? fmt(d.box12ExemptInterestDividends) : ''} |`);
    o.push('');
  }
  if (!h.w2s.length && !h.f1099Int.length && !h.f1099Div.length) o.push('No documents.', '');
  o.push('Convention (D-97): the filer rounds every amount to whole dollars; a line that adds several amounts adds them with their cents and rounds only the total.');
  o.push('');
  o.push('## Every step, in order');
  o.push('');
  o.push('| Form line (2026 draft) | Step | Working | Amount | Source |');
  o.push('|---|---|---|---|---|');
  for (const s of steps) o.push(`| ${esc(s.line)} | ${esc(s.what)} | ${esc(s.calc)} | ${money(s.value)} | ${esc(s.cite)} |`);
  o.push('');
  if (L.qd) {
    o.push('### Qualified Dividends and Capital Gain Tax Worksheet, line by line');
    o.push('');
    o.push('| Line | Meaning | Amount |', '|---|---|---|');
    for (const [k, v] of L.qd.lines) {
      const extra = k === 22 ? ` (${howTax(L.qd.l[5], h.filingStatus)})` : k === 24 ? ` (${howTax(L.qd.l[1], h.filingStatus)})` : '';
      o.push(`| ${k} | ${QD_LABEL[k]}${extra} | ${money(v)} |`);
    }
    o.push('');
  }
  o.push('## Second route: tests/reference/tax2026 (T-VER-02)');
  o.push('');
  const st = h.filingStatus;
  if (L.qd) {
    const rr = ref.qualifiedDividendsTax({ taxableIncomeCents: L.l15, qualifiedDividendsCents: L.l3a, capitalGainDistributionsCents: L.l7a, status: st }, { rounding: 'dollars' });
    o.push(`\`qualifiedDividendsTax({ taxableIncomeCents: ${L.l15}, qualifiedDividendsCents: ${L.l3a}, capitalGainDistributionsCents: ${L.l7a}, status: '${st}' }, { rounding: 'dollars' })\` gives ${fmt(rr.tax)}, and all 25 worksheet lines equal the table above.`);
  } else {
    const rr = ref.ordinaryTax(L.l15, st, { rounding: 'dollars' });
    o.push(`\`ordinaryTax(${L.l15}, '${st}', { rounding: 'dollars' })\` gives ${fmt(rr)}, equal to line 16 above (${fmt(L.l16)}).${L.taxHow.how === 'worksheet' ? ` The section 1(j) rate schedule (RP-2025-32 pp.10-11) gives ${fmt(L.taxHow.schedule)} for the same income.` : ''}`);
  }
  o.push('');
  o.push('## Statements');
  o.push('');
  o.push(`- **Earned income credit:** ${eic.text.replace(/^Not eligible for the earned income credit: /, 'Not eligible: ')}`);
  const codes = [...new Set(h.w2s.flatMap((w) => w.box12.map((b) => b.code)))];
  o.push(`- **Class R (refuse) items:** none applies. Income is only from the Form W-2, Form 1099-INT and Form 1099-DIV items listed above; the filing status is ${STATUS_LABEL[h.filingStatus]} (not married filing separately, not qualifying surviving spouse); no W-2 box 8, 10, 11 or statutory-employee entry; box 12 codes present: ${codes.length ? codes.join(', ') : 'none'}${codes.some((c) => c === 'TP' || c === 'TT') ? ' (v1 refuses TP and TT until the architect lifts D-45, hence the scopePending tag)' : ''}; no 1099-INT box 9 to 13 or 1099-DIV box 2b to 2d, 9, 10, 13 entry.`);
  o.push(`- **Class C (conservative) items:** none applies. The household takes the standard deduction and has no education, child-care, retirement-contribution${L.s8812?.partIIB ? ' (see the note above: a box 12 code D deferral is present and the saver\'s credit is zero)' : ''}, student-loan-interest, charitable (Form 1040 line 12f is zero), vehicle-loan-interest, estimated-payment or foreign-tax item, and it does not itemize.`);
  o.push(`- ${ceilingStatement(h, L)}`);
  o.push('');
  const qs = quotesFor(fx, L);
  if (qs.length) {
    o.push(fx.tags.includes('newLaw') ? '## Sentences relied on (new for 2026 law)' : '## Sentences relied on');
    o.push('');
    for (const [id, page, text, note] of qs) o.push(`- ${id} p.${page} (${note}): "${text}"`);
    o.push('');
  }
  o.push('## Result');
  o.push('');
  o.push('| Amount | Value | Form line |', '|---|---|---|');
  for (const k of KEY_ORDER) o.push(`| ${k} | ${money(x[k])} | ${esc(FORM_LINES[k])} |`);
  o.push('');
  if (alts) {
    o.push('## More than one result is allowed by the instructions');
    o.push('');
    o.push('The instructions let a filer round to whole dollars or not round at all (I1040-2025 p.23). The whole-dollar result above is the expected value (D-97). The other permitted choice gives:');
    o.push('');
    o.push('| Choice | Taxable income | Tax | Total payments | Refund | Amount owed |', '|---|---|---|---|---|---|');
    o.push(`| **Round to whole dollars (expected)** | ${fmt(x.taxableIncome)} | ${fmt(x.totalTax)} | ${fmt(x.totalPayments)} | ${fmt(x.refund)} | ${fmt(x.amountOwed)} |`);
    for (const a of alts) o.push(`| ${esc(a.choice)} | ${fmt(a.produces.taxableIncome)} | ${fmt(a.produces.totalTax)} | ${fmt(a.produces.totalPayments)} | ${fmt(a.produces.refund)} | ${fmt(a.produces.amountOwed)} |`);
    o.push('');
    for (const a of alts) o.push(`- ${a.choice}: ${a.rule}`);
    if (fx.altNote) o.push('', fx.altNote);
    o.push('');
  }
  o.push('## What is draft-based');
  o.push('');
  for (const u of j.unverified) o.push(`- ${u}`);
  o.push('');
  return o.join('\n');
}

function flags(p) {
  const f = [];
  if (p.age65OrOlder) f.push('born before January 2, 1962 (65 or older)');
  if (p.blind) f.push('blind');
  if (p.claimedOnAnotherReturn) f.push('can be claimed as a dependent');
  return f.length ? f.join(', ') : 'under 65, not blind, cannot be claimed as a dependent';
}

// ------------------------------------------------------------------------------------------------
// Build
// ------------------------------------------------------------------------------------------------
const index = [];
for (const fx of [...FIXTURES].sort((a, b) => a.id.localeCompare(b.id))) {
  const r = work(fx.input);
  const { L, x } = r;
  if (fx.ti !== undefined && L.l15 !== fx.ti) throw new Error(`${fx.id}: taxable income ${L.l15} is not the target ${fx.ti}`);
  // Second route.
  const st = fx.input.filingStatus;
  if (L.qd) {
    const rr = ref.qualifiedDividendsTax({ taxableIncomeCents: L.l15, qualifiedDividendsCents: L.l3a, capitalGainDistributionsCents: L.l7a, status: st }, { rounding: 'dollars' });
    if (rr.tax !== L.l16) throw new Error(`${fx.id}: worksheet tax ${L.l16} differs from tax2026 ${rr.tax}`);
    for (const [k, v] of L.qd.lines) if (rr.lines[`line${k}`] !== v) throw new Error(`${fx.id}: QDCG line ${k}: ${v} vs tax2026 ${rr.lines[`line${k}`]}`);
  } else {
    const rr = ref.ordinaryTax(L.l15, st, { rounding: 'dollars' });
    if (rr !== L.l16) throw new Error(`${fx.id}: tax ${L.l16} differs from tax2026 ${rr}`);
    if (L.taxHow.how === 'worksheet' && L.taxHow.schedule !== L.l16) throw new Error(`${fx.id}: worksheet ${L.l16} differs from the rate schedule ${L.taxHow.schedule}`);
  }
  if (x.seniorDeduction > 0 && !fx.tags.includes('senior-deduction')) fx.tags.push('newLaw', 'senior-deduction');
  const eic = eicReason(fx.input, L);
  if (eic.eligible) throw new Error(`${fx.id}: ${eic.text}`);
  // Alternatives (rounding fixtures only).
  let alts;
  if (fx.alt) {
    const n = noRounding(fx.input);
    const rr = ref.ordinaryTax(n.taxableIncome, st, { rounding: 'none' });
    if (rr !== n.taxBeforeCredits) throw new Error(`${fx.id}: no-rounding tax ${n.taxBeforeCredits} differs from tax2026 ${rr}`);
    alts = [{
      choice: 'Do not round: enter every amount with its cents',
      rule: 'I1040-2025 p.23 says a filer "can round off cents"; a filer who does not round enters cents (with the decimal point) and finds the Tax Table row that holds the exact taxable income.',
      produces: { wages: n.wages, agi: n.agi, taxableIncome: n.taxableIncome, taxBeforeCredits: n.taxBeforeCredits, totalTax: n.totalTax, totalPayments: n.totalPayments, refund: n.refund, amountOwed: n.amountOwed },
    }];
  }
  const eicOut = eic;
  const json = buildJson(fx, r, eicOut, alts);
  fs.writeFileSync(path.join(OUT, `${fx.id}.json`), JSON.stringify(json, null, 2) + '\n');
  fs.writeFileSync(path.join(OUT, `${fx.id}.worksheet.md`), worksheet(fx, r, eicOut, alts));
  index.push({ fx, x, L, json });
}

// ------------------------------------------------------------------------------------------------
// INDEX.md
// ------------------------------------------------------------------------------------------------
const rowsTitle = {
  A: 'A. The tax line (bracket edges, top of the Tax Table, lowest rows, zero taxable income)',
  B: 'B. The person (65 or older, blind, both, one spouse 65+, claimed as a dependent)',
  C: 'C. Income (interest, tax-exempt interest, dividends, qualified dividends, box 2a)',
  D: 'D. Credits (child tax credit, additional child tax credit, credit for other dependents)',
  E: 'E. Deductions new for 2026 (senior, tips, overtime), all tagged newLaw',
  F: 'F. Payments (refund, amount owed, 1099 withholding, two W-2s, one W-2 each)',
  G: 'G. Rounding',
};
const lines = [];
lines.push('# T-VER-01 hand-worked 2026 returns: index', '');
lines.push(`${index.length} fixtures. Every one is **DRAFT-BASED**: the 2026 Form 1040 is a draft (line ids), the 2026 Instructions for Form 1040 are not published (rounding text, standard deduction worksheet, earned income credit rules come from the 2025 final instructions), and the 2026 Tax Table and Tax Computation Worksheet are the draft Publication 1040 (D-98). Nothing here is VERIFIED. **0 VERIFIED, ${index.length} DRAFT-BASED, 0 UNVERIFIED.** Each worksheet ends with the list of what is draft-based and which document settles it (the final Instructions for Form 1040 (2026), T-VER-09, and for Schedule 1-A the final 2026 Schedule 1-A and instructions).`, '');
const nNew = index.filter((e) => e.fx.tags.includes('newLaw')).length;
const nPend = index.filter((e) => e.fx.tags.includes('scopePending')).length;
lines.push(`Tags: **newLaw** on ${nNew} fixtures; **scopePending** on ${nPend} fixtures (tips and overtime codes TP and TT, and 1099-DIV box 2a).`, '');
lines.push('Convention: whole-dollar filer (D-97). Every expected value is in integer cents in the JSON file; `node tests/fixtures/hand/check.mjs` validates the shape and recomputes the money identities and the tax with `tests/reference/tax2026`.', '');
lines.push('## Fixtures', '');
lines.push('| Id | Title | Rows | Status | Tags of note |', '|---|---|---|---|---|');
for (const e of index) {
  const t = e.fx.tags.filter((x) => ['newLaw', 'scopePending'].includes(x)).join(', ');
  lines.push(`| [${e.fx.id}](${e.fx.id}.worksheet.md) | ${esc(e.fx.title)} | ${e.fx.rows} | DRAFT-BASED | ${t} |`);
}
lines.push('', '## Coverage by row', '');
for (const k of Object.keys(rowsTitle)) {
  const ids = index.filter((e) => e.fx.rows.split(',').includes(k)).map((e) => e.fx.id);
  lines.push(`**${rowsTitle[k]}**: ${ids.join(', ')}`, '');
}
lines.push('Detail, in the order of the card:', '');
const by = (tag) => index.filter((e) => e.fx.tags.includes(tag)).map((e) => e.fx.id).join(', ') || 'none';
lines.push('| Card item | Fixtures |', '|---|---|');
const detail = [
  ['A. bracket edge, single 12,400 / 50,400 / 105,700 (below, at, above)', 'H01 H02 H03 / H04 H05 H06 / H09 H10 H11'],
  ['A. bracket edge, joint 24,800 / 100,800 / 211,400', 'H12 H13 H14 / H17 H18 H19 / H20 H21 H22'],
  ['A. bracket edge, head of household 17,700 / 67,450 / 105,700', 'H23 H24 H25 / H26 H27 H28 / H31 H32 H33'],
  ['A. just below and at the top of the Tax Table ($99,999 and $100,000), each status', 'single H07 H08; joint H15 H16; head of household H29 H30'],
  ['A. lowest Tax Table rows (rows $0-5, $5-15, $15-25, $25-50)', 'H34 (taxable income $0, row 0-5), H36 ($12), H37 ($22), H38 ($30)'],
  ['A. zero taxable income; income below the standard deduction with tax withheld', 'H34 H35 H39 H40 H41'],
  ['B. age 65 or older; blind; both; one spouse 65+', 'age 65+: H02 H39 H41 H42 H52-H54; blind: H03 H24 H37; one filer both 65+ and blind: H67; one spouse 65+: H13 H55; both spouses 65+: H56'],
  ['B and C. a dependent filer with wages, interest and dividends, unearned income below the Form 8615 threshold', 'H68 (earned income + $450 branch, taxable income $1,450)'],
  ['B. claimed as a dependent, three branches of the worksheet', 'line 2 "No" ($1,350): H34; earned income + $450: H35; capped at the basic amount: H36 H38; capped + additional for blindness (line 4b): H37'],
  ['C. interest only (1099-INT boxes 1 and 3); wages with tax-exempt interest (box 8)', 'H41 H42; H04 H43'],
  ['C. wages with dividends, none qualified', 'H06 H43 H66'],
  ['C. qualified dividends: 0% band; straddling 15%; taxable income above the Tax Table range', 'H44; H45; H46'],
  ['C. 1099-DIV box 2a only (scopePending)', 'H47 H48'],
  ['D. child tax credit: one child; two children; three children', 'one: H19 H20 H26 H27 H28 H31 H33; two: H22 H29 H49 H50; three: H21 H51'],
  ['D. refundable additional child tax credit (Part II-A), tax smaller than the credit', 'H49 (unused credit binds); H50 (15% of earned income binds)'],
  ['D. Part II-B larger than Part II-A, boxes 3-6 not a fixed percentage of box 1', 'H51'],
  ['D. credit for other dependents alone; together with the child tax credit', 'H14 H23 H24 H25 H30 H32; H22'],
  ['E. senior: below, inside, beyond the phase-out; one eligible spouse; two', 'H52; H53; H54; H55; H56'],
  ['E. qualified tips: below the cap, at the cap, inside the phase-out', 'H57; H58; H59'],
  ['E. qualified overtime: below the cap, at the cap, joint', 'H60; H61; H62'],
  ['E. tips and overtime on the same return', 'H63'],
  ['F. withholding larger than the tax (refund); smaller (amount owed); equal', `refund: ${index.filter((e) => e.x.refund > 0).length} fixtures (for example ${index.filter((e) => e.x.refund > 0).slice(0, 4).map((e) => e.fx.id).join(', ')}); owed: ${index.filter((e) => e.x.amountOwed > 0).length} fixtures (for example ${index.filter((e) => e.x.amountOwed > 0).slice(0, 4).map((e) => e.fx.id).join(', ')}); exactly equal: ${index.filter((e) => e.x.refund === 0 && e.x.amountOwed === 0).map((e) => e.fx.id).join(', ')}`],
  ['F. federal withholding on a 1099 (box 4)', 'H41 H42 H46'],
  ['F. two W-2s for one person; a joint return with one W-2 each', 'H05 H64; every joint fixture (H12-H22 H40 H48 H55 H56 H62 H65)'],
  ['G. rounding with cents in the inputs (three fixtures)', 'H64 (add with cents, round the total); H65 (the published $25,300 example: $2,543 against $2,537); H66 (half-dollar edges)'],
];
for (const [a, b] of detail) lines.push(`| ${esc(a)} | ${esc(b)} |`);
lines.push('', '## Rows or parts not covered, and why', '');
lines.push('- **Bracket edges above the ones listed.** Under the D-60 ceiling (AGI at most $200,000; $250,000 joint) taxable income cannot reach the 24%/32% edge of $201,775 (single) or $201,750 (head of household): the most a single or head-of-household filer can have is $200,000 less the standard deduction. A joint return can reach $211,400 (22%/24%, covered by H20-H22) but not $403,550. The 32%, 35% and 37% edges are out of reach for every status.');
lines.push('- **Qualified tips or overtime inside the phase-out, joint return.** The phase-out starts at MAGI of $300,000 (SCH1A-2026-DFT lines 11 and 23), above the $250,000 ceiling for a joint return (D-60), so no in-scope joint household can reach it. The single-filer version for tips is covered (H59); the card does not ask for an overtime phase-out.');
lines.push('- **Senior deduction beyond its phase-out, joint return.** With one or two eligible spouses the $6,000 per person is gone only at MAGI of $250,000 or more (6% x $100,000 = $6,000), which is the D-60 ceiling itself and leaves no room to spare, so it is not built. The joint "inside the phase-out" case with two eligible spouses is covered (H56); "beyond" is covered for a single filer (H54).');
lines.push('- **Married filing separately** (tips and overtime denied): not built, as the card says (D-44).');
lines.push('- **Tips deduction at the cap with MAGI inside the phase-out, tips above the cap, and the box 12 code TP with a box 14b code of 000:** not built. They add nothing the listed fixtures do not test (cap: H58; phase-out: H59). A W-2 with code 000 in box 14b mixes qualifying and non-qualifying tips and cannot be resolved from the W-2 alone (IW2W3-2026 PDF p.24), so no expected value can be derived without more information.');
lines.push('- **Earned income credit** is not computed in any fixture (v1 does not compute it, D-46); each worksheet states why the household is not eligible.');
lines.push('');
fs.writeFileSync(path.join(OUT, 'INDEX.md'), lines.join('\n'));
console.log(`built ${index.length} fixtures into ${OUT}`);
