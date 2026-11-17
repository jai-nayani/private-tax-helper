// Ports of the two assertion helpers at the end of UatScenariosSpec.scala (assertEquals,
// assertOffset). Money is compared as integer cents obtained by string operations; there is
// no tolerance. Not product code.
import { DollarFactory } from '../../vendor/irs/factgraph-3.1.0.mjs';
import type { FactValue } from '../../vendor/irs/factgraph-3.1.0.mjs';
import { getFact, setFactOutcome } from '../../src/facts.ts';
import { javaToInt, NotPortedError, ScenarioBuildError } from './mapping.ts';
import type { Scenario, SetRecord } from './mapping.ts';

export type AssertionGroup = 'return' | 'withholding';

export interface Assertion {
  kind: 'equals' | 'offset';
  factPath: string;
  expected: string;
  offset?: string;
  line: number;
  group: AssertionGroup;
}

/** A `scenario.graph.set(...)` statement inside a test body. */
export interface SetStep {
  kind: 'set';
  factPath: string;
  value: string;
  valueType: 'boolean' | 'number' | 'string';
  line: number;
}

/** A plain ScalaTest `assert(scenario.graph.get(path)...)` inside a test body. */
export interface PlainAssertStep {
  kind: 'assert';
  factPath: string;
  accessor: 'get' | 'value.get' | 'hasValue';
  operator?: '==' | '===';
  expected?: string;
  line: number;
  group: AssertionGroup;
}

export type Step = Assertion | SetStep | PlainAssertStep;

/** The four failure classes of the T-ENG-02 report, plus pass. */
export type Status = 'pass' | 'portedAndDiverging' | 'unreadableSheetCell' | 'engineError' | 'mappingNotPorted';

export interface AssertionResult {
  kind: 'equals' | 'offset' | 'assert';
  factPath: string;
  expected: string;
  offset?: string;
  line: number;
  group: AssertionGroup;
  status: Status;
  actual: string | null;
  sheetRow: string | null;
  sheetCell: string | null;
  message: string;
}

/** A number literal as written in the Scala test (for example "1650", "-232", ".53"). */
export function literalCents(text: string): bigint {
  const match = /^(-?)(\d*)(?:\.(\d+))?$/.exec(text);
  if (!match || ((match[2] ?? '') === '' && (match[3] ?? '') === '')) {
    throw new NotPortedError(`Unrecognised number literal "${text}"`);
  }
  const fraction = match[3] ?? '';
  if (fraction.length > 2) throw new NotPortedError(`Literal "${text}" has more than two decimals`);
  const cents = BigInt(match[2] || '0') * 100n + BigInt(fraction.padEnd(2, '0') || '0');
  return match[1] === '-' ? -cents : cents;
}

/** A Dollar value as the engine prints it: an optional minus, digits, a point, two digits. */
export function engineCents(text: string): bigint {
  const match = /^(-?)(\d+)\.(\d{2})$/.exec(text);
  if (!match) throw new Error(`Engine value "${text}" is not a two-decimal dollar amount`);
  const cents = BigInt(match[2] ?? '0') * 100n + BigInt(match[3] ?? '0');
  return match[1] === '-' ? -cents : cents;
}

/**
 * A sheet cell after getInput removed "$" and surrounding whitespace, read the way the IRS
 * test reads it: with the IRS's own Dollar parser from the vendored bundle (D-92). The Scala
 * test calls Dollar(inputValue), whose default allowRounding is true; the exported
 * DollarFactory passes false. The two differ only for more than two decimals, which the port
 * does not round: such a cell, or any cell the parser rejects, returns null and is recorded as
 * an unreadable sheet cell.
 */
export function sheetCents(text: string): bigint | null {
  const parsed = DollarFactory(text);
  return parsed.isRight ? engineCents(parsed.right.toString()) : null;
}

