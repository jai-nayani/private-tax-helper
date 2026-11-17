// Faithful port of parseScenario and its helpers from the IRS test code
// docs/SPIKE/vendor/irs-twe/tests/Scenario.scala (IRS-Public/tax-withholding-estimator,
// commit 31e040b58d57c68d17309f8c1942969d2dae93b4). Each block cites the Scala lines it ports.
// Used only to reproduce the IRS's own test scenarios (T-ENG-02, gate G1). Not product code.
//
// Known, deliberate differences from running the Scala code, all recorded in the report:
// - Scala ignores the value returned by every factGraph.set. This port records each set the
//   engine did not accept (SetRecord) and carries on, as Scala does.
// - The JavaScript bundle has no graph.save() (Scala line 328), so it is not called.
// - Scala iterates spreadsheetFacts (an immutable HashMap) in hash order; this port uses the
//   order of SHEET_ROW_TO_WRITABLE_FACT. Writable facts are independent, so the order changes
//   which error is raised first, never the final graph.
// - The social security ratio (Scala lines 200-213) is compared with exact integer arithmetic
//   instead of doubles (AGENTS.md, Never 9). A ratio within 1e-12 of a listed rate without being
//   equal to it, where doubles and exact arithmetic could disagree, raises NotPortedError.
import { GraphFactory } from '../../vendor/irs/factgraph-3.1.0.mjs';
import type { FactDictionary, FactGraph, FactValue } from '../../vendor/irs/factgraph-3.1.0.mjs';
import { addItem, collectionIds, deleteFact, getFact, setFactOutcome } from '../../src/facts.ts';

export interface ScalaTables {
  ids: Readonly<Record<string, string>>;
  sheetRowToWritableFact: ReadonlyArray<readonly [string, string]>;
  derivedFactToSheetRow: ReadonlyArray<readonly [string, string]>;
}

export interface ScenarioFixture {
  column: number;
  name: string;
  rows: ReadonlyArray<readonly [string, string]>;
}

/** writableType from fact_inventory.json for an abstract fact path ("#id" replaced by "*"). */
export type WritableTypeOf = (abstractFactPath: string) => string | undefined;

export interface SetRecord {
  source: 'Scenario.scala' | 'UatScenariosSpec.scala';
  scalaLine: number;
  path: string;
  value: string;
  outcome: string;
}

export interface Scenario {
  csv: ReadonlyMap<string, string>;
  graph: FactGraph;
  setRecords: SetRecord[];
  notes: string[];
  getExpectedSheetValueByFactPath(factPath: string): readonly [string, string];
}

/** A Scala statement this port cannot reproduce exactly. Must be zero for T-ENG-02 to be done. */
export class NotPortedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotPortedError';
  }
}

/** An exception the Scala code itself would throw while building the scenario. */
export class ScenarioBuildError extends Error {
  constructor(message: string, options?: { cause: unknown }) {
    super(message, options);
    this.name = 'ScenarioBuildError';
  }
}

