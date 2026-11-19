// The adapter (T-ENG-03): a validated TaxInput becomes fact writes, one per row of
// closure-inputs.json (D-53, D-101). It computes no tax amount and refuses nothing; the scope
// guard (T-ENG-07) decides what may be computed. packages/engine has no runtime dependency
// (AGENTS.md Always 7), so the contract is imported for its types only: callers run
// validateTaxInput from packages/contracts first.
import type { F1099Div, F1099Int, Filer, TaxInput, W2 } from '../../contracts/src/types.ts';
import type { FactGraph, FactValue } from '../vendor/irs/factgraph-3.1.0.mjs';
import closureInputs from '../closure-inputs.json' with { type: 'json' };
import { addItem, deleteFact, setFact } from './facts.ts';
import { centsToDecimal, roundToWholeDollar, sumCents } from './money.ts';

export interface ClosureRow {
  path: string;
  type: string;
  kind: 'input' | 'fixed' | 'empty' | 'absent';
  basis?: 'policy' | 'device' | 'refused' | 'conservative' | 'unclassified';
  value?: FactValue;
  collection?: string;
}

export const table: { rows: ClosureRow[] } = closureInputs as { rows: ClosureRow[] };

export class AdapterError extends Error {
  readonly code = 'ADAPTER';
  readonly field: string;
  constructor(field: string, message: string) {
    super(`ADAPTER: ${field} ${message}`);
    this.name = 'AdapterError';
    this.field = field;
  }
}

const JOBS = '/jobs';
const JOB_MEMBER = '/jobs/*/';
const EMPTY_ITEM = '00000000-0000-4000-8000-000000000000';

/** The engine id of the W-2 at a position: a fixed UUID shape, never the empty-collection id. */
export const jobId = (index: number): string => `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;

/** A collection never written leaves every total incomplete; add one item and delete it (D-96 a). */
export function writeEmptyCollection(graph: FactGraph, path: string): void {
  addItem(graph, path, EMPTY_ITEM);
  deleteFact(graph, `${path}/#${EMPTY_ITEM}`);
}

const jointSpouse = (input: TaxInput): Filer | undefined =>
  (input.filingStatus === 'marriedFilingJointly' ? input.spouse : undefined);
const money = (values: readonly number[], field: string): string => centsToDecimal(sumCents(values, field), field);
/**
 * A Form 1040 line as a filer who rounds writes it: the amounts added with their cents and only
 * the total rounded to whole dollars, in integer cents (I1040-2025 p.23; D-97, D-105).
 */
const line = (values: readonly number[], field: string): number => roundToWholeDollar(sumCents(values, field), field);
const intBox = (forms: readonly F1099Int[], read: (f: F1099Int) => number | undefined) => forms.map((f) => read(f) ?? 0);
const divBox = (forms: readonly F1099Div[], read: (f: F1099Div) => number | undefined) => forms.map((f) => read(f) ?? 0);

/**
 * Line 3b minus line 3a, each rounded. Upstream adds this fact to the qualified dividends
 * (AGENTS.md Always 4), so the two add up to line 3b exactly.
 */
function nonQualifiedDividends(forms: readonly F1099Div[]): string {
  forms.forEach((f, i) => {
    if (f.box1bQualified > f.box1aOrdinary) throw new AdapterError(`/f1099Div/${i}/box1bQualified`, 'is more than box 1a');
  });
  const line3b = line(divBox(forms, (f) => f.box1aOrdinary), '/f1099Div');
  const line3a = line(divBox(forms, (f) => f.box1bQualified), '/f1099Div');
  return centsToDecimal(line3b - line3a, '/f1099Div');
}

/** One rule per input row of the table that is not /jobs or a /jobs member. */
const SCALAR_RULES: Record<string, (input: TaxInput) => FactValue> = {
  '/filingStatus': (i) => i.filingStatus,
  '/primaryFilerAge65OrOlder': (i) => i.primary.age65OrOlder,
  '/primaryFilerIsBlind': (i) => i.primary.blind,
  '/primaryFilerIsClaimedOnAnotherReturn': (i) => i.primary.claimedOnAnotherReturn,
  // D-96 (b): the engine counts secondary-filer answers for any status, so they are false
  // unless the return is joint.
  '/secondaryFilerAge65OrOlder': (i) => jointSpouse(i)?.age65OrOlder ?? false,
  '/secondaryFilerIsBlind': (i) => jointSpouse(i)?.blind ?? false,
  '/secondaryFilerIsClaimedOnAnotherReturn': (i) => jointSpouse(i)?.claimedOnAnotherReturn ?? false,
  // D-101 (b): the person claiming the senior deduction must have a valid SSN (I1040-2025 p.110).
  '/primaryTaxpayerElectsForSeniorDeduction': (i) => i.primary.seniorDeductionEligible === true && i.primary.hasValidSsn,
  '/secondaryTaxpayerElectsForSeniorDeduction': (i) => {
    const spouse = jointSpouse(i);
    return spouse !== undefined && spouse.seniorDeductionEligible === true && spouse.hasValidSsn;
  },
  '/ctcEligibleDependents': (i) => i.dependents.childTaxCreditChildren,
  '/odcEligibleDependents': (i) => i.dependents.otherDependents,
  // These four facts are Form 1040 lines, so they hold the line as a filer who rounds writes it
  // (D-105). Line 2b: 1099-INT box 1 plus box 3, which box 1 does not include.
  '/taxableInterestIncome': (i) => centsToDecimal(line([...intBox(i.f1099Int, (f) => f.box1Interest), ...intBox(i.f1099Int, (f) => f.box3TreasuryInterest)], '/f1099Int'), '/f1099Int'),
  // Line 2a: 1099-INT box 8 plus 1099-DIV box 12.
  '/taxExemptInterestIncome': (i) => centsToDecimal(line([...intBox(i.f1099Int, (f) => f.box8TaxExemptInterest), ...divBox(i.f1099Div, (f) => f.box12ExemptInterestDividends)], '/f1099Int, /f1099Div'), '/f1099Int, /f1099Div'),
  // AGENTS.md Always 4: line 3b minus line 3a.
  '/ordinaryDividendsIncome': (i) => nonQualifiedDividends(i.f1099Div),
  // Line 3a: 1099-DIV box 1b.
  '/qualifiedDividendsIncome': (i) => centsToDecimal(line(divBox(i.f1099Div, (f) => f.box1bQualified), '/f1099Div'), '/f1099Div'),
  // Overlay inputs (T-ENG-06): box 4 of every 1099, summed; the overlay rounds line 25b.
  '/interestFormsFederalIncomeTaxWithheld': (i) => money(intBox(i.f1099Int, (f) => f.box4FederalWithheld), '/f1099Int'),
  '/dividendFormsFederalIncomeTaxWithheld': (i) => money(divBox(i.f1099Div, (f) => f.box4FederalWithheld), '/f1099Div'),
};

