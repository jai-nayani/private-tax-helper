// T-ENG-05 rounding audit (D-105). Two parts, both offline and deterministic:
// 1. Static: every rounding operator in the closure of the 24 output amounts of the shipped
//    dictionary, and the facts where a cents-carrying input can reach an amount unrounded.
// 2. Differential: seeded v1 households with cents, the engine (computeReturn) against the
//    verifier's whole-dollar return, tests/fixtures/hand/tools/rules.mjs work() (T-VER-01, D-97).
//    Expected values come only from work(); nothing here is an answer key of ours (AGENTS.md
//    Never 12).
// `corepack pnpm audit:rounding` writes docs/reports/T-ENG-05-rounding.md (no timestamps, so a
// rerun is byte-identical). packages/engine/tests/rounding.test.mjs runs part 2 on fewer
// households in `pnpm test`.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { work } from '../../tests/fixtures/hand/tools/rules.mjs';
import { validateTaxInput } from '../../packages/contracts/src/index.ts';
import { AMOUNT_FACTS, computeReturn, engineInfoFromMeta } from '../../packages/engine/src/compute.ts';
import { buildGraph, closure, formula, repoRoot } from './dictionary-graph.mjs';
import { prng } from './households.mjs';
import { NO_SCREENING } from '../../tests/support/screening.mjs';

export const REPORT_HOUSEHOLDS = 5000;
export const TEST_HOUSEHOLDS = 240;
export const reportPath = join(repoRoot, 'docs/reports/T-ENG-05-rounding.md');
const distDir = join(repoRoot, 'packages/engine/dist');

/** The amounts a Schedule 8812 difference can move; everything else must agree. */
export const CREDIT_FIELDS = ['additionalChildTaxCredit', 'totalPayments', 'refund', 'amountOwed'];
/** D-60 ceiling (pending T-SCOPE-05): above it the household is outside v1 and not compared. */
const CEILING = { single: 20_000_000, headOfHousehold: 20_000_000, marriedFilingJointly: 25_000_000 };

const NO_BOX13 = Object.freeze({ statutoryEmployee: false, retirementPlan: false, thirdPartySickPay: false });

/**
 * One household v1 accepts, with cents in the boxes: W-2 box 1 and 2, 1099-INT boxes 1, 3, 4
 * and 8, 1099-DIV boxes 1a, 1b, 4 and 12. No tips or overtime codes, no box 2a (D-45, D-101),
 * no unearned income for a filer who can be claimed as a dependent (SCOPE.md section 3).
 */
export function roundingHousehold(seed) {
  const r = prng(seed + 50_000);
  const filingStatus = r.pick(['single', 'marriedFilingJointly', 'headOfHousehold']);
  const joint = filingStatus === 'marriedFilingJointly';
  const filer = () => {
    const age = r.chance(20);
    return { age65OrOlder: age, blind: r.chance(5), claimedOnAnotherReturn: false, hasValidSsn: true, ...(age ? { seniorDeductionEligible: true } : {}) };
  };
  const primary = filer();
  const spouse = joint ? filer() : undefined;
  const children = filingStatus === 'headOfHousehold' ? r.int(1, 3) : r.int(0, 3);
  const dependents = { childTaxCreditChildren: children, otherDependents: r.chance(30) ? r.int(1, 2) : 0 };
  const dependentFiler = filingStatus === 'single' && children + dependents.otherDependents === 0 && r.chance(15);
  if (dependentFiler) primary.claimedOnAnotherReturn = true;
  const scale = r.pick([300_000, 2_000_000, 6_000_000, 9_000_000]);
  const w2s = Array.from({ length: r.int(1, 3) }, (_, i) => {
    const box1 = r.int(0, scale);
    const box3 = Math.min(box1, 18_450_000);
    return {
      id: `w${i}`, owner: joint && r.chance(50) ? 'spouse' : 'primary', box1Wages: box1, box2FederalWithheld: r.int(0, Math.floor(box1 / 5)),
      box3SsWages: box3, box4SsWithheld: Math.floor((box3 * 62 + 500) / 1000), box5MedicareWages: box1,
      box6MedicareWithheld: Math.floor((box1 * 145 + 5000) / 10000), box12: [], box13: NO_BOX13,
    };
  });
  const forms = dependentFiler ? 0 : 2;
  const f1099Int = Array.from({ length: r.int(0, forms) }, (_, i) => ({
    id: `i${i}`, owner: 'primary', box1Interest: r.int(0, 400_000),
    ...(r.chance(25) ? { box3TreasuryInterest: r.int(0, 100_000) } : {}),
    ...(r.chance(25) ? { box8TaxExemptInterest: r.int(0, 100_000) } : {}),
    ...(r.chance(20) ? { box4FederalWithheld: r.int(0, 5_000) } : {}),
  }));
  const f1099Div = Array.from({ length: r.int(0, forms) }, (_, i) => {
    const box1a = r.int(0, 800_000);
    return {
      id: `d${i}`, owner: 'primary', box1aOrdinary: box1a, box1bQualified: r.chance(50) ? r.int(0, box1a) : 0,
      ...(r.chance(20) ? { box12ExemptInterestDividends: r.int(0, 50_000) } : {}),
      ...(r.chance(20) ? { box4FederalWithheld: r.int(0, 5_000) } : {}),
    };
  });
  return { schemaVersion: 1, taxYear: 2026, filingStatus, primary, ...(spouse ? { spouse } : {}), dependents, w2s, f1099Int, f1099Div, screening: { ...NO_SCREENING } };
}

