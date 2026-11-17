// Scenario converter (T-ENG-02 step 2). Writes one JSON file per IRS UAT scenario column:
//   tests/fixtures/irs-uat/scenarios/col-NNN.json  { column, name, rows: [[label, cell], ...] }
//   tests/fixtures/irs-uat/index.json              source hashes and the column-to-name table
// Rows keep sheet order and repeats; cells are written exactly as read.
import { join } from 'node:path';
import {
  columnFile, fixturesRoot, parseCsv, parseSpecTests, readSource, scenarioColumns, verifySources, writeJson,
} from './lib.mjs';

const EXPECTED = { scenarios: 86, columns: 98 };

const hashes = verifySources();
const rows = parseCsv(readSource('csv'));
const widths = new Set(rows.map((row) => row.length));
if (widths.size !== 1 || !widths.has(EXPECTED.columns)) {
  throw new Error(`Expected every CSV row to have ${EXPECTED.columns} cells; found widths ${[...widths].join(', ')}`);
}
if (!rows[0][0].startsWith('﻿')) throw new Error('Expected the CSV to start with a byte-order mark');

const tests = parseSpecTests(readSource('specScala'));
const scenarios = scenarioColumns(rows, tests.map((test) => test.name));
const distinct = new Set(scenarios.map((scenario) => scenario.column));
if (distinct.size !== scenarios.length) throw new Error('Two tests resolve to the same column');

for (const { column, name } of scenarios) {
  writeJson(join(fixturesRoot, 'scenarios', columnFile(column)), {
    column,
    name,
    rows: rows.map((row) => [row[0], row[column]]),
  });
}
writeJson(join(fixturesRoot, 'index.json'), {
  sources: hashes,
  csvRows: rows.length,
  csvColumns: EXPECTED.columns,
  scenarios: [...scenarios].sort((a, b) => a.column - b.column),
});

console.log(`Scenarios: ${scenarios.length} (expected ${EXPECTED.scenarios}); CSV rows: ${rows.length}`);
if (scenarios.length !== EXPECTED.scenarios) {
  console.error('Scenario count differs from the card');
  process.exit(1);
}