const formatCents = (cents: bigint): string => {
  const negative = cents < 0n;
  const absolute = negative ? -cents : cents;
  return `${negative ? '-' : ''}${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
};

/** Evaluate one assertEquals / assertOffset against a built scenario. Never throws. */
export function check(scenario: Scenario, assertion: Assertion): AssertionResult {
  const result: AssertionResult = { ...assertion, status: 'pass', actual: null, sheetRow: null, sheetCell: null, message: '' };
  try {
    const expected = literalCents(assertion.expected);
    const offset = assertion.kind === 'offset' ? literalCents(assertion.offset ?? '') : 0n;
    // scenario.getFact(factPath).asInstanceOf[Dollar]: Result.get throws without a value
    const read = getFact(scenario.graph, assertion.factPath);
    if (!read.hasValue || read.value === null) {
      return { ...result, status: 'engineError', message: 'fact has no value (Result.get would throw)' };
    }
    result.actual = read.value;
    const fact = engineCents(read.value);
    const [inputName, inputValue] = scenario.getExpectedSheetValueByFactPath(assertion.factPath);
    result.sheetRow = inputName;
    result.sheetCell = inputValue;
    const sheet = sheetCents(inputValue);
    const matchesExpected = fact === expected;
    if (sheet === null) {
      return {
        ...result,
        status: 'unreadableSheetCell',
        message: `the IRS Dollar parser rejects sheet cell "${inputValue}"; fact ${matchesExpected ? 'equals' : 'differs from'} the expected value`,
      };
    }
    const matchesSheet = fact + offset === sheet;
    if (matchesSheet && matchesExpected) return result;
    const parts = [];
    if (!matchesSheet) {
      parts.push(assertion.kind === 'equals'
        ? `fact ${formatCents(fact)} != sheet "${inputName}" ${formatCents(sheet)}`
        : `fact ${formatCents(fact)} + offset ${formatCents(offset)} != sheet "${inputName}" ${formatCents(sheet)}`);
    }
    if (!matchesExpected) parts.push(`fact ${formatCents(fact)} != expected ${formatCents(expected)}`);
    return { ...result, status: 'portedAndDiverging', message: parts.join('; ') };
  } catch (error: unknown) {
    const message = error instanceof Error ? `${error.name}: ${error.message}${causeText(error)}` : String(error);
    if (error instanceof NotPortedError) return { ...result, status: 'mappingNotPorted', message };
    if (error instanceof ScenarioBuildError) return { ...result, status: 'portedAndDiverging', message };
    return { ...result, status: 'engineError', message };
  }
}

/** Apply a test-body `scenario.graph.set` (Scala ignores its result; the outcome is returned). */
export function applySet(scenario: Scenario, step: SetStep): SetRecord | null {
  let value: FactValue;
  if (step.valueType === 'boolean') value = step.value === 'true';
  else if (step.valueType === 'number') value = javaToInt(step.value);
  else value = step.value;
  const outcome = setFactOutcome(scenario.graph, step.factPath, value);
  return outcome.kind === 'ok'
    ? null
    : { source: 'UatScenariosSpec.scala', scalaLine: step.line, path: step.factPath, value: step.value, outcome: `${outcome.kind}: ${outcome.detail}` };
}

// Scala's == between a fact value and a literal: booleans by text, numbers by numeric value
// (a BigDecimal Dollar equals an Int when the amounts are equal).
function scalaEquals(actual: string, literal: string): boolean {
  if (literal === 'true' || literal === 'false') return actual === literal;
  const decimal = /^-?\d+(\.\d+)?$/;
  if (!decimal.test(actual) || !decimal.test(literal)) throw new NotPortedError(`Cannot compare "${actual}" with ${literal}`);
  const scale = (text: string): number => (text.split('.')[1] ?? '').length;
  const width = Math.max(scale(actual), scale(literal));
  const units = (text: string): bigint => {
    const [whole = '0', fraction = ''] = text.replace('-', '').split('.');
    const value = BigInt(whole + fraction.padEnd(width, '0'));
    return text.startsWith('-') ? -value : value;
  };
  return units(actual) === units(literal);
}

/** Evaluate a plain `assert(...)` from a test body. Never throws. */
export function checkPlainAssert(scenario: Scenario, step: PlainAssertStep): AssertionResult {
  const shown = step.accessor === 'hasValue' ? 'hasValue' : `.${step.accessor} ${step.operator ?? ''} ${step.expected ?? ''}`;
  const result: AssertionResult = {
    kind: 'assert', factPath: step.factPath, expected: shown, line: step.line, group: step.group,
    status: 'pass', actual: null, sheetRow: null, sheetCell: null, message: '',
  };
  try {
    const read = getFact(scenario.graph, step.factPath);
    result.actual = read.hasValue ? read.value : null;
    if (step.accessor === 'hasValue') {
      return read.hasValue ? result : { ...result, status: 'portedAndDiverging', message: 'fact has no value' };
    }
    if (!read.hasValue || read.value === null) {
      return { ...result, status: 'engineError', message: `fact has no value (${step.accessor} would throw)` };
    }
    if (step.expected === undefined) throw new NotPortedError(`assert without an expected value on line ${step.line}`);
    return scalaEquals(read.value, step.expected)
      ? result
      : { ...result, status: 'portedAndDiverging', message: `fact ${read.value} != ${step.expected}` };
  } catch (error: unknown) {
    const message = error instanceof Error ? `${error.name}: ${error.message}${causeText(error)}` : String(error);
    if (error instanceof NotPortedError) return { ...result, status: 'mappingNotPorted', message };
    return { ...result, status: 'engineError', message };
  }
}

export function causeText(error: Error): string {
  const cause: unknown = error.cause;
  if (cause === undefined) return '';
  if (cause instanceof Error) return ` (cause: ${cause.message})`;
  if (typeof cause === 'object' && cause !== null && 'message' in cause) return ` (cause: ${String(cause.message)})`;
  return ` (cause: ${String(cause)})`;
}
