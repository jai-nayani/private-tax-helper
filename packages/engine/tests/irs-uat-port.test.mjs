// Unit tests for the IRS UAT port and converters (T-ENG-02). They test the port's own
// behaviour (conversions, parsing, failure detection); they contain no tax answer values.
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { FactDictionaryFactory } from '../vendor/irs/factgraph-3.1.0.mjs';
import { loadEngine } from '../src/load.ts';
import { getFact } from '../src/facts.ts';
import { readDictionary } from '../scripts/read-dictionary.mjs';
import {
  convertBoolean, convertDate, convertEnum, javaStrip, newPortGraph, NotPortedError, parseScenario,
  ScenarioBuildError, ssWithholdingRate,
} from './irs-uat/mapping.ts';
import { check, checkPlainAssert, literalCents, sheetCents } from './irs-uat/checks.ts';
import { parseCsv, parseSpecSteps } from '../../../tools/uat/lib.mjs';

const fixture = (relative) => JSON.parse(readFileSync(new URL(`../../../tests/fixtures/irs-uat/${relative}`, import.meta.url), 'utf8'));
let dictionaryXml;
let dictionary;
beforeAll(() => {
  dictionaryXml = readDictionary();
  dictionary = FactDictionaryFactory.importFromXml(dictionaryXml);
});

describe('graphs for the IRS port (D-68)', () => {
  it('a port graph has no /overrideDate until the mapping sets one', () => {
    expect(getFact(newPortGraph(dictionary), '/overrideDate').hasValue).toBe(false);
    expect(getFact(loadEngine(dictionaryXml).newGraph(), '/overrideDate').value).toBe('2026-12-31');
  });
  it('the first scenario takes /overrideDate from its DateRun cell', () => {
    const index = fixture('index.json');
    const first = index.scenarios[0];
    const scenario = parseScenario(fixture(`scenarios/col-${String(first.column).padStart(3, '0')}.json`), dictionary,
      fixture('scala-tables.json'), writableTypeOf());
    expect(getFact(scenario.graph, '/overrideDate').value).toBe(convertDate(scenario.csv.get('DateRun')));
    expect(scenario.csv.has('Start date2')).toBe(true);
  });
});

function writableTypeOf() {
  const inventory = JSON.parse(readFileSync(new URL('../../../docs/RESEARCH/generated/fact_inventory.json', import.meta.url), 'utf8'));
  return (path) => (path in inventory ? inventory[path].writableType : undefined);
}

describe('Scala conversions', () => {
  it('convertDate follows Scenario.scala lines 340-352', () => {
    expect(convertDate('2/15/2026')).toBe('2026-02-15');
    expect(convertDate('2/0/26')).toBe('2026-02-01');
    expect(convertDate('12/31/2026')).toBe('2026-12-31');
    expect(() => convertDate('2/5')).toThrow(ScenarioBuildError);
    expect(() => convertDate('a/5/2026')).toThrow(ScenarioBuildError);
  });
  it('convertBoolean accepts only "0" and "1"', () => {
    expect(convertBoolean('0')).toBe(false);
    expect(convertBoolean('1')).toBe(true);
    expect(() => convertBoolean('2')).toThrow(ScenarioBuildError);
    expect(() => convertBoolean('')).toThrow(ScenarioBuildError);
  });
  it('convertEnum uses the Scala tables and rejects unknown codes', () => {
    expect(convertEnum('4', '/filingStatusOptions')).toBe('headOfHousehold');
    expect(convertEnum('2', '/payFrequencyOptions')).toBe('biWeekly');
    expect(convertEnum('0', '/overtimeCompensationRateOptions')).toBe('onePointFive');
    expect(() => convertEnum('9', '/filingStatusOptions')).toThrow(ScenarioBuildError);
    expect(() => convertEnum('1', '/unknownOptions')).toThrow(ScenarioBuildError);
  });
  it('the social security ratio is classified exactly', () => {
    expect(ssWithholdingRate('$1,000', '$70')).toBe('seven');
    expect(ssWithholdingRate('1000', '100')).toBe('ten');
    expect(ssWithholdingRate('2,000.00', '440')).toBe('twentyTwo');
    expect(ssWithholdingRate('0', '0')).toBe('zero');
    expect(ssWithholdingRate('1000', '0')).toBe('zero');
    expect(() => ssWithholdingRate('0', '5')).toThrow(ScenarioBuildError);
    expect(() => ssWithholdingRate('1000', '71')).toThrow(ScenarioBuildError);
    expect(() => ssWithholdingRate('1e3', '70')).toThrow(NotPortedError);
  });
  it('javaStrip removes Java whitespace and keeps a byte-order mark', () => {
    expect(javaStrip('  12 \t')).toBe('12');
    expect(javaStrip('﻿ 5 ')).toBe('﻿ 5');
  });
});

