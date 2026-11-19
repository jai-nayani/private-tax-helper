// Loads the generated IRS UAT fixtures and runs scenarios through the port (T-ENG-02).
// Shared by the vitest suites (*.irs.mjs) and tools/uat/report.mjs, so the report always
// reflects a fresh run. Node 24 loads the .ts modules directly.
import { readFileSync } from 'node:fs';
import { FactDictionaryFactory } from '../../vendor/irs/factgraph-3.1.0.mjs';
import { scenarioDictionary } from '../../scripts/build-dictionary.mjs';
import { readUpstreamDictionary } from '../../scripts/read-dictionary.mjs';
import { abstractPath, NotPortedError, parseScenario } from './mapping.ts';
import { applySet, causeText, check, checkPlainAssert } from './checks.ts';

const fixtures = new URL('../../../../tests/fixtures/irs-uat/', import.meta.url);
const readJson = (relative) => JSON.parse(readFileSync(new URL(relative, fixtures), 'utf8'));
const columnFile = (column) => `col-${String(column).padStart(3, '0')}.json`;

export const GROUPS = ['return', 'withholding'];

export function loadContext() {
  const index = readJson('index.json');
  const tables = readJson('scala-tables.json');
  const inventory = JSON.parse(readFileSync(new URL('../../../../docs/RESEARCH/generated/fact_inventory.json', import.meta.url), 'utf8'));
  // The shipped dictionary, with upstream's fact where a patch reads data the IRS scenarios do
  // not have (P-03, D-116).
  const dictionary = FactDictionaryFactory.importFromXml(scenarioDictionary(readUpstreamDictionary()));
  const scenarios = index.scenarios.map(({ column, name }) => ({
    column,
    name,
    fixture: readJson(`scenarios/${columnFile(column)}`),
    assertions: readJson(`expected/${columnFile(column)}`),
  }));
  const writableTypeOf = (path) => (path in inventory ? inventory[path].writableType : undefined);
  return { index, tables, dictionary, scenarios, writableTypeOf };
}

/**
 * Build one scenario, then run its test body in source order: graph sets, helper assertions
 * and plain asserts, as the IRS test does. Every step runs whatever `group` is (a set changes
 * the graph for the steps after it); only results in `group` are returned (all when omitted).
 */
export function runScenario(context, scenario, group) {
  const inGroup = (step) => step.kind !== 'set' && (group === undefined || step.group === group);
  const assertions = scenario.assertions.filter(inGroup);
  let built;
  try {
    built = parseScenario(scenario.fixture, context.dictionary, context.tables, context.writableTypeOf);
  } catch (error) {
    const status = error instanceof NotPortedError ? 'mappingNotPorted' : 'engineError';
    const message = error instanceof Error ? `${error.name}: ${error.message}${causeText(error)}` : String(error);
    return {
      column: scenario.column,
      name: scenario.name,
      buildError: { status, message },
      setRecords: [],
      notes: [],
      overrideDate: null,
      results: assertions.map((assertion) => ({
        kind: assertion.kind, factPath: assertion.factPath, expected: assertion.expected ?? assertion.accessor,
        ...(assertion.offset === undefined ? {} : { offset: assertion.offset }), line: assertion.line, group: assertion.group,
        status, actual: null, sheetRow: null, sheetCell: null, message: `scenario did not build: ${message}`,
      })),
    };
  }
  const results = [];
  for (const step of scenario.assertions) {
    if (step.kind === 'set') {
      const record = applySet(built, step);
      if (record) built.setRecords.push(record);
      continue;
    }
    const result = step.kind === 'assert' ? checkPlainAssert(built, step) : check(built, step);
    if (inGroup(step)) results.push(result);
  }
  const override = built.graph.get('/overrideDate');
  return {
    column: scenario.column,
    name: scenario.name,
    buildError: null,
    setRecords: built.setRecords,
    notes: built.notes,
    overrideDate: override.hasValue ? override.get.toString() : null,
    dateRunCell: built.csv.get('DateRun') ?? null,
    results,
  };
}

export { abstractPath };
