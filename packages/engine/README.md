# Engine package (T-ENG-01)

This is the IRS engine and dictionary scaffold, with the IRS files vendored
unmodified and each replaced rule listed in `rules-patches.json`. It has no runtime
package dependencies. The scope guard is below (T-ENG-07); the Worker is `packages/engine-worker`.
It is not reviewed or endorsed by the IRS.

`loadEngine(xml)` imports dictionary text without file or network access and
returns `newGraph()`. Every new graph sets `/overrideDate` to `2026-12-31`
(AGENTS.md Always 3). `scripts/read-dictionary.mjs` is the separate Node-only
file reader. Pass money as decimal strings and integers only for Int facts.
`getFact` reads `result.get.toString()` and preserves `complete`; an incomplete
value is not a completed return. Failed operations throw `FactError` with
`code`, `path` and the original `cause`.

The pinned bundle returns validation errors as well as throwing exceptions.
Its string setters return `errorType`/`errorName`/`expectedValue`; Boolean and
Int setters return Scala Tuple2 results whose first component reports success.
The wrapper checks both, including failed Int limits. These behaviours are tested.

From the workspace root, use the commands in root AGENTS.md. Installation needs
the npm registry; tests, type checking and dictionary builds need no network.
TypeScript 5.9.3 and Vitest 3.2.4 are the only direct development dependencies.
`snapshot:engine` uses Node 24's built-in TypeScript stripping and writes a
labelled regression snapshot. Tests never regenerate it. The eight provisional
expected cases come solely from task T-ENG-01 and
`docs/RESEARCH/VERIFICATION_LOG.md` V-01 under D-65. E-naive deliberately
demonstrates upstream dividend double counting; it is not a correct return.
The snapshot's 112 values and completeness flags are also checked against the
captured spike output.

`check:vendor` checks every payload byte against SHA256SUMS and cross-checks
the inventory and hashes against the original spike manifest. SHA256SUMS and
VENDORED.md are local metadata excluded from the upstream payload inventory.
The initial provisioning script refuses to overwrite an existing vendor folder.
Dictionary builds check integrity first and write deterministic, ignored files
without timestamps: `dist/dictionary.upstream.xml`, the unmodified merge in the
spike's byte format; `dist/dictionary.xml`, the shipped dictionary, which is that
merge with each patch applied; and `dist/dictionary.meta.json`, with both hashes
and each patch's id, card, hashes and citations. `readDictionary()` reads the
shipped file and `readUpstreamDictionary()` the unmodified one.
The dictionary reports 1,013 engine paths versus 1,012 XML fact definitions
(U-13); the additional path is the graph root `/` (answered in the T-ENG-01 review).

## Patches (D-50, D-99)

`rules-patches.json` lists each replaced upstream fact with the SHA-256 of its
exact upstream text, the replacement module in `rules-patches/`, the reason, the
2026 citations, its tests and the verifier's fixtures that exercise it. The build
stops if the upstream text no longer matches. `tests/patches.test.mjs` (in
`pnpm test`) checks the mechanism and each patch against the fixtures;
`tests/patches.audit.mjs` (in `pnpm test:audit`) compares both dictionaries over
the 300 synthetic households. The T-ENG-04 closure audit reads the upstream file.

| Patch | Card | Fact | Change |
|---|---|---|---|
| P-01 | T-ENG-16 | `/minimumStandardDeduction` | Dependent filer's limit uses earned income + $450, not total income (Rev. Proc. 2025-32 section 3.14(2)) |
| P-02 | T-ENG-05 | `/phaseOutAmountSeniorDeduction` | Schedule 1-A line 40 (6% of the excess) is rounded before line 41 subtracts it from $6,000 (SCH1A-2026-DFT p.4; D-97) |
| P-03 | T-ENG-15 | `/withheldFICA` | Schedule 8812 line 21 adds W-2 boxes 4 and 6 (both spouses), with cents, rounded once, instead of 6.2% and 1.45% of earned income (SCH8812-2026 p.2; D-116) |

A patch that the IRS scenarios cannot exercise says `irsScenariosUseUpstream` with its reason;
`scenarioDictionary()` leaves it out, and `test:irs` reads that dictionary (D-116). Only P-03 does:
the scenarios have no W-2 boxes 4 and 6.

