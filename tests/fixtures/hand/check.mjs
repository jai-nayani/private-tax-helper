// @ts-check
/**
 * Checks the hand-worked fixtures (T-VER-01). Node built-ins only; run:
 *     node tests/fixtures/hand/check.mjs
 * Exit code 0 only if every check passes.
 *
 * What it checks, for every Hnn.json:
 *   1. the shape of the card (fields, types, filing status, spouse only on a joint return, ...);
 *   2. every money value is an integer number of cents (no floats, no strings);
 *   3. refund and amountOwed are never both above zero, and totalPayments - totalTax = refund - amountOwed;
 *   4. every source id is in tests/sources/SOURCES.md (and each register row's file exists with its SHA-256);
 *   5. the household is inside what the card allows (D-60 ceiling, no refused box 12 code, no MFS/QSS);
 *   6. every expected amount is recomputed from the input by code written separately from the
 *      generator (tools/rules.mjs), with the tax taken from tests/reference/tax2026 in 'dollars'
 *      mode (and, below $100,000, from the printed Tax Table data), and compared;
 *   7. the stated reason for no earned income credit is true for the numbers;
 *   8. newLaw and scopePending tags are on every fixture that needs them; every DRAFT-BASED
 *      fixture names what settles it; the worksheet and the index exist and show the tax.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as ref from '../../reference/tax2026/tax.mjs';

const HERE = import.meta.dirname;
const SOURCES_MD = path.resolve(HERE, '../../sources/SOURCES.md');
const SOURCES_DIR = path.resolve(HERE, '../../sources');
const errors = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);

// ------------------------------------------------------------------ sources register
const sourceIds = new Set();
{
  const md = fs.readFileSync(SOURCES_MD, 'utf8');
  for (const line of md.split('\n')) {
    if (!line.startsWith('|')) continue;
    const c = line.split('|').slice(1, -1).map((x) => x.trim());
    if (c.length < 8 || !/^[A-Z][A-Z0-9-]+$/.test(c[0])) continue;
    sourceIds.add(c[0]);
    const file = /`([^`]+)`/.exec(c[5])?.[1];
    const sha = /`([0-9a-f]{64})`/.exec(c[7])?.[1];
    if (!file || !sha) { fail(`SOURCES.md ${c[0]}`, 'row has no file or SHA-256'); continue; }
    const fp = path.join(SOURCES_DIR, file);
    if (!fs.existsSync(fp)) { fail(`SOURCES.md ${c[0]}`, `file ${file} is missing`); continue; }
    const got = crypto.createHash('sha256').update(fs.readFileSync(fp)).digest('hex');
    if (got !== sha) fail(`SOURCES.md ${c[0]}`, `SHA-256 of ${file} is ${got}, the register says ${sha}`);
  }
}

// ------------------------------------------------------------------ helpers
const isInt = (v) => typeof v === 'number' && Number.isSafeInteger(v);
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const sum = (a) => a.reduce((x, y) => x + y, 0);
/** Round non-negative cents to whole dollars, half up (I1040-2025 p.23). */
const roundDollar = (c) => Math.floor((c + 50) / 100) * 100;
const dollars = (c) => `$${String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

const STATUSES = ['single', 'marriedFilingJointly', 'headOfHousehold'];
const EXPECTED_KEYS = ['wages', 'taxableInterest', 'taxExemptInterest', 'ordinaryDividends', 'qualifiedDividends', 'capitalGainDistributions', 'totalIncome', 'adjustments', 'agi', 'standardDeduction', 'tipsDeduction', 'overtimeDeduction', 'seniorDeduction', 'totalDeductions', 'taxableIncome', 'taxBeforeCredits', 'nonrefundableChildAndDependentCredits', 'totalTax', 'withholdingW2', 'withholding1099', 'additionalChildTaxCredit', 'totalPayments', 'refund', 'amountOwed'];
const ALLOWED_BOX12 = new Set(['D', 'TP', 'TT']); // D: SCOPE.md class I; TP, TT: refused by v1 until D-45 is lifted (fixtures tagged scopePending)

// ------------------------------------------------------------------ shape
function checkPerson(where, p) {
  if (!isObj(p)) return fail(where, 'must be an object');
  for (const k of ['age65OrOlder', 'blind', 'claimedOnAnotherReturn', 'hasValidSsn']) if (typeof p[k] !== 'boolean') fail(where, `${k} must be a boolean`);
  if (p.seniorDeductionEligible !== undefined && typeof p.seniorDeductionEligible !== 'boolean') fail(where, 'seniorDeductionEligible must be a boolean');
}
function checkMoney(where, o, keys, optional = []) {
  for (const k of keys) if (!isInt(o[k])) fail(where, `${k} must be an integer number of cents, got ${JSON.stringify(o[k])}`);
  for (const k of optional) if (o[k] !== undefined && !isInt(o[k])) fail(where, `${k} must be an integer number of cents, got ${JSON.stringify(o[k])}`);
}
function checkShape(f, where) {
  for (const k of ['fixtureId', 'title', 'status']) if (typeof f[k] !== 'string' || !f[k]) fail(where, `${k} must be a non-empty string`);
  if (!Array.isArray(f.tags) || !f.tags.every((t) => typeof t === 'string')) fail(where, 'tags must be an array of strings');
  if (!['VERIFIED', 'DRAFT-BASED', 'UNVERIFIED'].includes(f.status)) fail(where, `status must be VERIFIED, DRAFT-BASED or UNVERIFIED, got ${f.status}`);
  if (!Array.isArray(f.unverified) || !f.unverified.every((t) => typeof t === 'string')) fail(where, 'unverified must be an array of strings');
  if (!Array.isArray(f.sources) || !f.sources.length) fail(where, 'sources must be a non-empty array');
  else for (const s of f.sources) if (!sourceIds.has(s)) fail(where, `source id ${s} is not in tests/sources/SOURCES.md`);
  if (!Array.isArray(f.coverageRows) || !f.coverageRows.every((r) => /^[A-G]$/.test(r))) fail(where, 'coverageRows must list rows A to G');
  const i = f.input;
  if (!isObj(i)) return fail(where, 'input must be an object');
  if (i.schemaVersion !== 1) fail(where, 'input.schemaVersion must be 1');
  if (i.taxYear !== 2026) fail(where, 'input.taxYear must be 2026');
  if (!STATUSES.includes(i.filingStatus)) fail(where, `filingStatus ${i.filingStatus} is not single, marriedFilingJointly or headOfHousehold (D-44)`);
  checkPerson(`${where} input.primary`, i.primary);
  if (i.filingStatus === 'marriedFilingJointly') { if (!i.spouse) fail(where, 'a joint return needs a spouse'); else checkPerson(`${where} input.spouse`, i.spouse); }
  else if (i.spouse !== undefined) fail(where, 'spouse is present only on a joint return');
  if (!isObj(i.dependents) || !Number.isInteger(i.dependents.childTaxCreditChildren) || !Number.isInteger(i.dependents.otherDependents) || i.dependents.childTaxCreditChildren < 0 || i.dependents.otherDependents < 0) fail(where, 'dependents must hold two non-negative integer counts');
  for (const [name, arr] of [['w2s', i.w2s], ['f1099Int', i.f1099Int], ['f1099Div', i.f1099Div]]) if (!Array.isArray(arr)) fail(where, `${name} must be an array`);
  const owners = i.filingStatus === 'marriedFilingJointly' ? ['primary', 'spouse'] : ['primary'];
  for (const w of i.w2s ?? []) {
    const wh = `${where} W-2 ${w.id}`;
    if (typeof w.id !== 'string') fail(wh, 'id must be a string');
    if (!owners.includes(w.owner)) fail(wh, `owner ${w.owner} is not a person on this return`);
    checkMoney(wh, w, ['box1Wages', 'box2FederalWithheld', 'box3SsWages', 'box4SsWithheld', 'box5MedicareWages', 'box6MedicareWithheld'], ['box7SsTips']);
    if (!Array.isArray(w.box12)) fail(wh, 'box12 must be an array');
    else for (const b of w.box12) { if (typeof b.code !== 'string') fail(wh, 'box12 code must be a string'); checkMoney(`${wh} box12 ${b.code}`, b, ['amount']); }
    if (!isObj(w.box13) || ['statutoryEmployee', 'retirementPlan', 'thirdPartySickPay'].some((k) => typeof w.box13[k] !== 'boolean')) fail(wh, 'box13 must hold three booleans');
    if (w.box14b !== undefined && !(Array.isArray(w.box14b) && w.box14b.every((c) => typeof c === 'string'))) fail(wh, 'box14b must be an array of strings');
    for (const k of ['tipsQualify', 'overtimeQualifies']) if (w[k] !== undefined && typeof w[k] !== 'boolean') fail(wh, `${k} must be a boolean`);
  }
  for (const n of i.f1099Int ?? []) { const wh = `${where} 1099-INT ${n.id}`; if (![...owners, 'joint'].includes(n.owner)) fail(wh, 'bad owner'); checkMoney(wh, n, ['box1Interest'], ['box3TreasuryInterest', 'box4FederalWithheld', 'box8TaxExemptInterest']); }
  for (const d of i.f1099Div ?? []) {
    const wh = `${where} 1099-DIV ${d.id}`; if (![...owners, 'joint'].includes(d.owner)) fail(wh, 'bad owner');
    checkMoney(wh, d, ['box1aOrdinary', 'box1bQualified'], ['box2aCapGainDistributions', 'box4FederalWithheld', 'box12ExemptInterestDividends']);
    if (d.box1bQualified > d.box1aOrdinary) fail(wh, 'box 1b is part of box 1a and cannot be larger');
  }
  const e = f.expected;
  if (!isObj(e)) return fail(where, 'expected must be an object');
  for (const k of EXPECTED_KEYS) { if (!isInt(e[k])) fail(where, `expected.${k} must be an integer number of cents, got ${JSON.stringify(e[k])}`); else if (e[k] < 0) fail(where, `expected.${k} is negative`); }
  if (!isObj(e.formLines)) fail(where, 'expected.formLines must be an object');
  else for (const k of EXPECTED_KEYS) if (typeof e.formLines[k] !== 'string' || !e.formLines[k]) fail(where, `expected.formLines.${k} must name the form and line`);
  for (const k of Object.keys(e)) if (k !== 'formLines' && !EXPECTED_KEYS.includes(k)) fail(where, `unexpected key expected.${k}`);
}

// ------------------------------------------------------------------ the household is allowed (card, D-44, D-60, SCOPE R classes)
function checkAllowed(f, where) {
  const i = f.input;
  const joint = i.filingStatus === 'marriedFilingJointly';
  const agi = f.expected.agi;
  if (agi > (joint ? 25_000_000 : 20_000_000)) fail(where, `AGI ${dollars(agi)} is above the D-60 ceiling`);
  const box5 = {};
  for (const w of i.w2s) {
    box5[w.owner] = (box5[w.owner] ?? 0) + w.box5MedicareWages;
    if (Math.abs(w.box6MedicareWithheld * 10_000 - w.box5MedicareWages * 145) > 100 * 10_000) fail(where, `W-2 ${w.id}: box 6 is not 1.45% of box 5 within $1 (D-60)`); // integers only: box6 x 10000 against box5 x 145
    if (Math.abs(w.box4SsWithheld * 1_000 - (w.box3SsWages + (w.box7SsTips ?? 0)) * 62) > 100 * 1_000) fail(where, `W-2 ${w.id}: box 4 is not 6.2% of boxes 3 and 7 within $1`);
    for (const b of w.box12) if (!ALLOWED_BOX12.has(b.code)) fail(where, `W-2 ${w.id}: box 12 code ${b.code} is not one the fixtures may use`);
    if (w.box13.statutoryEmployee || w.box13.thirdPartySickPay) fail(where, `W-2 ${w.id}: box 13 statutory employee or third-party sick pay`);
  }
  for (const [o, v] of Object.entries(box5)) if (v > 20_000_000) fail(where, `${o}'s Medicare wages ${dollars(v)} are above $200,000 (D-60)`);
  // a filer who can be claimed as a dependent must stay under the Form 8615 threshold ($2,700 of unearned income), SCOPE.md section 3
  if (i.primary.claimedOnAnotherReturn) {
    const unearned = sum(i.f1099Int.map((n) => n.box1Interest + (n.box3TreasuryInterest ?? 0))) + sum(i.f1099Div.map((d) => d.box1aOrdinary + (d.box2aCapGainDistributions ?? 0)));
    if (unearned > 270_000) fail(where, `a dependent filer has ${dollars(unearned)} of unearned income, above the $2,700 Form 8615 threshold`);
    if (f.tags.includes('dependent-branch-earned-plus-450')) {
      const w = sum(i.w2s.map((x) => x.box1Wages));
      if (!(w + 45_000 > 135_000 && w + 45_000 < BASE[i.filingStatus])) fail(where, 'tagged dependent-branch-earned-plus-450 but earned income + $450 is not between $1,350 and the basic standard deduction');
    }
  }
  // the earned income credit must not be possible, and the stated reason must be true
  const eic = f.earnedIncomeCredit;
  if (!isObj(eic) || eic.eligible !== false) fail(where, 'earnedIncomeCredit.eligible must be false');
}