/** One rule per input row that is a /jobs member, applied to each W-2. */
const JOB_RULES: Record<string, (w2: W2, index: number) => FactValue> = {
  '/jobs/*/filerAssignment': (w2) => (w2.owner === 'primary' ? 'self' : 'spouse'),
  '/jobs/*/yearToDateIncome': (w2, index) => centsToDecimal(w2.box1Wages, `/w2s/${index}/box1Wages`),
  // Overlay input (T-ENG-06): W-2 box 2; the overlay adds and rounds line 25a.
  '/jobs/*/w2FederalIncomeTaxWithheld': (w2, index) => centsToDecimal(w2.box2FederalWithheld, `/w2s/${index}/box2FederalWithheld`),
  // Overlay inputs (T-ENG-15): W-2 boxes 4 and 6; patch P-03 adds and rounds Schedule 8812 line 21.
  '/jobs/*/w2SocialSecurityTaxWithheld': (w2, index) => centsToDecimal(w2.box4SsWithheld, `/w2s/${index}/box4SsWithheld`),
  '/jobs/*/w2MedicareTaxWithheld': (w2, index) => centsToDecimal(w2.box6MedicareWithheld, `/w2s/${index}/box6MedicareWithheld`),
};

/** Paths of every input row the code has a rule for (tests compare this with the table). */
export const inputRulePaths = [JOBS, ...Object.keys(SCALAR_RULES), ...Object.keys(JOB_RULES)].sort();

function checkTable(): void {
  const inputs = table.rows.filter((r) => r.kind === 'input').map((r) => r.path).sort();
  if (inputs.join('\n') !== inputRulePaths.join('\n')) throw new AdapterError('closure-inputs.json', 'input rows do not match the adapter rules');
  for (const row of table.rows) {
    const member = row.path.includes('/*/');
    if (member && row.kind !== 'absent' && !row.path.startsWith(JOB_MEMBER)) throw new AdapterError(row.path, 'is a member of a collection the adapter does not fill');
    if (row.kind === 'fixed' && row.value === undefined) throw new AdapterError(row.path, 'has no fixed value');
  }
}
checkTable();

/** Write every row of closure-inputs.json for this TaxInput. Returns the job id of each W-2. */
export function writeTaxInput(graph: FactGraph, input: TaxInput): Record<string, string> {
  const jobs = input.w2s.map((w2, index) => ({ w2, index, id: jobId(index) }));
  if (jobs.length === 0) writeEmptyCollection(graph, JOBS);
  for (const job of jobs) addItem(graph, JOBS, job.id);

  for (const row of table.rows) {
    if (row.path === JOBS || row.kind === 'absent') continue;
    if (row.kind === 'empty') { writeEmptyCollection(graph, row.path); continue; }
    if (row.path.startsWith(JOB_MEMBER)) {
      const member = row.path.slice(JOB_MEMBER.length);
      for (const job of jobs) {
        const value = row.kind === 'fixed' ? (row.value as FactValue) : (JOB_RULES[row.path] as (w2: W2, index: number) => FactValue)(job.w2, job.index);
        setFact(graph, `${JOBS}/#${job.id}/${member}`, value);
      }
      continue;
    }
    const value = row.kind === 'fixed' ? (row.value as FactValue) : (SCALAR_RULES[row.path] as (i: TaxInput) => FactValue)(input);
    setFact(graph, row.path, value);
  }
  return Object.fromEntries(jobs.map((job) => [job.w2.id, job.id]));
}

/** A new graph (with /overrideDate set by loadEngine) holding this TaxInput. */
export function graphForTaxInput(engine: { newGraph(): FactGraph }, input: TaxInput): { graph: FactGraph; jobIds: Record<string, string> } {
  const graph = engine.newGraph();
  const jobIds = writeTaxInput(graph, input);
  return { graph, jobIds };
}
