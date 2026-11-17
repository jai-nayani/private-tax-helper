// Assertion converter (T-ENG-02 step 3). Writes, for each scenario column,
//   tests/fixtures/irs-uat/expected/col-NNN.json
// the statements of that scenario's test body in source order:
//   { kind: "equals" | "offset", factPath, expected, offset?, line, group }   (the card's list)
//   { kind: "set", factPath, value, valueType, line }                         (graph changes)
//   { kind: "assert", factPath, accessor, operator?, expected?, line, group } (plain asserts)
// Expected values and offsets are kept as written in UatScenariosSpec.scala (strings).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  WITHHOLDING_MODULES, abstractPath, columnFile, fixturesRoot, parseCsv, parseScalaIds, parseSpecSteps,
  readSource, repoRoot, scenarioColumns, verifySources, writeJson,
} from './lib.mjs';

const EXPECTED = {
  tests: 86, assertions: 957,
  returnEquals: 500, returnOffset: 22, withholdingEquals: 389, withholdingOffset: 46,
};

verifySources();
const ids = parseScalaIds(readSource('scenarioScala'));
const { tests, steps } = parseSpecSteps(readSource('specScala'), ids);
const inventory = JSON.parse(readFileSync(join(repoRoot, 'docs/RESEARCH/generated/fact_inventory.json'), 'utf8'));

const groupOf = (factPath) => {
  const entry = inventory[abstractPath(factPath)];
  if (!entry) throw new Error(`Fact not in fact_inventory.json: ${factPath}`);
  return WITHHOLDING_MODULES.has(entry.module) ? 'withholding' : 'return';
};

const columns = scenarioColumns(parseCsv(readSource('csv')), tests.map((test) => test.name));
const columnByName = new Map(columns.map(({ column, name }) => [name, column]));
const counts = {
  tests: tests.length, assertions: 0, returnEquals: 0, returnOffset: 0, withholdingEquals: 0, withholdingOffset: 0,
  graphSets: 0, plainAsserts: 0,
};

for (const test of tests) {
  const list = steps.filter((step) => step.test === test.name).map(({ test: _t, ...step }) => {
    if (step.kind === 'set') {
      counts.graphSets += 1;
      return step;
    }
    const group = groupOf(step.factPath);
    if (step.kind === 'assert') {
      counts.plainAsserts += 1;
      return { ...step, group };
    }
    counts.assertions += 1;
    counts[`${group}${step.kind === 'equals' ? 'Equals' : 'Offset'}`] += 1;
    return { ...step, group };
  });
  writeJson(join(fixturesRoot, 'expected', columnFile(columnByName.get(test.name))), list);
}

const lines = Object.entries(EXPECTED).map(([key, want]) => `${key}: ${counts[key]} (card: ${want})${counts[key] === want ? '' : '  <-- DIFFERS'}`);
console.log(lines.join('\n'));
console.log(`also in the test bodies: graph sets ${counts.graphSets}, plain asserts ${counts.plainAsserts}`);
if (Object.entries(EXPECTED).some(([key, want]) => counts[key] !== want)) {
  console.error('Assertion counts differ from the card');
  process.exit(1);
}