/**
 * Engine against work() for one household. `class` is null when every amount must agree, or
 * names why only the amounts outside CREDIT_FIELDS must: 'part-II-B' (T-ENG-15) or
 * 'line-20-cents' (the verifier's additional child tax credit is not a whole dollar, which D-97
 * does not allow; question to the verifier).
 */
export function compare(engine, info, input) {
  const errors = validateTaxInput(input);
  if (errors.length > 0) throw new Error(`invalid household: ${JSON.stringify(errors)}`);
  const { x: expected, L } = work(input);
  if (expected.agi > CEILING[input.filingStatus]) return { outside: true };
  const { amounts } = computeReturn(engine, input, info, () => ({ refusals: [], notices: [] }));
  const cls = L.s8812?.partIIB ? 'part-II-B' : expected.additionalChildTaxCredit % 100 !== 0 ? 'line-20-cents' : null;
  const fields = Object.keys(expected).filter((field) => cls === null || !CREDIT_FIELDS.includes(field));
  const diffs = fields.filter((field) => amounts[field] !== expected[field]).map((field) => ({ field, expected: expected[field], engine: amounts[field] }));
  const creditDiffs = cls === null ? [] : CREDIT_FIELDS.filter((field) => amounts[field] !== expected[field]);
  return { outside: false, cls, diffs, creditDiffs, fields: fields.length };
}

/** Which lines of the household carry cents: the cases the audit is about. */
export function centsIn(input) {
  const cents = (values) => values.reduce((a, b) => a + b, 0) % 100 !== 0;
  return {
    wages: cents(input.w2s.map((w) => w.box1Wages)),
    interest: cents(input.f1099Int.map((f) => f.box1Interest + (f.box3TreasuryInterest ?? 0))),
    dividends: cents(input.f1099Div.map((f) => f.box1aOrdinary)),
  };
}

export function readShipped() {
  const xml = readFileSync(join(distDir, 'dictionary.xml'), 'utf8');
  const meta = JSON.parse(readFileSync(join(distDir, 'dictionary.meta.json'), 'utf8'));
  return { xml, meta, info: engineInfoFromMeta(meta, 'audit') };
}

/**
 * Why each fact that can still hold cents changes no amount of a household v1 accepts. Reviewed
 * by hand (T-ENG-05); staticInventory stops if a fact appears here without being found, or is
 * found without a note, so the list cannot go stale.
 */