export const abstractPath = (path: string): string => path.replace(/#[^/]+/g, '*');

// Java's String.strip(): removes leading and trailing Character.isWhitespace code points.
const JAVA_WHITESPACE = '\\t\\n\\u000B\\f\\r\\u001C-\\u001F \\u1680\\u2000-\\u2006\\u2008-\\u200A\\u2028\\u2029\\u205F\\u3000';
const STRIP = new RegExp(`^[${JAVA_WHITESPACE}]+|[${JAVA_WHITESPACE}]+$`, 'g');
export const javaStrip = (text: string): string => text.replace(STRIP, '');

// Scala's String.toInt (Java Integer.parseInt): optional sign, ASCII digits, 32-bit range.
export function javaToInt(text: string): number {
  if (!/^[+-]?\d+$/.test(text)) throw new ScenarioBuildError(`NumberFormatException: For input string: "${text}"`);
  const value = Number.parseInt(text, 10);
  if (value > 2147483647 || value < -2147483648) {
    throw new ScenarioBuildError(`NumberFormatException: For input string: "${text}"`);
  }
  return value;
}

// Java's String.split("/"): trailing empty strings are removed (unless the input is empty).
function javaSplitSlash(text: string): string[] {
  const parts = text.split('/');
  if (text === '') return parts;
  while (parts.length > 1 && parts[parts.length - 1] === '') parts.pop();
  return parts;
}

function at(parts: readonly string[], index: number): string {
  const part = parts[index];
  if (part === undefined) {
    throw new ScenarioBuildError(`ArrayIndexOutOfBoundsException: Index ${index} out of bounds for length ${parts.length}`);
  }
  return part;
}

// Scala f"%02d": zero-pad to width 2, sign included in the width.
const pad2 = (value: number): string => {
  const text = String(value);
  return text.length >= 2 ? text : text.padStart(2, '0');
};

/** Scala lines 332-338. */
export function convertBoolean(raw: string): boolean {
  if (raw === '0') return false;
  if (raw === '1') return true;
  throw new ScenarioBuildError(`Unexpected value ${raw} for boolean`);
}

/** Scala lines 340-352. Returns the ISO date text passed to Day(...). */
export function convertDate(raw: string): string {
  const split = javaSplitSlash(raw);
  const month = javaToInt(at(split, 0));
  let day = javaToInt(at(split, 1));
  let year = javaToInt(at(split, 2));
  if (day < 1) {
    day = 1;
  }
  if (year < 100) {
    year += 2000;
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/** Scala lines 354-400. `optionsEnumPath` comes from the fact's Enum(...) type. */
export function convertEnum(value: string, optionsEnumPath: string): string {
  switch (optionsEnumPath) {
    case '/filingStatusOptions':
      switch (value) {
        case '1': return 'single';
        case '2': return 'marriedFilingJointly';
        case '3': return 'marriedFilingSeparately';
        case '4': return 'headOfHousehold';
        case '5': return 'qualifiedSurvivingSpouse';
        default: throw new ScenarioBuildError(`${value} is not a known enum for /${optionsEnumPath}`);
      }
    case '/payFrequencyOptions':
      switch (value) {
        case '1': return 'weekly';
        case '2': return 'biWeekly';
        case '3': return 'semiMonthly';
        case '4': return 'monthly';
        default: throw new ScenarioBuildError(`${value} is not a known enum for /${optionsEnumPath}`);
      }
    case '/socialSecurityWithheldTaxesOptions':
      switch (value) {
        case 'zero':
        case 'seven':
        case 'ten':
        case 'twelve':
        case 'twentyTwo':
          return value;
        default: throw new ScenarioBuildError(`${value} is not a known enum for /${optionsEnumPath}`);
      }
    case '/overtimeCompensationRateOptions':
      switch (value) {
        case '1.5': return 'onePointFive';
        case '2.0': return 'two';
        case '2': return 'two';
        // 0 is not a real overtime factor, it's just a placeholder in the spreadsheet (Scala comment)
        case '0.0': return 'onePointFive';
        case '0': return 'onePointFive';
        default: throw new ScenarioBuildError(`${value} is not a known enum for ${optionsEnumPath}`);
      }
    default:
      throw new ScenarioBuildError(`Unknown options path: ${optionsEnumPath}`);
  }
}

// An exact decimal: value = units / 10^scale.
interface Decimal { units: bigint; scale: number }

// The subset of Java's Double.parseDouble this port accepts: optional sign, digits, optional
// fraction, surrounding characters <= U+0020 trimmed. Anything else (exponents, NaN, hex) is a
// form the port does not reproduce, so it raises NotPortedError rather than guessing.
function parseJavaDouble(text: string): Decimal {
  const trimmed = text.replace(/^[\u0000- ]+|[\u0000- ]+$/g, '');
  const match = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(trimmed);
  if (!match || ((match[2] ?? '') === '' && (match[3] ?? '') === '')) {
    if (trimmed === '') throw new ScenarioBuildError('NumberFormatException: empty String');
    throw new NotPortedError(`Double.parseDouble form not reproduced: "${text}"`);
  }
  const whole = match[2] ?? '';
  const fraction = match[3] ?? '';
  const digits = BigInt(`${whole}${fraction}` || '0');
  return { units: match[1] === '-' ? -digits : digits, scale: fraction.length };
}

const pow10 = (exponent: number): bigint => 10n ** BigInt(exponent);
const abs = (value: bigint): bigint => (value < 0n ? -value : value);

/**
 * Scala lines 200-213: the withholding-rate enum from benefit and withholding amounts,
 * classified with exact arithmetic (see the note at the top of this file).
 */
export function ssWithholdingRate(benefitText: string, withholdingText: string): string {
  const clean = (text: string): string => text.replaceAll('$', '').replaceAll(',', '');
  const benefit = parseJavaDouble(clean(benefitText));
  const withholding = parseJavaDouble(clean(withholdingText));
  // ratio = W / B with both sides scaled to the same power of ten.
  const W = withholding.units * pow10(benefit.scale);
  const B = benefit.units * pow10(withholding.scale);
  if (B === 0n) {
    if (W === 0n) return 'zero'; // 0.0 / 0.0 is NaN, and NaN maps to "zero"
    throw new ScenarioBuildError(`Invalid ratio for self social security tax withholdings: ${W > 0n ? '' : '-'}Infinity`);
  }
  if (W === 0n) return 'zero';
  const rates: ReadonlyArray<readonly [string, bigint, bigint]> = [
    ['seven', 7n, 100n], ['ten', 1n, 10n], ['twelve', 12n, 100n], ['twentyTwo', 22n, 100n],
  ];
  for (const [name, numerator, denominator] of rates) {
    const difference = abs(W * denominator - B * numerator); // |ratio - rate| * B * denominator
    if (difference === 0n) return name;
    if (difference * 10n ** 12n < abs(B * numerator)) {
      throw new NotPortedError(`Ratio ${W}/${B} is within 1e-12 of ${name} without being equal; doubles could disagree`);
    }
  }
  throw new ScenarioBuildError(`Invalid ratio for self social security tax withholdings: ${W}/${B}`);
}

const isNumericZero = (text: string): boolean => /^[+-]?0*(\.0*)?$/.test(text) && /\d/.test(text);

/** A graph with no automatic /overrideDate (D-68): the port sets it only as Scenario.scala does. */
export function newPortGraph(dictionary: FactDictionary): FactGraph {
  return GraphFactory.apply(dictionary);
}

/**
 * Port of parseScenario (Scala lines 106-330). `rows` holds, for every sheet row in order, the
 * label (column 0) and this scenario's cell, which is what row(INPUT_NAME_COL) and
 * row(scenarioColumn) read.
 */
export function parseScenario(
  fixture: ScenarioFixture,
  dictionary: FactDictionary,
  tables: ScalaTables,
  writableTypeOf: WritableTypeOf,
): Scenario {
  const id = (name: string): string => {
    const value = tables.ids[name];
    if (value === undefined) throw new NotPortedError(`Id constant ${name} missing from scala-tables.json`);
    return value;
  };
  // Scala lines 40-54
  const PREVIOUS_SELF_JOB_ID = id('PREVIOUS_SELF_JOB_ID');
  const PREVIOUS_SPOUSE_JOB_ID = id('PREVIOUS_SPOUSE_JOB_ID');
  const JOB_1_ID = id('JOB_1_ID');
  const JOB_2_ID = id('JOB_2_ID');
  const JOB_3_ID = id('JOB_3_ID');
  const JOB_4_ID = id('JOB_4_ID');
  const ALL_JOBS = [PREVIOUS_SELF_JOB_ID, PREVIOUS_SPOUSE_JOB_ID, JOB_1_ID, JOB_2_ID, JOB_3_ID, JOB_4_ID];
  const SE_SELF_ID = id('SE_SELF_ID');
  const SE_SPOUSE_ID = id('SE_SPOUSE_ID');
  const ALL_SE_SOURCES = [SE_SELF_ID, SE_SPOUSE_ID];
  const SS_ID = id('SS_ID');
  const SS_SPOUSE_ID = id('SS_SPOUSE_ID');
  const ALL_SS_SOURCES = [SS_ID, SS_SPOUSE_ID];

  const setRecords: SetRecord[] = [];
  const notes: string[] = [];
  const set = (scalaLine: number, path: string, value: FactValue): void => {
    const outcome = setFactOutcome(graph, path, value);
    if (outcome.kind !== 'ok') {
      setRecords.push({ source: 'Scenario.scala', scalaLine, path, value: String(value), outcome: `${outcome.kind}: ${outcome.detail}` });
    }
  };

  // Scala lines 107-113
  // We don't support SS benefit YTD or SS withholding YTD
  const socialSecurityOverrideFields = ['Start date', 'End date', 'SS monthly benefit', 'SS monthly withholding'];
  let job1IsPension = false;
  let hasSeenJob1 = false;
  let job2IsPension = false;

  // Scala lines 115-131: fold the rows into a map in sheet order; a later label replaces an
  // earlier one, except that the social security labels get a "2" suffix when already present.
  const csvMap = new Map<string, string>();
  for (const [label, inputValue] of fixture.rows) {
    let inputName = label;
    if (socialSecurityOverrideFields.includes(inputName) && csvMap.has(inputName)) {
      inputName = inputName + '2';
    }
    if (inputName === 'Pension? (1=yes)') {
      if (inputValue === '1' && hasSeenJob1) {
        job2IsPension = true;
      } else if (inputValue === '1') {
        job1IsPension = true;
      }
      hasSeenJob1 = true;
    }
    csvMap.set(inputName, inputValue);
  }
  const csv = (key: string): string => {
    const value = csvMap.get(key);
    if (value === undefined) throw new ScenarioBuildError(`NoSuchElementException: key not found: ${key}`);
    return value;
  };

  // Scala line 135: factPath -> spreadsheetRowValue (a later duplicate fact path replaces an earlier one)
  const spreadsheetFacts = new Map<string, string>();
  for (const [sheetKey, factPath] of tables.sheetRowToWritableFact) {
    spreadsheetFacts.set(factPath, csv(sheetKey));
  }

  // Scala lines 138-139: a graph straight from the dictionary, with no automatic /overrideDate
  const graph = newPortGraph(dictionary);

  // Scala line 142
  ALL_SS_SOURCES.forEach((source) => addItem(graph, '/socialSecuritySources', source));

  // Scala lines 145-147
  ALL_SE_SOURCES.forEach((source) => addItem(graph, '/selfEmploymentSources', source));
  set(146, `/selfEmploymentSources/#${SE_SELF_ID}/filerAssignment`, 'self');
  set(147, `/selfEmploymentSources/#${SE_SPOUSE_ID}/filerAssignment`, 'spouse');

  // Scala lines 150-156
  ALL_JOBS.forEach((job) => addItem(graph, '/jobs', job));
  set(151, `/jobs/#${PREVIOUS_SELF_JOB_ID}/filerAssignment`, 'self');
  set(152, `/jobs/#${PREVIOUS_SPOUSE_JOB_ID}/filerAssignment`, 'spouse');
  set(153, `/jobs/#${JOB_1_ID}/filerAssignment`, 'self');
  set(154, `/jobs/#${JOB_2_ID}/filerAssignment`, 'self');
  set(155, `/jobs/#${JOB_3_ID}/filerAssignment`, 'spouse');
  set(156, `/jobs/#${JOB_4_ID}/filerAssignment`, 'spouse');

  // Scala lines 159-178
  if (job1IsPension) {
    addItem(graph, '/pensions', JOB_1_ID);
    set(161, `/pensions/#${JOB_1_ID}/filerAssignment`, 'self');

    // Set job to be deleted and add info as pension
    spreadsheetFacts.set(`/jobs/#${JOB_1_ID}/amountLastPaycheck`, '$0');
    spreadsheetFacts.set(`/jobs/#${JOB_1_ID}/yearToDateIncome`, '$0');

    spreadsheetFacts.set(`/pensions/#${JOB_1_ID}/startDate`, csv('Job start1'));
    spreadsheetFacts.set(`/pensions/#${JOB_1_ID}/endDate`, csv('Job end1'));
    spreadsheetFacts.set(`/pensions/#${JOB_1_ID}/payFrequency`, csv('payFrequency1 (1=W; 2=BW; 3=SM; 4=M)'));
    spreadsheetFacts.set(`/pensions/#${JOB_1_ID}/mostRecentPayDate`, csv('recentPayDate1'));
    spreadsheetFacts.set(`/pensions/#${JOB_1_ID}/averagePayPerPayPeriodForWithholding`, csv('paymentPerPPd1'));
    spreadsheetFacts.set(`/pensions/#${JOB_1_ID}/yearToDateIncome`, csv('paymentYTD1'));
    spreadsheetFacts.set(`/pensions/#${JOB_1_ID}/averageWithholdingPerPayPeriod`, csv('taxWhPerPPd1'));
    spreadsheetFacts.set(`/pensions/#${JOB_1_ID}/yearToDateWithholding`, csv('taxWhYTD1'));
  }
  // Scala lines 179-198
  if (job2IsPension) {
    addItem(graph, '/pensions', JOB_2_ID);
    set(181, `/pensions/#${JOB_2_ID}/filerAssignment`, 'self');

    // Set job to be deleted and add info as pension
    spreadsheetFacts.set(`/jobs/#${JOB_2_ID}/amountLastPaycheck`, '$0');
    spreadsheetFacts.set(`/jobs/#${JOB_2_ID}/yearToDateIncome`, '$0');

    spreadsheetFacts.set(`/pensions/#${JOB_2_ID}/startDate`, csv('Job start2'));
    spreadsheetFacts.set(`/pensions/#${JOB_2_ID}/endDate`, csv('Job end2'));
    spreadsheetFacts.set(`/pensions/#${JOB_2_ID}/payFrequency`, csv('payFrequency2 (1=W; 2=BW; 3=SM; 4=M)'));
    spreadsheetFacts.set(`/pensions/#${JOB_2_ID}/mostRecentPayDate`, csv('recentPayDate2'));
    spreadsheetFacts.set(`/pensions/#${JOB_2_ID}/averagePayPerPayPeriodForWithholding`, csv('paymentPerPPd2'));
    spreadsheetFacts.set(`/pensions/#${JOB_2_ID}/yearToDateIncome`, csv('paymentYTD2'));
    spreadsheetFacts.set(`/pensions/#${JOB_2_ID}/averageWithholdingPerPayPeriod`, csv('taxWhPerPPd2'));
    spreadsheetFacts.set(`/pensions/#${JOB_2_ID}/yearToDateWithholding`, csv('taxWhYTD2'));
  }

  // Scala lines 200-217
  const ssWithholdingRateSelf = ssWithholdingRate(csv('SS monthly benefit'), csv('SS monthly withholding'));
  const ssWithholdingRateSpouse = ssWithholdingRate(csv('SS monthly benefit2'), csv('SS monthly withholding2'));
  set(216, `/socialSecuritySources/#${SS_ID}/withheldRate`, ssWithholdingRateSelf);
  set(217, `/socialSecuritySources/#${SS_SPOUSE_ID}/withheldRate`, ssWithholdingRateSpouse);

  // Scala lines 221-224: dummy dates for the past jobs
  [PREVIOUS_SELF_JOB_ID, PREVIOUS_SPOUSE_JOB_ID].forEach((jobId) => {
    set(222, `/jobs/#${jobId}/writableStartDate`, '2026-01-01');
    set(223, `/jobs/#${jobId}/writableEndDate`, '2026-01-15');
  });

  // Scala line 227: there's no spreadsheet field for this, we assume it's false
  set(227, '/secondaryFilerIsClaimedOnAnotherReturn', false);

  // Scala lines 230-246: set the rest of the facts based on the mappings, converted by fact type
  for (const [factPath, value] of spreadsheetFacts) {
    const typeNode = writableTypeOf(abstractPath(factPath));
    if (typeNode === undefined) {
      throw new ScenarioBuildError(`No fact definition for '${factPath}' (getDefinition returns null)`);
    }
    if (typeNode === '') {
      throw new NotPortedError(`Type of non-writable fact '${factPath}' is not in fact_inventory.json`);
    }
    let converted: FactValue;
    try {
      if (typeNode === 'Boolean') converted = convertBoolean(value);
      else if (typeNode === 'Day') converted = convertDate(value);
      else if (typeNode.startsWith('Enum(') && typeNode.endsWith(')')) converted = convertEnum(value, typeNode.slice(5, -1));
      else if (typeNode === 'Dollar') converted = javaStrip(value.replaceAll('$', ''));
      else if (typeNode === 'Int') converted = javaToInt(value);
      else converted = value;
    } catch (error: unknown) {
      if (error instanceof NotPortedError) throw error;
      const message = error instanceof Error ? error.message : String(error);
      throw new ScenarioBuildError(`Unable to process fact '${factPath}' with value '${value}': ${message}`, { cause: error });
    }
    const outcome = setFactOutcome(graph, factPath, converted);
    // In Scala, Dollar(...) and Day(...) are constructed inside the Try, so a value those types
    // reject fails there. The bundle validates the same text when it is set.
    if (outcome.kind === 'validationError' && (typeNode === 'Dollar' || typeNode === 'Day')) {
      throw new ScenarioBuildError(`Unable to process fact '${factPath}' with value '${value}': ${outcome.detail}`);
    }
    if (outcome.kind !== 'ok') {
      setRecords.push({ source: 'Scenario.scala', scalaLine: 243, path: factPath, value: String(converted), outcome: `${outcome.kind}: ${outcome.detail}` });
    }
  }

  // Scala lines 248-249
  const wantsItemizedDeduction = csv('Itemize even if smaller (1=yes)') === '1';
  set(249, '/wantsStandardDeduction', !wantsItemizedDeduction);

  // Scala lines 252-257: CTC and ODC eligible dependents
  const childKeys = [1, 2, 3, 4].map((i) => `Child${i}Age`);
  const ages = childKeys.flatMap((key) => (csvMap.has(key) ? [javaToInt(csv(key))] : []));
  const ctcCount = ages.filter((age) => age > 0 && age < 18).length;
  const odcCount = ages.filter((age) => age >= 18).length;
  set(256, '/ctcEligibleDependents', ctcCount);
  set(257, '/odcEligibleDependents', odcCount);

  // Scala lines 260-264: age facts
  set(260, '/primaryFilerAge25OrOlderForEitc', javaToInt(csv('User Age')) >= 25);
  const spouseAge = javaToInt(csv('Spouse Age'));
  if (spouseAge > 0) {
    set(263, '/secondaryFilerAge25OrOlderForEitc', spouseAge >= 25);
  }

  // Scala `.value.get == true`: throws when the result has no value.
  const booleanValue = (path: string): boolean => {
    const result = getFact(graph, path);
    if (!result.hasValue) throw new ScenarioBuildError(`NoSuchElementException: None.get (${path})`);
    return result.value === 'true';
  };

  // Scala lines 267-276: set OB3 questions to zero if there's no SSN
  if (csv('Valid SSN (self)') === '0') {
    set(268, `/jobs/#${PREVIOUS_SELF_JOB_ID}/qualifiedTipIncome`, '0');
    set(269, `/jobs/#${PREVIOUS_SELF_JOB_ID}/overtimeCompensationTotal`, '0');
    set(270, `/jobs/#${JOB_1_ID}/qualifiedTipIncome`, '0');
    set(271, `/jobs/#${JOB_1_ID}/overtimeCompensationTotal`, '0');
    set(272, `/jobs/#${JOB_2_ID}/qualifiedTipIncome`, '0');
    set(273, `/jobs/#${JOB_2_ID}/overtimeCompensationTotal`, '0');
  } else if (booleanValue('/primaryFilerAge65OrOlder') === true) {
    set(275, '/primaryTaxpayerElectsForSeniorDeduction', true);
  }

  // Scala lines 278-287
  if (csv('Valid SSN (spouse)') === '0') {
    set(279, `/jobs/#${PREVIOUS_SPOUSE_JOB_ID}/qualifiedTipIncome`, '0');
    set(280, `/jobs/#${PREVIOUS_SPOUSE_JOB_ID}/overtimeCompensationTotal`, '0');
    set(281, `/jobs/#${JOB_3_ID}/qualifiedTipIncome`, '0');
    set(282, `/jobs/#${JOB_3_ID}/overtimeCompensationTotal`, '0');
    set(283, `/jobs/#${JOB_4_ID}/qualifiedTipIncome`, '0');
    set(284, `/jobs/#${JOB_4_ID}/overtimeCompensationTotal`, '0');
  } else if (booleanValue('/secondaryFilerAge65OrOlder') === true) {
    set(286, '/secondaryTaxpayerElectsForSeniorDeduction', true);
  }

  // Scala lines 289-292
  if (csv('Valid SSN (self)') === '0' && csv('Valid SSN (spouse)') === '0') {
    set(290, '/ctcEligibleDependents', 0);
    set(291, '/odcEligibleDependents', 0);
  }

  // Scala line 295: one scenario (CA) has the spreadsheet accidentally set for 2025
  if (csv('DateRun') === '2/5/2025') {
    set(295, '/overrideDate', '2026-02-05');
  }

  // Scala lines 298-303: remove jobs that don't have any income
  ALL_JOBS.forEach((jobId) => {
    const income = getFact(graph, `/jobs/#${jobId}/income`);
    if (!income.hasValue || income.value === null) {
      throw new ScenarioBuildError(`NoSuchElementException: attempted to retrieve the value of an incomplete result (/jobs/#${jobId}/income)`);
    }
    if (isNumericZero(income.value)) {
      deleteFact(graph, `/jobs/#${jobId}`);
    }
  });

  // Scala lines 306-315: leave payDates "blank" if applicable
  collectionIds(graph, '/jobs').forEach((jobId) => {
    const payDateFactName = `/jobs/#${jobId}/mostRecentPayDate`;
    const payDate = getFact(graph, payDateFactName);
    if (!payDate.hasValue || payDate.value === null) {
      throw new ScenarioBuildError(`NoSuchElementException: attempted to retrieve the value of an incomplete result (${payDateFactName})`);
    }
    if (payDate.value === '1900-01-01') {
      deleteFact(graph, payDateFactName);
    }
  });

  // Scala lines 318-323: remove self-employment sources that have no gross income
  ALL_SE_SOURCES.forEach((selfEmployId) => {
    const grossIncome = getFact(graph, `/selfEmploymentSources/#${selfEmployId}/grossIncome`);
    if (!grossIncome.hasValue || grossIncome.value === null || isNumericZero(grossIncome.value)) {
      deleteFact(graph, `/selfEmploymentSources/#${selfEmployId}`);
    }
  });

  // Scala line 326: set isAllYear for the four current jobs
  [JOB_1_ID, JOB_2_ID, JOB_3_ID, JOB_4_ID].forEach((jobId) => set(326, `/jobs/#${jobId}/isAllYear`, false));

  // Scala line 328: factGraph.save() has no counterpart in the JavaScript bundle.
  notes.push('graph.save() (Scala line 328) is not available in the JavaScript bundle and was not called');

  // Scala lines 62-80 (the Scenario case class)
  const derived = new Map(tables.derivedFactToSheetRow);
  return {
    csv: csvMap,
    graph,
    setRecords,
    notes,
    getExpectedSheetValueByFactPath(factPath: string): readonly [string, string] {
      const rowName = derived.get(factPath);
      if (rowName === undefined) throw new ScenarioBuildError(`NoSuchElementException: key not found: ${factPath}`);
      return [rowName, javaStrip(csv(rowName).replaceAll('$', ''))];
    },
  };
}
