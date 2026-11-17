# T-ENG-02: reproduce the IRS's own test scenarios (gate G1)

For the implementer (Codex). Paste `docs/PROMPTS/01_CODEX_IMPLEMENTER.md` first, then this whole card. Give it only after T-ENG-01 has been accepted. Issued 2026-11-16 by the architect. It replaces the pre-filled card in `docs/PROMPTS/03_TASK_CARD_TEMPLATE.md`.

```text
TASK CARD
ID and title: T-ENG-02  Reproduce the IRS's own test scenarios through the unmodified rules

Goal: The 86 scenarios in the IRS spreadsheet run through `packages/engine` and are checked
against every value the IRS test file asserts, with an exact, honest report of what
reproduces and what does not.

Why it matters: This is gate G1 (docs/DECISIONS.md). It decides whether the IRS JavaScript
bundle gives the values the IRS itself expects. The gate passes when every return-level
assertion reproduces exactly. The architect makes the gate decision from your report; your
job is a faithful port and exact numbers, not a green result.

Read first:
- AGENTS.md (repository root)
- docs/DECISIONS.md: the Gates section (G1), D-65 and D-68
- docs/SPIKE/vendor/irs-twe/tests/Scenario.scala, all 598 lines. This file is the
  specification of the mapping.
- docs/SPIKE/vendor/irs-twe/tests/UatScenariosSpec.scala: lines 1 to 50, the assertion
  helpers at the end of the file (`assertEquals`, `assertOffset`), and the 86 tests
- docs/RESEARCH/IRS_ENGINE_NOTES.md section 3 (how to set each value type from JavaScript)
- docs/SPIKE/vendor/irs-twe/docs/fg-components.reference.js (how the IRS page calls the
  bundle), for any graph method you need that T-ENG-01 did not wrap

Inputs you are given:
- docs/SPIKE/vendor/irs-twe/tests/twe-uat-split-withholdings-2026-04-30.csv
- The two Scala files above
- docs/SPIKE/vendor/SHA256SUMS.txt (hashes of all three)
- docs/RESEARCH/generated/fact_inventory.json (for each fact path: its module and, for
  inputs, its `writableType`)
- packages/engine from T-ENG-01

Facts about these files, checked by the architect on 2026-11-16. If you find otherwise, stop
and report; do not adjust anything to fit.
- The CSV starts with a byte-order mark. It has 98 columns: column 0 holds the row labels
  and 86 columns hold scenarios.
- The IRS test code finds a scenario by matching the test name against the SECOND row of the
  sheet (`rows(1)`, first cell "Key scenario feature:"), first match wins. The index in
  docs/RESEARCH/generated/uat_scenarios_index.md says the row labelled "Scenario:" is used.
  That is wrong.
- Many row labels repeat ("Start Date" eight times, "Pension? (1=yes)" four times). The Scala
  code folds the rows into a map in sheet order, so a later row overwrites an earlier one with
  the same label. Four Social Security labels get a "2" suffix on their second occurrence.
  Pension detection depends on the order of the "Pension? (1=yes)" rows.
- UatScenariosSpec.scala has 86 tests and 957 live assertions. One more assertion is
  commented out. One `assertOffset` call spans several lines.
- By the rule in step 3 below: 522 return-level assertions (500 assertEquals, 22
  assertOffset) and 435 withholding assertions (389 assertEquals, 46 assertOffset).

Work on a git branch named `t-eng-02`, created from the accepted T-ENG-01 state. Commit there.
Do not push and do not merge.

Build:
1. Hash check. Before any conversion, verify the CSV and both Scala files against
   docs/SPIKE/vendor/SHA256SUMS.txt. Stop on a mismatch.
2. Scenario converter (a script under tools/uat/). Read the CSV with a real CSV parser
   (quoted fields, embedded commas and line breaks). Write
   tests/fixtures/irs-uat/scenarios/col-NNN.json for each of the 86 scenario columns:
   { "column": <0-based CSV column index>, "name": <the cell in the second row>,
     "rows": [ [<row label>, <raw cell>], ... ] } with every row, in sheet order, cells
   unmodified. Keep `rows` as an ordered list, not an object: the order and the repeats
   matter. Also write tests/fixtures/irs-uat/index.json with the source file hashes and the
   column-to-name table.
3. Assertion converter (a script under tools/uat/). Parse UatScenariosSpec.scala into
   tests/fixtures/irs-uat/expected/col-NNN.json: a list of
   { "kind": "equals" | "offset", "factPath": ..., "expected": <the number as written, kept
     as a string>, "offset": <for offset only>, "line": <source line>, "group": "return" |
     "withholding" }.
   - Replace the id constants in fact paths (JOB_1_ID and the rest) with the values parsed
     from Scenario.scala. Do not type the ids by hand.
   - Skip commented-out lines. Handle the multi-line call.
   - "group" is "withholding" when the fact (with each `#<id>` turned into `*`) is defined
     in withholdingCalculations.xml, splitWithholdingCalculations.xml, w4.xml,
     pensionForms.xml, payPeriodCalculations.xml or pensionPayPeriodCalculations.xml
     according to fact_inventory.json. Otherwise it is "return".
   - The converter must print and check the counts given above (86, 957, 500, 22, 389, 46).
