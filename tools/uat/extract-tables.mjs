// Extracts the id constants, SHEET_ROW_TO_WRITABLE_FACT and DERIVED_FACT_TO_SHEET_ROW from
// Scenario.scala into tests/fixtures/irs-uat/scala-tables.json (T-ENG-02 step 4). Not retyped.
import { join } from 'node:path';
import { fixturesRoot, parseScalaIds, parseScalaMap, readSource, verifySources, writeJson } from './lib.mjs';

verifySources();
const scenarioScala = readSource('scenarioScala');
const ids = parseScalaIds(scenarioScala);
const sheetRowToWritableFact = parseScalaMap(scenarioScala, 'SHEET_ROW_TO_WRITABLE_FACT', ids);
const derivedFactToSheetRow = parseScalaMap(scenarioScala, 'DERIVED_FACT_TO_SHEET_ROW', ids);

// Scala Map semantics: a repeated key keeps its last value. Report repeats instead of hiding them.
const repeats = (pairs) => pairs.map(([key]) => key).filter((key, index, all) => all.indexOf(key) !== index);

writeJson(join(fixturesRoot, 'scala-tables.json'), {
  source: 'docs/SPIKE/vendor/irs-twe/tests/Scenario.scala',
  ids,
  sheetRowToWritableFact,
  derivedFactToSheetRow,
  repeatedKeys: {
    sheetRowToWritableFact: repeats(sheetRowToWritableFact),
    derivedFactToSheetRow: repeats(derivedFactToSheetRow),
  },
});
console.log(`Ids: ${Object.keys(ids).length}; SHEET_ROW_TO_WRITABLE_FACT: ${sheetRowToWritableFact.length}; `
  + `DERIVED_FACT_TO_SHEET_ROW: ${derivedFactToSheetRow.length} (repeated keys: ${repeats(derivedFactToSheetRow).join(', ') || 'none'})`);