Rounding (T-ENG-05, D-105): the adapter writes lines 2a, 2b, 3a and 3b as whole dollars, as a
filer who rounds does. `corepack pnpm audit:rounding` compares the engine with the verifier's
whole-dollar return on 5,000 seeded households and writes `docs/reports/T-ENG-05-rounding.md`;
`tests/rounding.test.mjs` runs 240 of them in `pnpm test`.

## Closure inputs (T-ENG-14, D-53, D-101)

`closure-inputs.json` has one reviewed row for each of the 130 writable inputs behind
`/totalTax`, `/totalOwed`, `/totalRefund` and the overlay's `/returnOverpayment` and
`/returnAmountOwed` in the shipped dictionary (125 upstream, 5 from the overlay): where its value
comes from (TaxInput fields from `packages/contracts`, a fixed value, or an empty
collection) and, for a fixed value, its basis and direction of error. The adapter
(T-ENG-03) writes exactly this table. `scripts/closure-inputs.mjs` (`pnpm
check:closure-inputs`) compares it with the dictionary and drafts rows for any new input
into a separate file; it never edits the table. `tests/closure-inputs.test.mjs` checks the
table against the dictionary, the contract, the engine, the T-ENG-04 plan and the T-ENG-04
sensitivity run.

## Adapter (T-ENG-03, D-102)

`graphForTaxInput(engine, input)` returns a new graph holding a TaxInput, and
`writeTaxInput(graph, input)` writes one into an existing graph. Both walk
`closure-inputs.json` row by row and return the W-2 id to job id map. Validate the input
with `validateTaxInput` from `packages/contracts` first; the engine imports only the
contract's types. Money goes in as decimal strings made from integer cents by string
operations (`src/money.ts`). `tests/adapter.test.mjs` checks the spike cases, completeness
for every hand fixture, and 15 engine amounts against the verifier's fixtures.

## Overlay (T-ENG-06, D-51, D-103)

Facts of our own live in `rules-overlay/`. The build appends each module to the shipped
dictionary after the patches, under a `<!-- module: overlay/<name> -->` comment, records
its hash and facts in `dist/dictionary.meta.json`, and stops if an overlay fact reuses a
path (replacing a fact is a patch). `incomeLines.xml` holds line 3b,
`/totalOrdinaryDividends` (the 1099-DIV box 1a total, T-ENG-10). `returnPayments.xml`
computes Form 1040 lines 25a, 25b, 25d, 33, 34 and 37 (draft 2026 form; T-SCOPE-04
confirms the ids):

| Line | Fact | Rule |
|---|---|---|
| 25a | `/federalIncomeTaxWithheldW2` | W-2 box 2 (`/jobs/*/w2FederalIncomeTaxWithheld`), added with cents, total rounded |
| 25b | `/federalIncomeTaxWithheld1099` | 1099-INT and 1099-DIV box 4, added with cents, total rounded |
| 25d | `/federalIncomeTaxWithheldTotal` | 25a + 25b (25c is zero in v1) |
| 33 | `/returnTotalPayments` | 25d + upstream `/totalPayments` (lines 26 and 32) |
| 34 | `/returnOverpayment` | 33 − `/totalTax` when positive |
| 37 | `/returnAmountOwed` | `/totalTax` − 33 when positive |

Upstream `/totalOwed` and `/totalRefund` leave out withholding; nothing shows them, and
the output mapping (T-ENG-10) reads lines 34 and 37. `socialSecurityMedicareWithheld.xml` holds
W-2 boxes 4 and 6 of each job, which patch P-03 adds for Schedule 8812 line 21 (T-ENG-15).
`tests/overlay.test.mjs` checks the build, the derivation, rounding and the verifier's fixtures.

## Scope guard (T-ENG-07, D-112)

`scopeGuard(input)` decides what may be computed, before the engine. Its rules are data,
`scope-rules.json`: one or more per row of the verifier's `docs/RESEARCH/SCOPE_2026_CHECKED.md`
(Parts A and B and the D.4 table), plus D-44's filing statuses and D-101 (c). A rule detects a
screening answer (`TaxInput.screening`), a box above an amount, a box 12 code, a box 13
checkbox, a filing status, or a named computed check in `src/scope-guard.ts`. Class R rules give
refusals, and a refused input gets no amount; class C, K and I rules give notices. A rule the
guard does not act on says why (`notActedOn`). The guard computes no tax: AGI
(`guardAgiCents`) is the one sum it forms, as the engine does, to compare with the D-60
ceiling. `checkRules` stops the module at load on a malformed rule. Tests:
`tests/scope-guard.test.mjs` (the rules against the verifier's tables, `closure-inputs.json`
and the contract; every acting rule fired alone and quiet at its boundary) and, at the
repository root, `tests/properties/guard-agi.test.mjs` (the guard's AGI equals the engine's on 1,000 households).