describe('assertion checks detect divergence', () => {
  let scenario;
  let assertions;
  beforeAll(() => {
    const first = fixture('index.json').scenarios[0];
    const file = `col-${String(first.column).padStart(3, '0')}.json`;
    scenario = parseScenario(fixture(`scenarios/${file}`), dictionary, fixture('scala-tables.json'), writableTypeOf());
    assertions = fixture(`expected/${file}`).filter((step) => step.kind === 'equals');
  });
  it('an unchanged assertion passes', () => {
    expect(check(scenario, assertions[0]).status).toBe('pass');
  });
  it('a wrong expected value fails', () => {
    const wrong = { ...assertions[0], expected: String(BigInt(assertions[0].expected) + 1n) };
    const result = check(scenario, wrong);
    expect(result.status).toBe('portedAndDiverging');
    expect(result.message).toContain('!= expected');
  });
  it('a wrong offset fails against the sheet', () => {
    const result = check(scenario, { ...assertions[0], kind: 'offset', offset: '1' });
    expect(result.status).toBe('portedAndDiverging');
    expect(result.message).toContain('offset');
  });
  it('sheet cells are read with the IRS Dollar parser (D-92)', () => {
    expect(sheetCents('156,000')).toBe(15600000n);
    expect(sheetCents('(10,240)')).toBe(-1024000n);
    expect(sheetCents('1.234')).toBe(null);
    expect(sheetCents('abc')).toBe(null);
    const unreadable = { ...scenario, getExpectedSheetValueByFactPath: () => ['Some row', 'abc'] };
    expect(check(unreadable, assertions[0]).status).toBe('unreadableSheetCell');
  });
  it('literals become exact cents', () => {
    expect(literalCents('.53')).toBe(53n);
    expect(literalCents('-232')).toBe(-23200n);
    expect(() => literalCents('1.234')).toThrow(NotPortedError);
  });
  it('plain asserts compare like Scala', () => {
    const step = { kind: 'assert', factPath: assertions[0].factPath, accessor: 'value.get', operator: '==', line: 1, group: 'return' };
    expect(checkPlainAssert(scenario, { ...step, expected: assertions[0].expected }).status).toBe('pass');
    expect(checkPlainAssert(scenario, { ...step, expected: '1' }).status).toBe('portedAndDiverging');
    expect(checkPlainAssert(scenario, { ...step, accessor: 'hasValue' }).status).toBe('pass');
  });
});

describe('converter parsing', () => {
  it('parses quoted CSV fields and keeps a byte-order mark', () => {
    const rows = parseCsv('﻿a,"b,c","d\ne","f""g"\nh,,i,\n');
    expect(rows).toEqual([['﻿a', 'b,c', 'd\ne', 'f"g'], ['h', '', 'i', '']]);
  });
  const spec = (body) => `test("T") { td =>\n    val scenario = td.scenario\n${body}\n  }\n`;
  it('reads helper calls, multi-line calls with a trailing comma, sets and plain asserts in order', () => {
    const { steps } = parseSpecSteps(spec([
      '    scenario.graph.set("/wantsStandardDeduction", false)',
      '    scenario.assertEquals("/agi", 100)',
      '    scenario.assertOffset(\n      "/agi",\n      100,\n      -2,\n    )',
      '    // scenario.assertEquals("/agi", 1)',
      '    assert(scenario.graph.get("/agi").value.get == 100)',
    ].join('\n')), {});
    expect(steps.map((step) => step.kind)).toEqual(['set', 'equals', 'offset', 'assert']);
    expect(steps[2]).toMatchObject({ expected: '100', offset: '-2' });
  });
  it('stops on a statement it does not recognise', () => {
    expect(() => parseSpecSteps(spec('    val x = scenario.getFact("/agi")'), {})).toThrow('Unrecognised statement');
  });
});