export const CENTS_NOTES = [
  {
    why: 'One sum of W-2 box 1 amounts, or whole dollars added to one. It is the only line with cents, since the adapter writes lines 2a, 2b, 3a and 3b whole (D-105), and every amount it feeds is rounded once later: line 9 at `/incomeTotal`, Schedule 8812 line 19 at `/earnedIncomeAboveActcRefundabilityThreshold`, the deduction at `/standardOrItemizedDeduction`, and lines 1a and 12e by the output mapping. Rounding a single sum once later gives what rounding it first gives.',
    facts: ['/jobs/*/income', '/jobsIncomeSelf', '/jobsIncomeSpouse', '/jobsIncomeTotal', '/incomeTotalMinusTaxableSSABenefits', '/earnedIncomeSelf', '/earnedIncomeSpouse', '/earnedIncomeTotal', '/minimumStandardDeduction', '/standardDeduction'],
  },
  {
    why: 'Earned income credit tests. The credit is zero for every household (D-46: the policy rows of closure-inputs.json give no qualifying children and both age-25 flags false), whatever these give.',
    facts: ['/hasEarnedIncome', '/belowEitcEarnedIncomeLimit', '/maybeEligibleForEitcBase', '/isEitcQualified'],
  },
  {
    why: 'Credit for child and dependent care. Care expenses and qualifying persons are fixed at zero (class C rows), so the lesser of expenses and earned income is zero.',
    facts: ['/lowerOfCdccEarnedIncome', '/lowerOfCdccEarnedIncomeMfj', '/cdccLowerOfEarnedIncomeAndExpenses'],
  },
  {
    why: 'Schedule 8812 Part II-B: the engine estimates Social Security and Medicare tax from earned income times the rates instead of reading W-2 boxes 4 and 6 (T-ENG-15). Rounded at `/maximumActc`; the households where it decides the credit are the part-II-B class above.',
    facts: ['/socialSecurityTaxesWithheld', '/medicareTaxesWithheld', '/withheldFICA', '/additionalMedicareTaxAndFICA', '/additionalMedicareTaxAndFICAAndSETaxDeduction'],
  },
  {
    why: 'Schedule SE. There is no self-employment income in v1 (the collection is written empty and the guard refuses it), so no tax comes from these lines.',
    facts: ['/scheduleSELine8dSelf', '/scheduleSELine8dSpouse', '/scheduleSELine9Self', '/scheduleSELine9Spouse'],
  },
  {
    why: 'Form 8959, Additional Medicare Tax. The D-60 ceiling exists to keep it out of v1 (SCOPE.md section 3; D-95; T-SCOPE-05 cites the thresholds), and the differential compares only households under the ceiling. There is no self-employment income. It is rounded once at `/additionalMedicareTax`.',
    facts: ['/medicareWagesAndTipsForm8959Line1', '/totalMedicareWagesForm8959Line4', '/excessAdditionalMedicareTaxForm5969Line6', '/additionalMedicareTaxOnMedicareWagesForm5969Line7', '/excessMedicareTaxForm5969Line11', '/excessSelfEmploymentIncomeOfExcessMedicareTaxForm5969Line12', '/additionalMedicareTaxOnSelfEmploymentIncomeForm8959Line13'],
  },
  {
    why: 'Taxable Social Security benefits (Pub. 915 worksheet). There are no benefits in v1 (the collection is written empty and the guard refuses them), so the taxable amount is zero whatever this line holds.',
    facts: ['/pub915Worksheet1Line3'],
  },
  {
    why: 'Compared with the standard deduction or added to it: charitable gifts and itemized deductions are fixed at zero (class C rows), so the comparisons give the same answer and the sums add zero to amounts that are whole.',
    facts: ['/nonItemizerCharitableContributionDeduction', '/oB3Deductions', '/additionalDeductions', '/standardDeductionWillBeUsed', '/tentativelyEligibleForNonItemizerCharitableContributionDeduction'],
  },
];

const ROUNDING_TAGS = ['Round', 'Floor', 'Ceiling', 'StepwiseMultiply'];
function tagsIn(node, found = new Set()) {
  if (node?.tag && ROUNDING_TAGS.includes(node.tag)) found.add(node.tag);
  for (const child of node?.children ?? []) tagsIn(child, found);
  return found;
}

/**
 * The rounding sites in the closure of the amounts, and the facts that depend on a
 * cents-carrying input and round nothing themselves.
 */