## Output mapping (T-ENG-10, D-104)

`computeReturn(engine, input, info)` runs the scope guard, then the adapter, and returns the
contract's `EngineOutput`. Each of the 24 amounts is one fact (`AMOUNT_FACTS` in
`src/compute.ts`), rounded half up to whole dollars as a filer who rounds does (D-97). A
refused input never reaches the engine. An incomplete fact or a value that is not a
non-negative amount stops the call with an `EngineError` naming the fact. `assumedZero` lists
the refused, conservative and unclassified rows of `closure-inputs.json`.
`engineInfoFromMeta(meta, appVersion)` fills the engine block from
`dist/dictionary.meta.json`. `tests/compute.test.mjs` checks all 24 amounts against the
verifier's fixtures. The command-line program is in `packages/engine-cli`.

An unfinished TaxInput (`checkTaxInput` in `packages/contracts` finds only absent fields) gets
`incompleteReturn(missing, info)`: status "incomplete", the missing fields, no amounts, and
neither the guard nor the engine is run (T-ENG-09, D-107). A valid TaxInput leaves the engine
no gap, so an incomplete fact after one is a defect, not a missing field.

## Trace (T-ENG-08, D-106)

`traceReturn(engine, dictionary, input, field, { depth })` runs the scope guard, builds the
graph and returns the tree of facts the engine used for one of the 24 amounts, on the branch
it took, with their values (`TraceNode` in `packages/contracts`). Load the dictionary once with
`loadTraceDictionary(xml)`. Inputs are leaves with the TaxInput fields they come from; fixed
values carry their basis; device rows are left out; a W-2's job income is shown as its box 1.
The walk stops with a `TraceError` rather than guess (an incomplete fact, a condition it cannot
evaluate, a branch that disagrees with the engine). `src/dictionary-graph.ts` is the reader it
uses, shared with `tools/audit`. Tests: `tests/trace.test.mjs`; the reviewed snapshot is
`tests/fixtures/regression snapshot of the case C trace, not an answer key (D-65).json`.

## Provenance

Source provenance is recorded in
vendor/irs/VENDORED.md; the payload is pinned to IRS-Public/tax-withholding-estimator
commit 31e040b58d57c68d17309f8c1942969d2dae93b4 (CC0).

## IRS scenario port (T-ENG-02, gate G1)

`tests/irs-uat/` reproduces the IRS's own UAT scenarios. Gate G1 was recorded on
the unmodified rules; the suite now reads the shipped dictionary without P-03
(`scenarioDictionary()`, D-116), and P-01 changes none of the 86 scenarios because
none has a filer who can be claimed as a dependent. `mapping.ts` is a line-by-line port of `parseScenario` from
`docs/SPIKE/vendor/irs-twe/tests/Scenario.scala`; `checks.ts` ports
`assertEquals` and `assertOffset` from `UatScenariosSpec.scala`, comparing money
as integer cents. The fixtures in `tests/fixtures/irs-uat/` are generated by
`pnpm uat:convert` from the hash-checked IRS files; never edit them by hand.

- `pnpm test:irs` runs the return-level assertions (the gate);
  `pnpm test:irs:withholding` runs the withholding ones. Neither is part of
  `pnpm test`.
- `pnpm report:irs` writes `docs/reports/T-ENG-02-results.md` from a fresh run
  (Node 24, which loads the `.ts` files directly).
- Port graphs come straight from `GraphFactory`, without the automatic
  `/overrideDate` that `loadEngine` sets (D-68).
- `setFactOutcome`, `deleteFact` and `collectionIds` in `src/facts.ts` exist for
  the port. `setFactOutcome` returns the engine's verdict instead of throwing,
  because the Scala code ignores the result of every set; the port records
  each one that is not accepted. Product code uses `setFact`.
