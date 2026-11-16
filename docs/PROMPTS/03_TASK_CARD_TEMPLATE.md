# Task card template, with the first two cards filled in

> **The two pre-filled cards below are superseded.** Use the corrected cards in `docs/cards/T-ENG-01.md` and `docs/cards/T-ENG-02.md`. The template itself is current.

A task card is the only thing the implementer receives besides the standing prompt. It must be complete on its own.

## Template

```text
TASK CARD
ID and title:
Goal (one sentence, the user-visible or test-visible outcome):
Why it matters (one sentence):
Read first: (exact file paths)
Inputs you are given: (files, fixtures, contracts)
Build: (numbered, concrete)
Do not: (the two or three most tempting mistakes for this card)
Acceptance criteria: (each one checkable by running something)
Out of scope for this card:
If blocked: (what to deliver instead)
Size: S | M | L
```

---

## Card T-ENG-01 (pre-filled; architect to confirm)

```text
TASK CARD
ID and title: T-ENG-01  Engine package with vendored IRS rules and the eight spike cases

Goal: A package `packages/engine` that loads the IRS tax-year-2026 rules through the IRS Fact
Graph bundle and passes the eight verified cases as automated tests.

Why it matters: Everything else is built on this; it must be reproducible and tamper-evident.

Read first:
- AGENTS.md
- docs/RESEARCH/IRS_ENGINE_NOTES.md  (sections 1 to 6)
- docs/SPIKE/merge-facts.mjs and docs/SPIKE/run-cases.mjs
- docs/SPIKE/vendor/VENDORED.md

Inputs you are given:
- docs/SPIKE/vendor/irs-twe/facts/*.xml (43 modules) and factgraph-3.1.0.mjs
- docs/SPIKE/vendor/SHA256SUMS.txt
- docs/SPIKE/expected-output.txt

Build:
1. Copy the 43 XML modules, FactDictionaryModule.rng, factgraph-3.1.0.mjs and LICENSE.md into
   packages/engine/vendor/irs/ unchanged. Write packages/engine/vendor/irs/SHA256SUMS and
   VENDORED.md (repo, commit 31e040b58d57c68d17309f8c1942969d2dae93b4, upstream paths).
2. scripts/check-vendor: recompute hashes and fail on any difference.
3. src/build-dictionary.ts: merge the modules exactly as merge-facts.mjs does (concatenate the
   contents of each <Facts>), sorted by file name, into dist/dictionary.xml, plus
   dist/dictionary.meta.json with the upstream commit and a hash of the merged file.
4. src/load.ts: loadEngine() returns { dict, newGraph() }. Import the bundle as an ES module.
5. A thin typed wrapper: setFact(graph, path, value), getFact(graph, path) →
   { hasValue, complete, value: string | null }, addItem(graph, collectionPath, id).
   Read values with result.get.toString(). Never String(result).
6. Port the eight cases from run-cases.mjs as Vitest tests with the same expected /totalTax
   values: 5023, 9876, 3243, 2623, 3223 (the deliberately wrong dividend mapping), 2623,
   4783, 1657. Assert the intermediate values shown in expected-output.txt too.
7. A test that records dictionary load time and prints it.

Do not:
- Change any vendored file, or "tidy" the XML.
- Call graph.explainAndSolve.
- Add runtime dependencies to packages/engine.

Acceptance criteria:
- `pnpm --filter engine test` passes; eight cases green.
- `pnpm check:vendor` passes, and fails after a one-byte edit to any vendored file (show it).
- dist/dictionary.xml is byte-identical on two consecutive builds.
- No network access during build or test.

Out of scope for this card: the adapter from TaxInput, withholding, scope guard, trace, UI.

If blocked: deliver steps 1 to 3 and report the exact error from step 4.

Size: M
```

---

## Card T-ENG-02 (pre-filled; architect to confirm). This is the Day-2 gate.

```text
TASK CARD
ID and title: T-ENG-02  Reproduce the IRS's own test scenarios through the unmodified rules

Goal: The 86 scenarios in the IRS spreadsheet run through our JavaScript engine and reproduce
the values the IRS test code asserts.

Why it matters: This is the go/no-go for using the IRS bundle as the shipping engine. Gate:
at least 30 of 86 scenarios with every assertion exact.

Read first:
- docs/SPIKE/vendor/irs-twe/tests/Scenario.scala        (all 598 lines; the mapping is the task)
- docs/SPIKE/vendor/irs-twe/tests/UatScenariosSpec.scala (about 980 assertEquals lines)
- docs/RESEARCH/generated/uat_scenarios_index.md
- docs/RESEARCH/IRS_ENGINE_NOTES.md section 3 (how to set each value type)

Inputs you are given:
- docs/SPIKE/vendor/irs-twe/tests/twe-uat-split-withholdings-2026-04-30.csv
  (row 2 holds the key feature, the row labelled "Scenario:" holds the scenario name;
   one scenario per column)

Build:
1. tools/uat-to-json: convert the CSV, unmodified, into tests/fixtures/irs-uat/<name>.json,
   one file per scenario: { name, column, rows: { "<row label>": "<raw cell>" } }. Handle the
   duplicate Social Security row labels exactly as Scenario.scala does (second occurrence gets
   a "2" suffix).
2. tools/uat-assertions-to-json: parse UatScenariosSpec.scala into
   tests/fixtures/irs-uat/<name>.expected.json: [{ factPath, expected }]. Values come only from
   that file.
3. tests/irs-uat/mapping.ts: a faithful port of parseScenario from Scenario.scala. Every step,
   in the same order: the job, pension, self-employment and Social Security collections with
   the same fixed ids; SHEET_ROW_TO_WRITABLE_FACT; type conversion by fact type (boolean "0"/"1",
   dates m/d/y, the enum tables for filing status, pay frequency, Social Security withholding
   rate and overtime rate, dollars with "$" stripped); pension substitution; previous-job dummy
   dates; child ages to credit counts; EITC age flags; SSN validity rules; the 2025-dated
   scenario override; removal of zero-income jobs and empty self-employment sources; blank pay
   dates; isAllYear = false for the four jobs. Comment each block with the Scala line range it
   ports.
4. A test per scenario that builds the graph and checks every expected fact exactly.
5. A summary reporter: scenarios fully passing, and for each failing scenario the FIRST
   diverging fact with expected and actual.

Do not:
- Change an expected value, a tolerance, or the CSV.
- "Fix" a failing scenario by special-casing its name.
- Modify vendored rules.

Acceptance criteria:
- At least 30 scenarios pass every assertion exactly. Report the exact count.
- For failures, the report distinguishes "mapping not yet ported" from "ported and diverging".
- Nothing in tests/fixtures/irs-uat was typed by hand.

Out of scope: adapting the rules for returns; W-2 modelling.

If blocked: report how many scenarios load without error, the first failing step of the
mapping, and whether simple scenarios (single filer, wages only) pass.

Size: L
```
