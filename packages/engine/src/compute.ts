// The output mapping (T-ENG-10, D-104): a validated TaxInput becomes the contract's EngineOutput.
// The scope guard runs first, and a refused input never reaches the engine (AGENTS.md Never 8).
// Each amount is one fact of the shipped dictionary, read as a decimal string and rounded half
// up to whole dollars as a filer who rounds does (D-97, D-102). Nothing else is computed here.
import type { Amounts, EngineInfo, EngineOutput, TaxInput } from '../../contracts/src/types.ts';
import type { FactGraph } from '../vendor/irs/factgraph-3.1.0.mjs';
import { graphForTaxInput, table } from './adapter.ts';
import { getFact } from './facts.ts';
import { decimalToCents, roundToWholeDollar } from './money.ts';
import { scopeGuard } from './scope-guard.ts';
import type { Guard } from './scope-guard.ts';

export type EngineErrorCode = 'INCOMPLETE' | 'BAD_ENGINE_VALUE';

export class EngineError extends Error {
  readonly code: EngineErrorCode;
  readonly field: string;
  constructor(code: EngineErrorCode, field: string, message: string) {
    super(`${code}: ${field} ${message}`);
    this.name = 'EngineError';
    this.code = code;
    this.field = field;
  }
}

export interface Engine {
  newGraph(): FactGraph;
}

/**
 * The fact each amount is read from. The line ids in the comments are those of the draft 2026
 * Form 1040 and Schedule 1-A (RESEARCH/FORM_1040_2026_LINES.md, tests/fixtures/hand/README.md);
 * T-SCOPE-04 verifies them, and they are not part of the contract.
 */
export const AMOUNT_FACTS: Readonly<Record<keyof Amounts, string>> = Object.freeze({
  wages: '/jobsIncomeTotal', // 1a: W-2 box 1
  taxableInterest: '/taxableInterestIncome', // 2b
  taxExemptInterest: '/taxExemptInterestIncome', // 2a
  ordinaryDividends: '/totalOrdinaryDividends', // 3b: 1099-DIV box 1a (overlay, incomeLines.xml)
  qualifiedDividends: '/qualifiedDividendsIncome', // 3a
  // 7a. Box 2a is the only source v1 accepts, and the guard refuses it (D-101), so this is zero
  // for every household that gets amounts. Revisit before accepting box 2a.
  capitalGainDistributions: '/longTermCapitalGainsIncome',
  totalIncome: '/incomeTotal', // 9
  adjustments: '/adjustmentsToIncome', // 10
  agi: '/agi', // 11a
  standardDeduction: '/standardDeduction', // 12e
  tipsDeduction: '/qualifiedTipDeduction', // Schedule 1-A line 15
  overtimeDeduction: '/overtimeCompensationDeduction', // Schedule 1-A line 27
  seniorDeduction: '/seniorDeduction', // Schedule 1-A line 43
  totalDeductions: '/totalDeductions', // 14
  taxableIncome: '/taxableIncome', // 15
  taxBeforeCredits: '/tentativeTaxFromTaxableIncome', // 16
  nonrefundableChildAndDependentCredits: '/totalCtcAndOdc', // 19
  totalTax: '/totalTax', // 24a, and 24c while 24b is zero
  withholdingW2: '/federalIncomeTaxWithheldW2', // 25a (overlay, returnPayments.xml)
  withholding1099: '/federalIncomeTaxWithheld1099', // 25b (overlay)
  additionalChildTaxCredit: '/additionalCtc', // 28
  totalPayments: '/returnTotalPayments', // 33 (overlay)
  refund: '/returnOverpayment', // 34 (overlay)
  amountOwed: '/returnAmountOwed', // 37 (overlay)
});

/** The same function applied to every value of a record, keeping its keys. */
function mapRecord<K extends string>(record: Readonly<Record<K, string>>, fn: (path: string, key: K) => number): Record<K, number> {
  const result = {} as Record<K, number>; // every key is assigned below
  for (const key in record) result[key] = fn(record[key], key);
  return result;
}

/** Every amount, each rounded to whole dollars. Stops on an incomplete fact or a bad value. */
export function readAmounts(graph: FactGraph): Amounts {
  return mapRecord(AMOUNT_FACTS, (path, field) => {
    const fact = getFact(graph, path);
    if (!fact.complete || fact.value === null) throw new EngineError('INCOMPLETE', path, `is incomplete, so ${field} cannot be given`);
    const cents = decimalToCents(fact.value);
    if (cents === null) throw new EngineError('BAD_ENGINE_VALUE', path, `is "${fact.value}", not a non-negative amount with two decimals`);
    return roundToWholeDollar(cents, path);
  });
}

/**
 * The rows of closure-inputs.json that state something about the household the user was not
 * asked: a refused item (the guard's screening makes it true), a class C item, or one not yet
 * classified. Device rows (how a W-2 is fed) and policy rows (decisions shown as notices) are
 * not assumptions about the user.
 */
const ASSUMED_BASES: ReadonlySet<string> = new Set(['refused', 'conservative', 'unclassified']);
export const ASSUMED: readonly string[] = Object.freeze(
  table.rows.filter((row) => row.basis !== undefined && ASSUMED_BASES.has(row.basis)).map((row) => row.path).sort(),
);

/** The dictionary metadata the build writes (dist/dictionary.meta.json), as far as it is read here. */
export interface DictionaryMeta {
  upstreamCommit: string;
  sha256: string;
  upstreamSha256: string;
  patches: readonly { id: string }[];
}

export function engineInfoFromMeta(meta: DictionaryMeta, appVersion: string): EngineInfo {
  return {
    upstreamCommit: meta.upstreamCommit,
    rulesSha256: meta.sha256,
    upstreamRulesSha256: meta.upstreamSha256,
    patches: meta.patches.map((patch) => patch.id),
    appVersion,
  };
}

/**
 * The EngineOutput for a TaxInput the caller has validated (packages/contracts). The guard runs
 * first; with any refusal the engine is not used and no amount is given.
 */
export function computeReturn(engine: Engine, input: TaxInput, info: EngineInfo, guard: Guard = scopeGuard): EngineOutput {
  const { refusals, notices } = guard(input);
  const engineInfo = { ...info, patches: [...info.patches] };
  if (refusals.length > 0) {
    return { schemaVersion: 1, status: 'refused', refusals: [...refusals], notices: [...notices], missing: [], assumedZero: [], engine: engineInfo };
  }
  const { graph } = graphForTaxInput(engine, input);
  const amounts = readAmounts(graph);
  return { schemaVersion: 1, status: 'ok', refusals: [], notices: [...notices], missing: [], assumedZero: [...ASSUMED], amounts, engine: engineInfo };
}

/**
 * The EngineOutput for a TaxInput that is not finished: checkTaxInput (packages/contracts) found
 * only absent required fields, and `missing` holds their JSON Pointers (T-ENG-09, D-107). No
 * amount, no refusal, no notice and nothing assumed: neither the guard nor the engine has seen
 * the input. A valid TaxInput leaves the engine no gap (the adapter writes every input of the
 * closure), so an incomplete amount after it is a defect and stops with EngineError INCOMPLETE.
 * The contract requires at least one missing field; callers validate the output (engine-cli does).
 */
export function incompleteReturn(missing: readonly string[], info: EngineInfo): EngineOutput {
  return {
    schemaVersion: 1, status: 'incomplete', refusals: [], notices: [], missing: [...missing], assumedZero: [],
    engine: { ...info, patches: [...info.patches] },
  };
}