// ------------------------------------------------------------------ independent recomputation
const BASE = { single: 1_610_000, marriedFilingJointly: 3_220_000, headOfHousehold: 2_415_000 };

function recompute(i) {
  const st = i.filingStatus;
  const joint = st === 'marriedFilingJointly';
  const P = i.primary;
  const S = i.spouse;
  const r = {};
  r.wages = roundDollar(sum(i.w2s.map((w) => w.box1Wages)));
  r.taxableInterest = roundDollar(sum(i.f1099Int.map((n) => n.box1Interest + (n.box3TreasuryInterest ?? 0))));
  r.taxExemptInterest = roundDollar(sum(i.f1099Int.map((n) => n.box8TaxExemptInterest ?? 0)) + sum(i.f1099Div.map((d) => d.box12ExemptInterestDividends ?? 0)));
  r.ordinaryDividends = roundDollar(sum(i.f1099Div.map((d) => d.box1aOrdinary)));
  r.qualifiedDividends = roundDollar(sum(i.f1099Div.map((d) => d.box1bQualified)));
  r.capitalGainDistributions = roundDollar(sum(i.f1099Div.map((d) => d.box2aCapGainDistributions ?? 0)));
  r.totalIncome = r.wages + r.taxableInterest + r.ordinaryDividends + r.capitalGainDistributions;
  r.adjustments = 0;
  r.agi = r.totalIncome - r.adjustments;

  // standard deduction
  const boxes = Number(P.age65OrOlder) + Number(P.blind) + (joint ? Number(S.age65OrOlder) + Number(S.blind) : 0);
  const addl = joint ? 165_000 : 205_000;
  r.standardDeduction = P.claimedOnAnotherReturn
    ? Math.min(BASE[st], Math.max(135_000, r.wages + 45_000)) + boxes * addl
    : BASE[st] + boxes * addl;

  // Schedule 1-A
  const thr = joint ? 30_000_000 : 15_000_000;
  const cut = (magi) => (magi > thr ? Math.floor((magi - thr) / 100_000) * 10_000 : 0);
  const tp = sum(i.w2s.filter((w) => w.tipsQualify).flatMap((w) => w.box12.filter((b) => b.code === 'TP').map((b) => b.amount)));
  const tt = sum(i.w2s.filter((w) => w.overtimeQualifies).flatMap((w) => w.box12.filter((b) => b.code === 'TT').map((b) => b.amount)));
  r.tipsDeduction = Math.max(0, Math.min(tp, 2_500_000) - cut(r.agi));
  r.overtimeDeduction = Math.max(0, Math.min(tt, joint ? 2_500_000 : 1_250_000) - cut(r.agi));
  const seniors = Number(P.age65OrOlder && P.hasValidSsn) + (joint ? Number(S.age65OrOlder && S.hasValidSsn) : 0);
  const over = r.agi - (joint ? 15_000_000 : 7_500_000);
  const each = over <= 0 ? 600_000 : Math.max(0, 600_000 - roundDollar((over / 100) * 6));
  r.seniorDeduction = seniors * each;
  r.totalDeductions = r.standardDeduction + r.tipsDeduction + r.overtimeDeduction + r.seniorDeduction;
  r.taxableIncome = Math.max(0, r.agi - r.totalDeductions);

  // tax: the reference function (T-VER-02), whole-dollar mode
  const useQd = r.qualifiedDividends > 0 || r.capitalGainDistributions > 0;
  r.taxBeforeCredits = useQd
    ? ref.qualifiedDividendsTax({ taxableIncomeCents: r.taxableIncome, qualifiedDividendsCents: r.qualifiedDividends, capitalGainDistributionsCents: r.capitalGainDistributions, status: st }, { rounding: 'dollars' }).tax
    : ref.ordinaryTax(r.taxableIncome, st, { rounding: 'dollars' });

  // Schedule 8812
  const kids = i.dependents.childTaxCreditChildren;
  const others = i.dependents.otherDependents;
  const gross = kids * 220_000 + others * 50_000;
  const above = Math.max(0, r.agi - (joint ? 40_000_000 : 20_000_000));
  const phase = Math.floor((above + 99_999) / 100_000) * 5_000; // Schedule 8812 lines 10 and 11: round up to a multiple of $1,000, then 5%
  const avail = gross > phase ? gross - phase : 0;
  r.nonrefundableChildAndDependentCredits = Math.min(avail, r.taxBeforeCredits);
  r.additionalChildTaxCredit = 0;
  if (kids > 0 && avail > r.nonrefundableChildAndDependentCredits) {
    const unused = avail - r.nonrefundableChildAndDependentCredits;
    const cap = kids * 170_000;
    const line17 = Math.min(unused, cap);
    const fifteen = r.wages > 250_000 ? ((r.wages - 250_000) / 100) * 15 : 0;
    let acc = Math.min(line17, fifteen);
    if (cap >= 510_000 && fifteen < line17) {
      const taxes = roundDollar(sum(i.w2s.map((w) => w.box4SsWithheld + w.box6MedicareWithheld)));
      acc = Math.min(line17, Math.max(fifteen, taxes)); // the earned income credit and Schedule 3 line 11 are zero here
    }
    r.additionalChildTaxCredit = acc;
  }
  r.totalTax = Math.max(0, r.taxBeforeCredits - r.nonrefundableChildAndDependentCredits);
  r.withholdingW2 = roundDollar(sum(i.w2s.map((w) => w.box2FederalWithheld)));
  r.withholding1099 = roundDollar(sum(i.f1099Int.map((n) => n.box4FederalWithheld ?? 0)) + sum(i.f1099Div.map((d) => d.box4FederalWithheld ?? 0)));
  r.totalPayments = r.withholdingW2 + r.withholding1099 + r.additionalChildTaxCredit;
  r.refund = Math.max(0, r.totalPayments - r.totalTax);
  r.amountOwed = Math.max(0, r.totalTax - r.totalPayments);
  return r;
}