export function staticInventory(xml) {
  const graph = buildGraph(xml);
  const amounts = Object.values(AMOUNT_FACTS);
  const all = closure(graph, amounts);
  const sites = [...all].sort().map((path) => ({ path, tags: [...tagsIn(graph.facts.get(path).node)].sort() })).filter((s) => s.tags.length > 0);
  // After D-105 the only inputs whose values can carry cents are W-2 box 1 per job and the
  // three withholding inputs of the overlay; lines 2a, 2b, 3a and 3b arrive whole.
  const sources = ['/jobs/*/yearToDateIncome', '/jobs/*/w2FederalIncomeTaxWithheld', '/interestFormsFederalIncomeTaxWithheld', '/dividendFormsFederalIncomeTaxWithheld'];
  // Walk forward from the sources and stop at any fact that rounds: what is left are the facts
  // whose value can still hold cents. (A fact counts as rounding if any of its operators is one
  // of ROUNDING_TAGS; the differential checks the consequence.)
  const consumers = new Map();
  for (const path of all) for (const dep of graph.facts.get(path).edges) if (all.has(dep)) consumers.set(dep, [...(consumers.get(dep) ?? []), path]);
  const carrying = new Set();
  const stack = [...sources];
  while (stack.length > 0) {
    for (const next of consumers.get(stack.pop()) ?? []) {
      if (carrying.has(next) || tagsIn(graph.facts.get(next).node).size > 0) continue;
      carrying.add(next);
      stack.push(next);
    }
  }
  const noted = new Map(CENTS_NOTES.flatMap((group, index) => group.facts.map((path) => [path, index])));
  const unnoted = [...carrying].filter((path) => !noted.has(path));
  const stale = [...noted.keys()].filter((path) => !carrying.has(path));
  if (unnoted.length > 0 || stale.length > 0) {
    throw new Error(`CENTS_NOTES is out of date: no note for ${unnoted.join(', ') || 'none'}; noted but not found: ${stale.join(', ') || 'none'}`);
  }
  const unrounded = [...carrying].sort().map((path) => ({ path, formula: formula(graph.facts.get(path)), amount: amounts.includes(path), note: noted.get(path) }));
  return { facts: all.size, sites, sources, unrounded };
}

export function runDifferential(engine, info, households) {
  const rows = [];
  for (let seed = 1; seed <= households; seed += 1) {
    const input = roundingHousehold(seed);
    rows.push({ seed, cents: centsIn(input), ...compare(engine, info, input) });
  }
  return rows;
}

const md = (text) => String(text).replaceAll('|', '\\|');

