# T-ENG-01: workspace and engine package

For the implementer (Codex). Paste `docs/PROMPTS/01_CODEX_IMPLEMENTER.md` first, then this whole card. Issued 2026-11-16 by the architect. It replaces the pre-filled card in `docs/PROMPTS/03_TASK_CARD_TEMPLATE.md`.

```text
TASK CARD
ID and title: T-ENG-01  Workspace scaffold and the engine package with the vendored IRS rules

Goal: `pnpm test` runs, offline, a package `packages/engine` that loads the IRS tax-year-2026
rules through the IRS Fact Graph bundle and reproduces the spike's eight cases, with a checksum
check that fails when any vendored IRS file changes.

Why it matters: Everything else is built on this package. It must be reproducible and
tamper-evident.

Read first:
- AGENTS.md (repository root)
- docs/DECISIONS.md: entries D-50, D-57, D-58, D-65, D-67
- docs/RESEARCH/IRS_ENGINE_NOTES.md sections 1 to 6
- docs/SPIKE/merge-facts.mjs and docs/SPIKE/run-cases.mjs
- docs/SPIKE/vendor/VENDORED.md
- docs/RESEARCH/VERIFICATION_LOG.md entry V-01

Inputs you are given:
- docs/SPIKE/vendor/irs-twe/facts/  (43 .xml modules and FactDictionaryModule.rng)
- docs/SPIKE/vendor/irs-twe/factgraph-3.1.0.mjs  (the engine, 7.7 MB; never open it in full)
- docs/SPIKE/vendor/irs-twe/LICENSE.md
- docs/SPIKE/vendor/SHA256SUMS.txt  (recorded hashes of all of the above)
- docs/SPIKE/expected-output.txt  (a captured run of the spike)

Environment notes:
- Node 24 is installed. pnpm is not on PATH; corepack 0.36 is. Set `packageManager` in the
  root package.json to an exact pnpm version and run pnpm through corepack
  (`corepack pnpm install`). Installing dev dependencies is the only step that may use the
  network.
- Work on a git branch named `t-eng-01`, created from `main`. Commit there. Do not push and do
  not merge.

Build:
1. Workspace. Root package.json (private, "type": "module", engines node >= 20, exact
   packageManager), pnpm-workspace.yaml covering `packages/*`, a strict tsconfig.base.json
   (strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes, no implicit any), Vitest as
   a dev dependency. Root scripts: `test` (all unit tests), `typecheck`, `check:vendor`,
   `build:dictionary`. Commit the lockfile. Dev dependencies only: TypeScript, Vitest, and at
   most one TypeScript runner if you need one. List every dev dependency and its exact version
   in your report.
2. Vendor. Copy the 43 XML modules, FactDictionaryModule.rng, factgraph-3.1.0.mjs and
   LICENSE.md into packages/engine/vendor/irs/ without changing a byte. Keep the upstream file
   names. Leave docs/SPIKE/vendor/ as it is. Write packages/engine/vendor/irs/SHA256SUMS in
   `sha256sum` format with a script, never by hand, and VENDORED.md (repository
   IRS-Public/tax-withholding-estimator, commit 31e040b58d57c68d17309f8c1942969d2dae93b4, the
   upstream path of each group of files, licence CC0, the rename of factgraph-3.1.0.js to
   .mjs).
3. packages/engine/scripts/check-vendor: uses only Node built-ins. It fails, naming the file,
   when a vendored file's hash differs from SHA256SUMS, when a listed file is missing, or when
   packages/engine/vendor/irs/ contains a file that is not listed. It also fails when a hash
   in SHA256SUMS differs from the hash of the same file in docs/SPIKE/vendor/SHA256SUMS.txt.
4. Dictionary build (`build:dictionary`). Run check-vendor first and stop on failure. Then
   merge the 43 modules with the same algorithm as docs/SPIKE/merge-facts.mjs: file names in
   the same sorted order, the contents of each <Facts> element, the same wrapper and the same
   `<!-- module: name -->` comments. Write packages/engine/dist/dictionary.xml and
   dist/dictionary.meta.json containing the upstream commit, the SHA-256 of dictionary.xml and
   the list of module file names. No timestamp in either file. `dist/` is not committed.
5. src/load.ts: `loadEngine(dictionaryXml: string)` returns `{ newGraph() }`. It takes the XML
   text as an argument and does no file or network access itself, so it can run in a browser
   Worker later. Add a separate Node-only helper that reads dist/dictionary.xml for tests.
   Import the bundle as an ES module from vendor/irs/.
6. A hand-written type declaration file in src/ for the members of the bundle you use
   (FactDictionaryFactory.importFromXml, GraphFactory.apply, graph.set, graph.get,
   graph.addToCollection, and the result's hasValue, complete and get). No `any`; use
   `unknown` where the shape is not known.
7. src/facts.ts, a thin typed wrapper:
   - setFact(graph, path, value) where value is a decimal string for money, a boolean, an
     integer for Int facts, or a string for enums and dates.
   - getFact(graph, path) returns { hasValue: boolean; complete: boolean; value: string | null }.
     Read the value with result.get.toString(). Never String(result).
   - addItem(graph, collectionPath, id).
   - A failed set or get throws an error that carries a code and the fact path. The spike
     catches and prints set errors; do not copy that.
8. Tests, group 1: the eight spike cases, with the same inputs as docs/SPIKE/run-cases.mjs.
   Compare values as exact decimal strings (for example "5023.00"). These expected values are
   the hand-worked figures in VERIFICATION_LOG V-01. They are provisional until the verifier's
   fixtures replace them (D-65). If any of them differs from V-01, V-01 wins: stop and report.
     A        /taxableIncome 43900.00  /roundedTaxableIncome 43925.00  /totalTax 5023.00
     B        /taxableIncome 68900.00  /roundedTaxableIncome 68925.00  /totalTax 9876.00
     C        /taxableIncome 67800.00  /roundedTaxableIncome 67825.00
              /tentativeTaxFromTaxableIncome 7643.00  /totalNonRefundableCredits 4400.00
              /totalTax 3243.00
     D        /qualifiedTipDeduction 10000.00  /taxableIncome 23900.00
              /roundedTaxableIncome 23925.00  /totalTax 2623.00
     E-naive  /incomeTotal 50000.00  /totalTax 3223.00
     E-correct /incomeTotal 45000.00  /taxableIncome 28900.00  /totalTax 2623.00
     F        /overtimeCompensationDeduction 2000.00  /taxableIncome 41900.00
              /roundedTaxableIncome 41925.00  /totalTax 4783.00
     G        /standardDeduction 18150.00  /seniorDeduction 6000.00  /taxableIncome 15850.00
              /roundedTaxableIncome 15875.00  /totalTax 1657.00
   Name E-naive as a demonstration of upstream behaviour (it double counts dividends on
   purpose). It is not a correct return.
9. Tests, group 2: a regression snapshot. For each of the eight cases, record the value and
   the `complete` flag of the fourteen facts that run-cases.mjs reads, in a JSON file written
   by a script from the engine's output. The file and the test name must say "regression
   snapshot of engine output, not an answer key (D-65)". Check that it agrees with
   docs/SPIKE/expected-output.txt.
10. Tests, group 3: check-vendor passes on the clean tree; a test copies the vendor folder to
   a temporary directory, changes one byte in one file, and shows that the check fails there.
   Two consecutive dictionary builds are byte-identical.
11. A test that prints the dictionary load time. Do not assert on the time.
12. Update only the "Commands" section of the root AGENTS.md so it lists the commands that
   now exist.

Do not:
- Change, reformat or "tidy" any vendored file, or anything under docs/.
- Call graph.explainAndSolve.
- Add anything to `dependencies` in packages/engine/package.json. It stays empty.
- Use parseFloat, Number() or any floating-point arithmetic on a money value, in code or in
  tests.
- Catch an error and continue.
- Write an expected tax value of your own. Group 1 values are listed above; group 2 values
  are generated and labelled as a snapshot.

Acceptance criteria:
- `corepack pnpm install` succeeds. After that, `pnpm test`, `pnpm typecheck`,
  `pnpm check:vendor` and `pnpm build:dictionary` succeed with the network disabled.
- All eight cases pass with the values above.
- The one-byte-change test shows check-vendor failing and naming the changed file.
- dist/dictionary.xml is byte-identical on two consecutive builds. Report its SHA-256 and the
  SHA-256 of docs/SPIKE/build/twe-facts-merged.xml after running
  `node docs/SPIKE/merge-facts.mjs`. They must be equal.
- `git diff main -- docs/` is empty. `git diff main -- AGENTS.md` touches only the Commands
  section.
- packages/engine/package.json has no runtime dependencies.

Out of scope for this card: the adapter from TaxInput, withholding, the overlay, patches, the
scope guard, the trace, the Worker entry, any UI, the IRS scenarios (T-ENG-02).

Also report, without investigating for more than fifteen minutes: how many fact paths the
engine reports for the loaded dictionary, against the 1,012 facts in the XML (open item U-13).

If blocked: deliver steps 1 to 4 and report the exact error from step 5.

Size: M
```