4. The mapping (packages/engine/test/irs-uat/mapping.ts): a faithful port of `parseScenario`
   and its helpers from Scenario.scala. Port every statement, in the same order. Put the
   Scala line range in a comment above each block. In particular, keep:
   - the fold of rows into a map, the "2" suffix rule and the pension detection, exactly as
     written;
   - the fixed collection ids and owner assignments;
   - SHEET_ROW_TO_WRITABLE_FACT and DERIVED_FACT_TO_SHEET_ROW, extracted from the Scala file
     by a script into a generated JSON file, not retyped;
   - conversion by fact type, with the type taken from fact_inventory.json: booleans accept
     only "0" and "1" and anything else is an error; dates follow `convertDate` (a day below
     1 becomes 1, a two-digit year gets 2000 added); enums follow the Scala tables; dollar
     cells have "$" removed and are trimmed;
   - `/overrideDate` set from the "DateRun" cell, including the special case on Scala line
     295. Do not set it to 2026-12-31 here (D-68);
   - every special case, deletion and the final `isAllYear = false` writes, and `save()` if
     the JavaScript graph has it.
   If a Scala statement uses something the JavaScript bundle does not offer, stop and list
   the statement. Do not approximate it.
5. The checks, mirroring the two Scala helpers exactly:
   - equals: the fact equals the sheet cell, and the fact equals the expected number.
   - offset: the fact equals the expected number, and the fact plus the offset equals the
     sheet cell.
   The sheet cell is found through DERIVED_FACT_TO_SHEET_ROW and read as the Scala `getInput`
   does. Compare money as integer cents obtained by string operations. If a sheet cell is not
   a plain decimal number after "$" and spaces are removed (thousands separators, brackets,
   more than two decimals, empty), do not guess how the IRS code would read it. Record the
   assertion as "unreadable sheet cell", with the cell text, and report it.
6. Tests. One test per scenario.
   - `pnpm test:irs` runs the return-level assertions. This is the gate.
   - `pnpm test:irs:withholding` runs the withholding assertions. They are reported and do
     not gate. Failures here are recorded, not fixed.
7. A report script that writes docs/reports/T-ENG-02-results.md from the test run: totals
   for each group; for each scenario the number of assertions passed out of the number
   present, per group; and for each failing scenario the FIRST diverging fact with expected
   and actual values. Classify every failure as one of: "mapping statement not ported",
   "ported and diverging", "unreadable sheet cell", "engine error" (with the message).

Do not:
- Change an expected value, a sheet cell, a tolerance, or the CSV. There is no tolerance:
  values are equal to the cent or they are not.
- Special-case a scenario by name or column, beyond the special cases in Scenario.scala
  itself.
- Skip, mark as todo, or delete a failing test to get a clean run.
- Modify a vendored file, or investigate or "fix" the rules. A divergence is a finding to
  report.
- Type any file under tests/fixtures/irs-uat/ by hand.

Acceptance criteria:
- Running both converters twice gives byte-identical files, and the converter counts match
  the counts in this card.
- All 86 scenarios are attempted. The report exists and its totals match a fresh run of
  `pnpm test:irs` and `pnpm test:irs:withholding`.
- Every failure is classified. "Mapping statement not ported" must be zero for the card to
  be done; otherwise the result is "partly done".
- `pnpm test`, `pnpm typecheck` and `pnpm check:vendor` still pass, offline.
- `git diff main -- docs/` shows only the new file docs/reports/T-ENG-02-results.md.
- The gate itself (all 522 return-level assertions reproduce) is reported as a number. If it
  is below 522, that is not a reason to change anything; report it.

Out of scope for this card: adapting the rules for returns, modelling a W-2, the adapter, the
overlay, explaining withholding failures.

If blocked: report how many scenarios build a graph without error, the first Scala statement
you could not port (with its line number), and the result for the scenario named
"Single filer, new job".

Size: L
```

## Addendum, 2026-11-17 (after T-ENG-01 was accepted and merged)

```text
ADDENDUM TO T-ENG-02, issued 2026-11-17 by the architect. Where it differs from the card, the
addendum wins. It aligns the card with what T-ENG-01 actually built (merged into main as
a2d1f48).

1. Folder. T-ENG-01 keeps engine tests in packages/engine/tests/ (plural). Put the port there:
   packages/engine/tests/irs-uat/mapping.ts and the IRS test files next to it, not in a new
   test/ folder. Every new .ts file under packages/engine must be covered by
   `pnpm typecheck`: extend the "include" in packages/engine/tsconfig.json, and keep the
   strict settings.

2. Keep the IRS suites out of `pnpm test`. They run only through `pnpm test:irs` and
   `pnpm test:irs:withholding`. Their failures are findings, not breakages, and `pnpm test`
   must stay green and offline.

3. /overrideDate. loadEngine().newGraph() sets /overrideDate to 2026-12-31 on every graph
   (AGENTS.md, Always 3). The IRS port is the one exception (D-68). Do not change loadEngine
   or its public API. In tests/irs-uat, build graphs directly from the bundle's
   FactDictionaryFactory and GraphFactory, the same way src/load.ts does but without the
   automatic date, so /overrideDate is set only where Scenario.scala sets it: through the
   "DateRun" row of SHEET_ROW_TO_WRITABLE_FACT and the special case on Scala line 295. Add a
   test that such a graph has no /overrideDate before mapping. Report how many of the 86
   scenarios have an empty DateRun cell.

4. Graph methods. Use setFact, getFact and addItem from src/facts.ts. If the port needs a
   graph method they do not wrap (for example delete or save), add it to src/facts.ts with
   the same error pattern (code and path) and a test, and declare it in
   src/irs-factgraph.d.ts without `any`.

5. Commands. Add `test:irs` and `test:irs:withholding` to the Commands section of the root
   AGENTS.md. Change nothing else in that file.

6. Branch. Your folder is a git worktree already on branch t-eng-02, created from main after
   the T-ENG-01 merge. Stay on it. Commit there. Never push or merge.
```