export function renderReport({ inventory, rows, meta }) {
  const compared = rows.filter((r) => !r.outside);
  const byClass = (cls) => compared.filter((r) => r.cls === cls);
  const count = (pred) => compared.filter(pred).length;
  const mismatched = compared.filter((r) => r.diffs.length > 0);
  const lines = [
    '# T-ENG-05: rounding audit',
    '',
    'Generated by `corepack pnpm audit:rounding` (`tools/audit/rounding.mjs`); a rerun gives the same file. Decision: D-105. Card: `docs/cards/T-ENG-05.md`.',
    '',
    `Shipped dictionary SHA-256 \`${meta.sha256}\` (upstream \`${meta.upstreamSha256}\`; patches ${meta.patches.map((p) => p.id).join(', ')}).`,
    '',
    '## Convention',
    '',
    'A filer may round off cents to whole dollars; one who does must round all amounts; to figure a line from two or more amounts, include cents when adding and round only the total (Instructions for Form 1040 (2025), p.23). D-97 makes that filer the convention for the fixtures and the app. The yardstick below is the verifier\'s whole-dollar return, `tests/fixtures/hand/tools/rules.mjs` `work()`, written without the engine (D-66).',
    '',
    '## Before the fix',
    '',
    'Scratch probe on 3,000 seeded households, recorded in the card: `/incomeTotal` (line 9) added lines 1a, 2b and 3b with their cents and rounded once, so total income and AGI were a dollar off in 724 households, taxable income in 33 and tax in 7. The fix (D-105): the adapter writes lines 2a, 2b, 3a and 3b as whole dollars, which leaves wages as the only line with cents, and a single sum rounded once at line 9 gives what rounding it first gives. A first run of this audit then found the senior deduction a dollar high in 6 of 4,970 households, where Schedule 1-A line 40 (6% of the excess) ends in exactly 50 cents; patch P-02 rounds line 40 before line 41 subtracts it. Lines 25a and 25b were already rounded by the overlay (T-ENG-06).',
    '',
    '## Differential, after the fix',
    '',
    `Households generated: ${rows.length}. Above the D-60 ceiling and not compared: ${rows.length - compared.length}. Compared: ${compared.length}.`,
    '',
    `With cents on line 1a: ${count((r) => r.cents.wages)}; on line 2b: ${count((r) => r.cents.interest)}; on line 3b: ${count((r) => r.cents.dividends)}; on two or more of them: ${count((r) => Object.values(r.cents).filter(Boolean).length >= 2)}.`,
    '',
    '| Class | Households | Amounts compared | Households with a difference in a compared amount |',
    '|---|---|---|---|',
    `| All 24 amounts | ${byClass(null).length} | 24 | ${byClass(null).filter((r) => r.diffs.length > 0).length} |`,
    `| Schedule 8812 line 20 with cents in the verifier's return (question to the verifier) | ${byClass('line-20-cents').length} | 20 | ${byClass('line-20-cents').filter((r) => r.diffs.length > 0).length} |`,
    `| Schedule 8812 Part II-B (T-ENG-15) | ${byClass('part-II-B').length} | 20 | ${byClass('part-II-B').filter((r) => r.diffs.length > 0).length} |`,
    '',
    `In the two classes, the additional child tax credit, total payments, refund and amount owed are not compared. They differ in ${byClass('line-20-cents').filter((r) => r.creditDiffs.length > 0).length} and ${byClass('part-II-B').filter((r) => r.creditDiffs.length > 0).length} households respectively.`,
    '',
  ];
  if (mismatched.length > 0) {
    lines.push('### Differences in compared amounts', '', '| Seed | Class | Field | Verifier | Engine |', '|---|---|---|---|---|');
    for (const r of mismatched.slice(0, 50)) for (const d of r.diffs) lines.push(`| ${r.seed} | ${r.cls ?? 'all'} | ${d.field} | ${d.expected} | ${d.engine} |`);
    lines.push('');
  }
  lines.push(
    '## Open points',
    '',
    '- **Schedule 8812 line 20 (question for the verifier).** Line 20 is 15% of line 19 and can have cents. D-97 rounds every amount, and the engine rounds it; `work()` and `check.mjs` keep the cents (for example $62.70 where a filer who rounds enters $63). No hand fixture has an additional child tax credit with cents, so no fixture is affected. Those households are compared on the other 20 amounts until the verifier answers.',
    '- **Schedule 8812 Part II-B (T-ENG-15).** With three or more children the engine estimates the withheld Social Security and Medicare tax from earned income; the form reads W-2 boxes 4 and 6. Those households are compared on the other 20 amounts.',
    '- **Qualified dividends worksheet line 21 (20%).** The 20% rate starts at taxable income of $545,500 (single), $613,700 (joint) and $579,600 (head of household) (Rev. Proc. 2025-32 section 4.03), above the D-60 ceiling, so line 21 is zero for every household v1 accepts and the differential cannot exercise its rounding.',
    '- **Output mapping.** Line 16 can still carry cents (the qualified dividends worksheet; H45) and so can the standard deduction of a filer who can be claimed as a dependent; the output mapping rounds both (D-104), and the totals built on them round once, which gives the same result.',
    '',
    '## Where cents can still reach an amount',
    '',
    `The closure of the 24 amounts has ${inventory.facts} facts. After D-105 the only inputs that can carry cents are ${inventory.sources.map((s) => `\`${s}\``).join(', ')}. Walking forward from them and stopping at every fact that rounds leaves ${inventory.unrounded.length} facts whose value can still hold cents. Each group below says why none of them changes an amount of a household v1 accepts; the differential above checks the consequence. A new input, or a scope change that lets one of these zeros become real, must revisit this table.`,
    '',
    ...CENTS_NOTES.flatMap((group, index) => [
      `**${index + 1}.** ${group.why}`,
      '',
      '| Fact | Formula |',
      '|---|---|',
      ...inventory.unrounded.filter((u) => u.note === index).map((u) => `| \`${u.path}\`${u.amount ? ' (output amount; the output mapping rounds it)' : ''} | ${md(u.formula.length > 180 ? `${u.formula.slice(0, 180)}…` : u.formula)} |`),
      '',
    ]),
    '## Rounding sites in the closure of the amounts',
    '',
    `${inventory.sites.length} facts use ${ROUNDING_TAGS.map((t) => `\`${t}\``).join(', ')}:`,
    '',
    '| Fact | Operators |',
    '|---|---|',
    ...inventory.sites.map((s) => `| \`${s.path}\` | ${s.tags.join(', ')} |`),
    '',
  );
  return `${lines.join('\n')}\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { loadEngine } = await import('../../packages/engine/src/load.ts');
  const { xml, meta, info } = readShipped();
  const engine = loadEngine(xml);
  const rows = runDifferential(engine, info, REPORT_HOUSEHOLDS);
  writeFileSync(reportPath, renderReport({ inventory: staticInventory(xml), rows, meta }));
  const compared = rows.filter((r) => !r.outside);
  const bad = compared.filter((r) => r.diffs.length > 0);
  console.log(`T-ENG-05: ${compared.length} households compared; ${bad.length} with a difference in a compared amount; report ${reportPath}`);
  process.exitCode = bad.length > 0 ? 1 : 0;
}