/** The stated reason for no earned income credit, recomputed. */
function eicTrue(f, r) {
  const i = f.input;
  const e = f.earnedIncomeCredit;
  const n = Math.min(3, i.dependents.childTaxCreditChildren);
  const end = { 0: [1_954_000, 2_682_000], 1: [5_159_300, 5_886_300], 2: [5_862_900, 6_589_900], 3: [6_297_400, 7_024_400] }[n][i.filingStatus === 'marriedFilingJointly' ? 1 : 0];
  switch (e.test) {
    case 'investmentIncome': return r.taxExemptInterest + r.taxableInterest + r.ordinaryDividends + r.capitalGainDistributions > 1_220_000;
    case 'incomeAtOrAboveLimit': return Math.max(r.agi, r.wages) >= end && e.limit === end;
    case 'claimedAsDependent': return i.primary.claimedOnAnotherReturn && n === 0;
    case 'ageOver64': return n === 0 && i.filingStatus !== 'marriedFilingJointly' && i.primary.age65OrOlder;
    default: return false;
  }
}

// ------------------------------------------------------------------ run
const files = fs.readdirSync(HERE).filter((n) => /^H\d\d\.json$/.test(n)).sort();
const counts = { VERIFIED: 0, 'DRAFT-BASED': 0, UNVERIFIED: 0 };
let newLaw = 0;
let scopePending = 0;
if (!files.length) fail('hand', 'no Hnn.json files');
for (const file of files) {
  const where = file;
  const f = JSON.parse(fs.readFileSync(path.join(HERE, file), 'utf8'));
  if (f.fixtureId !== file.replace('.json', '')) fail(where, `fixtureId ${f.fixtureId} does not match the file name`);
  checkShape(f, where);
  if (errors.some((e) => e.startsWith(where))) continue;
  counts[f.status]++;
  const e = f.expected;
  // identities
  if (e.refund > 0 && e.amountOwed > 0) fail(where, 'refund and amountOwed are both positive');
  if (e.totalPayments - e.totalTax !== e.refund - e.amountOwed) fail(where, `totalPayments - totalTax (${e.totalPayments - e.totalTax}) is not refund - amountOwed (${e.refund - e.amountOwed})`);
  if (e.totalIncome !== e.wages + e.taxableInterest + e.ordinaryDividends + e.capitalGainDistributions) fail(where, 'totalIncome is not wages + taxable interest + ordinary dividends + capital gain distributions');
  if (e.agi !== e.totalIncome - e.adjustments) fail(where, 'agi is not totalIncome - adjustments');
  if (e.totalDeductions !== e.standardDeduction + e.tipsDeduction + e.overtimeDeduction + e.seniorDeduction) fail(where, 'totalDeductions does not add up');
  if (e.taxableIncome !== Math.max(0, e.agi - e.totalDeductions)) fail(where, 'taxableIncome is not agi - totalDeductions, not below zero');
  if (e.qualifiedDividends > e.ordinaryDividends) fail(where, 'qualified dividends exceed ordinary dividends');
  checkAllowed(f, where);
  // recomputation
  const r = recompute(f.input);
  for (const k of EXPECTED_KEYS) if (r[k] !== e[k]) fail(where, `${k}: expected ${e[k]}, recomputed ${r[k]}`);
  if (!eicTrue(f, r)) fail(where, `the stated reason for no earned income credit (${f.earnedIncomeCredit.test}) is not true for these numbers`);
  // tags
  const has = (t) => f.tags.includes(t);
  const usesNew = e.seniorDeduction > 0 || e.tipsDeduction > 0 || e.overtimeDeduction > 0 || f.input.w2s.some((w) => w.box12.some((b) => b.code === 'TP' || b.code === 'TT'));
  if (usesNew && !has('newLaw')) fail(where, 'a 2026 deduction applies but the fixture is not tagged newLaw');
  if (f.input.w2s.some((w) => w.box12.some((b) => b.code === 'TP' || b.code === 'TT')) && !has('scopePending')) fail(where, 'W-2 code TP or TT without the scopePending tag');
  if (f.input.f1099Div.some((d) => d.box2aCapGainDistributions) && !has('scopePending')) fail(where, '1099-DIV box 2a without the scopePending tag');
  if (has('newLaw')) newLaw++;
  if (has('scopePending')) scopePending++;
  // status
  if (f.status !== 'VERIFIED' && !f.unverified.some((u) => /Settled by|settled by|missing/.test(u))) fail(where, 'a DRAFT-BASED or UNVERIFIED fixture must name what settles it or what is missing');
  // alternatives (rounding fixtures)
  if (f.alternatives !== undefined) {
    if (!Array.isArray(f.alternatives) || !f.alternatives.length) fail(where, 'alternatives must be a non-empty array');
    else for (const a of f.alternatives) { if (typeof a.choice !== 'string' || typeof a.rule !== 'string' || !isObj(a.produces)) fail(where, 'each alternative needs choice, rule, produces'); else for (const [k, v] of Object.entries(a.produces)) if (!isInt(v)) fail(where, `alternative ${k} must be integer cents`); }
  }
  if (f.coverageRows.includes('G') && !f.alternatives) fail(where, 'a rounding fixture must give the other result the instructions permit');
  // worksheet shows the tax
  const wsFile = path.join(HERE, file.replace('.json', '.worksheet.md'));
  if (!fs.existsSync(wsFile)) fail(where, 'worksheet is missing');
  else {
    const ws = fs.readFileSync(wsFile, 'utf8');
    if (!ws.includes(`# ${f.fixtureId}:`)) fail(where, 'worksheet has the wrong heading');
    if (!ws.includes(dollars(e.taxBeforeCredits)) && e.taxBeforeCredits !== 0) fail(where, `the worksheet does not show the tax ${dollars(e.taxBeforeCredits)}`);
    if (!/Earned income credit/.test(ws)) fail(where, 'the worksheet lacks the earned income credit statement');
    if (!/Class R/.test(ws) || !/Class C/.test(ws)) fail(where, 'the worksheet lacks the class R and class C statements');
    if (has('newLaw') && !/Sentences relied on/.test(ws)) fail(where, 'a newLaw worksheet must quote the sentences it relies on');
  }
}
// the index
{
  const idx = path.join(HERE, 'INDEX.md');
  if (!fs.existsSync(idx)) fail('INDEX.md', 'missing');
  else {
    const t = fs.readFileSync(idx, 'utf8');
    for (const file of files) if (!t.includes(file.replace('.json', ''))) fail('INDEX.md', `does not list ${file}`);
    for (const row of ['A.', 'B.', 'C.', 'D.', 'E.', 'F.', 'G.']) if (!t.includes(`**${row} `)) fail('INDEX.md', `no coverage line for row ${row}`);
    if (!/Rows or parts not covered/.test(t)) fail('INDEX.md', 'no list of rows not covered');
  }
}

if (errors.length) {
  console.error(`FAILED: ${errors.length} problem(s)`);
  for (const e of errors.slice(0, 80)) console.error(' - ' + e);
  process.exit(1);
}
console.log(`OK: ${files.length} fixtures (VERIFIED ${counts.VERIFIED}, DRAFT-BASED ${counts['DRAFT-BASED']}, UNVERIFIED ${counts.UNVERIFIED}); newLaw ${newLaw}; scopePending ${scopePending}; ${sourceIds.size} source ids checked against their SHA-256.`);
