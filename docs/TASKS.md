# Task list

Updated 2026-11-16 by the architect after the review and the owner's answers. `DECISIONS.md` wins over this file where they differ. Task cards are files in `docs/cards/`, except the implementer's cards since D-124, which come in its prompt.

Roles: **A** architect, **I** implementer (the owner's coding model, qwen3.8-27b, since 2026-12-02: it writes code only, its cards come in its prompt, and the architect runs the tests, D-124; Claude in the architect's session from 2026-11-17, D-91; Codex before that), **V** verifier (Sonnet 5.5 in a separate session; must follow D-66), **AU** auditor (a separate session that may read the IRS rules, and is never the session that writes fixtures), **S** small-task model, **O** owner. Size: S under two hours of agent work, M half a day, L a day or more. Status: **done**, **card** (card written, not yet delivered), **todo**, **deferred** (not in v1).

## Order of attack

Changed 2026-11-19 (D-117 to D-120): v1 is an iPhone app with the model inside it. The plan is `IPHONE_PLAN.md`, approved with schedule (a); the weeks follow the plan in `DECISIONS.md`.

```
Week 1   T-ENG-01 → T-ENG-02 (gate G1) → T-ENG-04 (gate G1b)
         T-VER-01, T-VER-02, T-SCOPE-01..05, T-SCOPE-07      (verifier, in parallel from day 1)
         T-MOB-01 iPhone plan (approved, D-119)
Week 2   T-INT-01 → T-ENG-14 → T-ENG-03 → T-ENG-06 → T-ENG-07 → T-ENG-10 → T-ENG-15
         T-VER-03 (gate G2), T-ENG-13 (as D-45 allows)
         T-MOB-02 (needs Xcode), T-MOB-04, T-INT-07, T-INT-02, T-APP-02, T-APP-03
Week 3   T-MOB-09 (the new implementer's first card), T-MOB-03, T-MOB-05 (gate G-RT, on the owner's iPhones, needs the developer membership)
         T-APP-04, T-APP-06, T-APP-11, 1099-DIV, T-APP-05 (if D-45 is lifted)
Week 4   T-MOB-06, T-INT-05, T-INT-06 (gate G3), T-EXP-01..05
Week 5   T-APP-07..10, T-PRV-03, T-PRV-05, T-MOB-07 (first internal TestFlight build)
Holidays buffer; code complete in early January (D-119)
January  T-LCH-03, T-LCH-04 (gate G4), T-VER-07, T-LCH-06, T-LCH-07
Late Feb private trial through TestFlight (D-119)
Later    T-MOB-08 Android (D-117)
```

## Setup

| ID | Task | Role | Size | Status | Done when |
|---|---|---|---|---|---|
| T-SET-01 | Create the repository; move the handoff folder to `docs/`; copy `AGENTS.md` to the root | A | S | **done** 2026-11-16 | Spike passes from `docs/SPIKE`; 102 vendored files match their checksums. The pnpm workspace is created in T-ENG-01. No commit has been made yet. |
| T-SET-02 | Continuous integration: lint, type-check, unit tests, checksum check of vendored files | I | S | todo; measure the vendor and Worker build tests on the runner and decide their time budget (D-121 c) | A deliberate one-byte change to a vendored file fails CI |
| T-SET-03 | Architect review | A | M | **done** 2026-11-16 | `docs/ARCHITECT_REVIEW.md`; decisions D-40 to D-68, then the owner's round-2 answers D-70 to D-83 |
| T-SET-04 | `pnpm test` steady on a busy machine: no Vitest message timeouts, no starved build test (D-121) | I | S | **done** 2026-11-19: the long property tests yield every 25 households; three groups in turn (vendor, unit, properties); the same 28 files and 1,699 tests; card `cards/T-SET-04.md` | `pnpm test` exits 0 while macOS works in the background |

## Engine

| ID | Task | Role | Size | Depends | Status | Done when |
|---|---|---|---|---|---|---|
| T-ENG-01 | Workspace scaffold; `packages/engine` with the vendored IRS bundle and 43 modules, checksum check, dictionary build (merge only), `loadEngine()`, typed wrapper; the spike cases as tests | I | M | | **done** 2026-11-17: accepted by the architect (commit 6073525 on branch t-eng-01; 28 tests pass offline on a clean checkout; dictionary SHA-256 6a4114c0… equals the spike merge) | See `docs/cards/T-ENG-01.md` |
| T-ENG-02 **Gate G1** | Port the IRS scenario mapping and run the 86 IRS scenarios | I | L | T-ENG-01 | **done** 2026-11-17: 522/522 return-level, 435/435 withholding; G1 go (DECISIONS, Gate results) | See `docs/cards/T-ENG-02.md`. Every return-level assertion reproduces exactly. |
| T-ENG-03 | Adapter (Option A): `TaxInput` → fact writes, using `closure-inputs.json` for every closure input (D-53) | I | M | T-ENG-14, T-INT-01 | **done** 2026-11-17: spike cases A, B, C, E-correct and G give the V-01 values (D and F wait on D-45); every total complete for all 68 hand fixtures; the 59 fixtures with nothing refused match the verifier on 15 engine amounts (income to total tax; additional child tax credit not checked: H51 is T-ENG-15); D-102; card `cards/T-ENG-03.md` | Spike cases expressed as `TaxInput` give the same results; `complete` is true for a fully answered input |
| T-ENG-04 **Gate G1b** | Estimator assumptions audit: for every fact in the closure of the v1 output amounts, state whether its formula is valid for a completed year; extend the table in `RESEARCH/IRS_ENGINE_NOTES.md` section 7. Start with the known items: Schedule 8812 lines 21 to 23 built from estimated FICA, the earned income credit switch, `/odcDependentGrossIncomeThreshold` tagged 2025, `/isMFSLivedTogether`. | I (Claude, D-91) | L | T-ENG-01 | **done** 2026-11-17: all 741 facts behind the totals classified (fine 224, handled by adapter 235, needs overlay 3, needs patch 2, refused 277); G1b in DECISIONS, Gate results; report `reports/T-ENG-04-audit.md` | Each fact is "fine", "handled by adapter", "needs overlay", "needs patch" or "refused"; the patch count is known |
| T-ENG-05 | Rounding audit: where upstream rounds (`<Round>`), and whether that matches the form's whole-dollar conventions as cited by the verifier. Start from IRS_ENGINE_NOTES section 7 row 25 (T-ENG-03): line amounts keep cents, totals are whole dollars; H45 line 16. T-ENG-10 found that `/incomeTotal` adds the lines with their cents, so it can be a dollar off the sum of the rounded lines (row 26); settle before T-VER-03 (D-104) | AU, with V for the form side | M | | **done** 2026-11-18: the adapter writes lines 2a, 2b, 3a and 3b as whole dollars; patch P-02 rounds Schedule 1-A line 40; 4,970 seeded households agree with the verifier's `work()` on every amount compared (`docs/reports/T-ENG-05-rounding.md`, `pnpm audit:rounding`); 240 of them in `pnpm test`. Choices in D-105; card `cards/T-ENG-05.md`. Open: T-VER-10 | Written note; half-dollar fixtures exist in T-VER-01 |
| T-ENG-06 | Overlay: withholding totals, total payments, overpayment, amount owed (blueprint 6.4, D-51) | I | M | T-ENG-03 | **done** 2026-11-17: `rules-overlay/returnPayments.xml` computes lines 25a, 25b, 25d, 33, 34 and 37; the 58 in-scope fixtures other than H51 match the verifier on withholding, payments, refund and amount owed; H51 differs by exactly its additional child tax credit gap (T-ENG-15); every dependency resolves for the trace; choices in D-103; card `cards/T-ENG-06.md` | Hand fixtures with withholding pass; the trace shows the derivation |
| T-ENG-07 | Scope guard from `SCOPE.md` as data-driven rules, including D-44 (filing statuses), D-45 (TP and TT), D-60 (ceiling on AGI, box 5, box 6), and every refused row and trigger in `packages/engine/closure-inputs.json`, including D-101 (c). Replaces the interim `packages/engine/src/scope-guard.ts`, which refuses every input (D-104) | I | M | T-SCOPE-01 | **done** 2026-11-18: `scope-rules.json` (162 rules, every row of the verifier's Parts A and B and the D.4 table, plus D-44 and D-101 (c); 164 after T-ENG-07b, `cards/T-ENG-07b.md`, D-115: code S's SIMPLE limit, W2-4 with box 7 and code A) evaluated by `scope-guard.ts`; `TaxInput.screening` (51 answers); 206 guard tests and the AGI property on 1,000 households; 36 of 37 planted faults caught, the other equivalent (D-112). The SSN question waits on T-SCOPE-03; D-101 (c) covers it until then. Open for the verifier: the H-17 column, catch-up ages, W2-4 with box 7 | One test per table row; a refused input never produces amounts |
| T-ENG-08 | Trace: our own dependency parse plus values; estimator-only facts (pay periods) never shown to the user | I | M | T-ENG-03 | **done** 2026-11-18: `traceReturn` and `Tracer` in `packages/engine/src/trace.ts`; `TraceNode` in the contract; case C's `/totalTax` to depth 3 equals a reviewed snapshot; every amount of all 68 hand fixtures and the spike inputs walks on the taken branch with no device row and no document text. Choices in D-106; card `cards/T-ENG-08.md` | Trace of `/totalTax` to depth 3 for case C matches a reviewed snapshot |
| T-ENG-09 | Missing-input reporting mapped to `TaxInput` field names | I | S | T-ENG-03 | **done** 2026-11-18: `checkTaxInput` (contracts) and `incompleteReturn` (engine); engine-cli prints status "incomplete" without loading the engine. Removing any one field from each of the 68 hand fixtures and the synthetic samples gives exactly that field, or a valid input when it was optional; all 52 required fields of the schema are hit. The schema's two conditions now require the field they test. Choices in D-107; card `cards/T-ENG-09.md` | Removing any required field yields exactly that field in `missing` |
| T-ENG-10 | `engine-cli`: `TaxInput` JSON on stdin, `EngineOutput` JSON on stdout. The amounts are rounded per line as a whole-dollar filer does (D-97, D-102); H64 to H66 and H45 check it | I | S | T-ENG-06 | **done** 2026-11-18: `computeReturn` in `packages/engine/src/compute.ts` and `packages/engine-cli` (`pnpm --silent engine-cli`, `--lines`); the 58 fixtures not tagged scopePending other than H51 give all 24 expected amounts, H51 differs only by the T-ENG-15 gap; line 3b from a new overlay fact. Until T-ENG-07 the interim guard refuses every input, so the program prints no amounts. Choices in D-104; card `cards/T-ENG-10.md` | Used by the differential harness |
| T-ENG-11 | Worker entry; run the engine in Chrome, Safari and Firefox; record load and compute times on a laptop and two phones | I | M | T-ENG-03 | **done** 2026-12-09: the phone run is T-MOB-02's, inside the app on the owner's one iPhone (D-128 a), recorded in `PERFORMANCE.md`; Firefox is not needed for v1. Before that, **partly done** 2026-11-18: `packages/engine-worker` (Worker, client, browser build without a bundler) and `tools/perf` (benchmark under the app's CSP). Chrome 157 and Safari 26.6.2 on the M2 laptop: ready in about 0.3 and 0.4 s, about 10 ms per return, all amounts equal to Node's and the verifier's (T-ENG-15 gap aside), a changed dictionary refused. Safari needed JSON modules replaced in the Worker build. Choices in D-108; card `cards/T-ENG-11.md`. Then open, for the owner: Firefox (not installed) and two phones; steps in `docs/PERFORMANCE.md`. Since D-120 the phone runs are T-MOB-02 and T-MOB-05, inside the app, and Firefox is not needed for v1 | Timings in `docs/PERFORMANCE.md` |
| T-ENG-12 | Property tests (blueprint L4) | I | S | T-ENG-06 | **done** 2026-11-18: `tests/properties/`, five files in `pnpm test`; each property passes on 1,000 seeded households (P1 withholding, P2 wages, P3 zero taxable income, P4 refund and amount owed, P5 refused input on every path); a planted fault for each is caught. Choices in D-109; card `cards/T-ENG-12.md` | Pass with 1,000 runs each |
| T-ENG-13 | Overtime patch (D-52) in `rules-patches.json`; lifts D-45 together with T-SCOPE-02 | A then I | S | T-SCOPE-02 | todo; unblocked 2026-11-18 (D-114): D-52 confirmed. D-45 still refuses TP and TT until the 2026 Schedule 1-A instructions are checked | Patch recorded with the Schedule 1-A citation; fixtures pass |
| T-ENG-14 | `packages/engine/closure-inputs.json` (D-53): I generates the list of closure inputs with a tool; A fills the value, source and direction of error for each, using the verifier's citations; I adds the test that fails on an unlisted input | I, A | M | T-ENG-01, T-ENG-04 | **done** 2026-11-17: 125 reviewed rows, 128 with the overlay's three inputs (T-ENG-06); `pnpm check:closure-inputs`; tests in `pnpm test`; choices in D-101; 36 rows name a citation still owed (T-SCOPE-01, T-SCOPE-03); card `cards/T-ENG-14.md` | 125 rows (D-94), each reviewed, starting from `tools/audit/v1-input-plan.json`; test in place |
| T-ENG-15 | Refundable child credit with three or more children (T-ENG-03 run: H51 gives 1,725 where the verifier expects 1,929): decide patch (read W-2 boxes 4 and 6) or refuse, once the verifier has cited Schedule 8812 Part II-B. The affected case looks narrow (earned income under roughly $5,100 and no earned income credit) [ASSUMED] | A then I | S | T-SCOPE-03, T-VER-01 | **done** 2026-11-19 (D-116): patch P-03 reads W-2 boxes 4 and 6 through two overlay members, added with cents and rounded once; H51 gives 1,929 and the 59 fixtures in scope match on all 24 amounts; `test:irs` keeps upstream's estimate for this one fact (the scenarios have no boxes 4 and 6; D-99 amended); 6 of 6 planted faults caught; in iOS Safari 26.2 (Simulator) all 4,248 amounts equal Node's and the verifier's (`PERFORMANCE.md`); card `cards/T-ENG-15.md` | Decision in `DECISIONS.md`; fixture passes or the case is refused |
| T-ENG-16 | Standard deduction of a filer who can be claimed as a dependent: patch `/minimumStandardDeduction` to use earned income + $450 (T-ENG-04 finding). Citation: Rev. Proc. 2025-32 p.18, §3.14(2), final, found in the T-VER-01 review | A then I | S | | **done** 2026-11-17: patch P-01 and the patch mechanism (D-99); fixtures H34 to H38 and H68 pass on the shipped dictionary; card `cards/T-ENG-16.md` | Patch in `rules-patches.json` with the citation and a fixture, or a recorded reclassification |

## Verification (independent of the implementer; D-66 applies)

| ID | Task | Role | Size | Status | Done when |
|---|---|---|---|---|---|
| T-VER-01 | 40 hand-worked returns with worksheets and citations | V | L | **done** 2026-11-17: 68 fixtures, all DRAFT-BASED; accepted (`reports/T-VER-01-review.md`) and merged (`b44f8da`, H68 in a second merge); `pnpm test:hand` | See `docs/cards/T-VER-01.md` |
| T-VER-02 | Independent 2026 tax function (Tax Table, Tax Computation Worksheet, Qualified Dividends and Capital Gain Tax Worksheet) | V | M | **done** 2026-11-17: accepted by the architect (merge 57b7685); Node 43, Python 27, cross-check 124,026 calls with 0 differences; review in `reports/T-VER-02-review.md`; D-97, D-98 | See `docs/cards/T-VER-02.md` |
| T-VER-03 **Gate G2** | Differential harness against PolicyEngine US, stratified sampling | V | L | todo | Zero unexplained mismatch classes on at least 5,000 households; each feature, bracket edge and phase-out hit at least 50 times |
| T-VER-04 | Known-difference catalogue with the instruction that allows each | V | S | todo | Used by the harness |
| T-VER-05 | Open every tax-year-2026 ATS scenario; record forms used and whether computed lines are filled | V | M | todo | Table completed in `RESEARCH/FORM_1040_2026_LINES.md` |
| T-VER-06 | Third opinion: OpenTax CLI on simple 2026 cases, run as a separate program | V | S | todo | Results logged; no code or cases copied |
| T-VER-07 | Gemini reviews every fixture marked `newLaw` against the primary sources (D-48) | O relays, Gemini | M | todo | Each such fixture is confirmed or disputed with a citation |
| T-VER-08 | Holdout document set for gate G3, made by a seat that has not seen the parser | S or V | M | todo | Held back from the implementer until scoring |
| T-VER-09 | When the final 2026 Instructions for Form 1040 are published: re-extract the Tax Table and diff it against `tests/reference/tax2026/data/tax_table_2026_draft.json`; compare the Tax Computation Worksheet, the Qualified Dividends and Capital Gain Tax Worksheet and the rounding sentence (D-97, D-98) | V | S | todo (on publication) | Diff recorded; DRAFT-BASED labels removed, or each disagreement reported with its page |
| T-VER-10 | Under D-97 (a filer who rounds rounds every amount), is Schedule 8812 line 20 (15% of line 19) rounded to whole dollars? `tests/fixtures/hand/tools/rules.mjs` `work()` and `check.mjs` keep its cents. Answer with the citation; if it is rounded, round it in both and rerun the checker (no current fixture has an additional child tax credit with cents). Raised by T-ENG-05 | V | S | todo | Answer recorded; tools agree with it |

## Scope and tax-content checks

| ID | Task | Role | Size | Status | Done when |
|---|---|---|---|---|---|
| T-SCOPE-01 | Check every row of `SCOPE.md` sections 3 to 6 against the 2026 Form W-2, 1099-INT and 1099-DIV instructions; fix classes; resolve code TA; give each class C row its cited argument (D-62). Added by T-ENG-04: classify the items `SCOPE.md` does not list (educator expenses; armed forces moving expenses; the adjustment for reservists, performing artists and fee-based officials; the adoption credit; the credit for the elderly or disabled; the prior-year minimum tax credit; the general business credit; the mortgage interest credit; energy and vehicle credits); quote the income line 1 of the 2026 standard deduction worksheet for dependents starts from, and confirm that on a joint return it is the couple's combined earned income, as P-01 reads it (T-ENG-16); list the Schedule 2 taxes a W-2 filer could owe; state, from the 2026 Form 6251 instructions, whether a filer with only wages, interest and dividends, the standard deduction and AGI under the D-60 ceiling can owe the alternative minimum tax. Added by T-ENG-14: the D-62 argument for each of the 34 rows of `packages/engine/closure-inputs.json` whose direction is conservative (22 class C items, the earned income credit, and 9 unclassified items, which also need a class and a screening question), and whether any part of 1099-INT box 3 is not taxable for a v1 household | V | M | **done** 2026-11-18: `RESEARCH/SCOPE_2026_CHECKED.md`, 118 rows of SCOPE.md checked, 27 items added, 46 D-62 arguments; accepted and merged (0ffd3c4), with the decisions in D-111 (codes Q and II stay R; box 11 stays R). Rests on 2026 drafts and 2025 finals until the 2026 Form 1040 instructions appear (T-VER-09) | Each row cites a page of the instructions |
| T-SCOPE-02 | From the 2026 Schedule 1-A instructions: how box 12 TP and TT and box 14b become qualified tips and overtime; the eligibility questions to ask; whether the phase-out counts a partial $1,000 of income over the threshold (T-ENG-04) | V | M | **done** 2026-11-18 (D-114): `RESEARCH/TIPS_OVERTIME_2026.md`, hand fixtures H69 to H72; D-52 confirmed (the TT amount is the deduction); a part of $1,000 does not count. D-45 stays until the 2026 Schedule 1-A instructions are checked | Written rule with citations; allows the architect to lift D-45 |
| T-SCOPE-03 | From the 2026 Schedule 8812 instructions: the dependents checklist, and how Part II-B (three or more children) takes its Social Security and Medicare amounts; what Credit Limit Worksheet A line 4 holds (T-ENG-04); how to ask about the filers' SSN or ITIN for the child tax credit, which `/ctcEligibleDependents` in `closure-inputs.json` waits on (D-101 c) | V | M | **done** 2026-11-18 (D-113): `RESEARCH/DEPENDENTS_2026.md`, 28 checklist questions, 9 refusals, 6 filer questions; H51 confirmed against Part II-B; statute sources now tracker-free text from the OLRC. The owner reviews the checklist text with T-SCOPE-06 | Checklist text reviewed by the owner; feeds T-ENG-15 |
| T-SCOPE-04 | Verify the 2026 Form 1040 line ids against the final form; correct `RESEARCH/FORM_1040_2026_LINES.md` | V | S | **card** 2026-11-18: `cards/T-SCOPE-04.md`, sent to the verifier 2026-11-18; its session stopped at its usage limit before starting | Every "ASSUMED" in that file resolved |
| T-SCOPE-05 | Remaining thresholds with sources: Form 8959 and Form 8960 thresholds (D-60), the Social Security wage base from the Social Security Administration, the dependent filer's unearned-income limit, the 2026 gross income limit for a qualifying relative (for the dependents checklist; no engine rule reads the 2025 figure upstream, T-ENG-04), whether the Form 8959 threshold for a joint return applies to the couple's combined Medicare wages (D-95), filing deadline and season opening | V | S | **done** 2026-11-18: `RESEARCH/THRESHOLDS_2026.md`, TH-01 to TH-07; accepted and merged (0ffd3c4). D-60 and D-95 take effect (D-111). Open: the 2027 filing season opening date (not announced) | Recorded with sources |
| T-SCOPE-06 | Screening questions: final wording | S with O | S | todo | Owner approves |
| T-SCOPE-07 | Head of household checklist from the 2026 Form 1040 instructions (D-59) | V | S | todo | Checklist text with citations |
| T-SCOPE-08 | Fold the 2026-11-16 changes and the T-SCOPE results into the body of `SCOPE.md` | A | S | todo | The banner at the top of `SCOPE.md` is no longer needed |

## iPhone app (D-117 to D-120)

| ID | Task | Role | Size | Depends | Status | Done when |
|---|---|---|---|---|---|---|
| T-MOB-01 | The iPhone architecture (D-117, D-118 c) | A, then O decides | M | | **done** 2026-11-19: `IPHONE_PLAN.md`, approved by the owner with schedule (a) (D-119, D-120); card `cards/T-MOB-01.md` | A written plan the owner approves |
| T-MOB-02 | The Xcode project: a native shell; a web view that loads only the app's own files, holding the engine Worker and the screens; the bridge to the native parts; the engine measured inside the app on the Simulator and an iPhone (the phone runs of T-ENG-11) | I | M | Xcode (the owner) | **done** 2026-12-09: on the owner's iPhone 16 Pro Max, inside the app, all 4,248 amounts equal the verifier's and Node's; the shipped Worker ready in 382 ms, a return computed in a median 11 ms (`PERFORMANCE.md`). Before that, **partly done** 2026-11-20 (D-122): `ios/`, served at app://local/ from a manifest, bridge, Debug-only benchmark; inside the app on the iPhone 17 Simulator all 4,248 amounts equal the verifier's and Node's; 22 Swift tests, a UI test (it found a crash on first touch, fixed) and 7 planted faults caught; card `cards/T-MOB-02.md`. The run on a real iPhone was then open | Every fixture in scope gives the verifier's 24 amounts inside the app; load and compute times recorded |
| T-MOB-03 | Capture (Apple's document scanner, Files) and text: Apple's PDF framework for text-layer PDFs, Vision text recognition for photos and scans, each word with its position | I | M | T-MOB-02, T-INT-07 | **done** 2026-12-04 (D-127): the scanner and the Files picker, words and positions from PDF text layers and Vision, SSNs masked, all in memory; bridge version 2; the cover window over modals; the gate on the development set passed on the iOS 26.2 Simulator (PDFs 319/319 regions, image amounts 220/221, names 34/34, `docs/reports/T-MOB-03-text.md`); built by the architect at the owner's request (D-127 k) | Text and positions recorded for every document in T-INT-07 |
| T-MOB-04 | "Sends nothing" on the iPhone (D-120 h): no network code, content rules on the web view, the privacy manifest, the no-network end-to-end test and the build check. Replaces T-PRV-01, T-PRV-02 and T-PRV-04 | I | S | T-MOB-02 | **partly done** 2026-11-20 (D-123): content rules before the first load, the binary check after every iOS build, the source scan in `pnpm test`, the privacy manifest, the App Privacy Report on the landing page. 27 Swift tests on the Simulator; six planted faults caught. Open: the owner's App Privacy Report check on an iPhone; the app-switcher snapshot, now T-MOB-09 | A planted network request fails the test; the App Privacy Report lists no domain after a full run |
| T-MOB-05 **Gate G-RT** | llama.cpp in the app; the candidates of `IPHONE_PLAN.md` section 4; the measurements of section 9 on real iPhones. Replaces T-RT-01 | I, measured on the owner's iPhones | M | T-MOB-02, T-INT-07, the developer membership (the owner) | **in progress**; split into T-MOB-05a, the runtime in the app, and T-MOB-05b, the measurements (D-128). **T-MOB-05a done** 2026-12-09 (D-128 k, l): llama.cpp v1.1.1 and the Swift runtime in the app, `ios:llama` and `ios:model-test`, and the smoke run on the owner's iPhone 16 Pro Max (8 GB) on the GPU: loaded in 3.0 s, an explanation's first word at 3.2 s, the synthetic page read right in 5.7 s. **T-MOB-05b done** 2026-12-09 (D-129): the G-RT harness (`-g-rt`, `ios:web:g-rt`, `g-rt:score`) and three runs of Qwen3.5-0.8B on that iPhone, with the reports in `docs/reports/T-MOB-05b/`. The model meets size, survival and speed. With the v3 prompts it explains (30 of 30 past the guard, none misdescribed), but it does not read (at best 51.6% of boxes correct, against 95%). On 2026-12-10 the next candidates read no better: LFM2.5-1.2B-Instruct (731 MB, text only) 49.2% correct, and LFM2.5-VL-1.6B (1.31 GB) 44.3% with the picture and 23.8 s for its slowest document; both explained badly (D-129 i, j). **Open:** the owner's decision of D-129 (j) on reading: Qwen3.5-2B (1.88 GB, tier 3) or another way. Meanwhile Qwen3.5-0.8B explains and documents are typed. Xcode sees only the owner's free Personal Team; TestFlight needs the paid team | All five criteria recorded for each candidate tried; the model chosen by D-86's rule |
| T-MOB-06 | Reading: the model's box proposals, the reading guard (D-120 e), the crops for the confirm screen. Replaces T-RT-02 | I | M | T-MOB-03, T-MOB-05 | todo; the words and positions are ready (D-127) | A planted invented value, a value from the wrong place and a wrongly formatted value are each dropped; G3's holdout result recorded |
| T-MOB-07 | TestFlight: the app record, the privacy label, the privacy-policy page, the first internal build, then the external Beta App Review | I with O | S | T-MOB-04, the developer membership, the product name (D-78) | todo | A build installs from TestFlight on the owner's iPhone |
| T-MOB-09 | Hide the screen from the app-switcher snapshot: a plain cover while the app is not active, a UI test, and a check that decodes every snapshot iOS saved during `ios:test` and fails unless it is one solid colour (D-123 g) | I | S | T-MOB-04 | **done** 2026-12-02 (D-125): the cover, the UI test, and the check after `ios:test`, which runs the snapshot test alone and last; the implementer's code, finished by the architect (D-125 f) | The check passes, and fails with the cover removed or half transparent |

## Runtime

| ID | Task | Role | Size | Status |
|---|---|---|---|---|
| T-RT-01 **Gate G-RT** | Runtime test for the optional explain feature: the smallest open text model that passes, any family, at most 1 GB first (up to 2 GB in tiers), in the browser on a laptop (phone-browser run optional) | I, measured by O | M (two days at most) | **card**: `docs/cards/T-RT-01.md`, with the addendum of 2026-11-17 (size tiers, two-stage test; D-84 to D-90). **Replaced by T-MOB-05** (D-120 i): G-RT is measured on real iPhones |
| T-RT-02 | Photo and scan reading with a vision model (D-71 "next") | I | L | **Replaced by T-MOB-06** (D-120) |
| T-RT-03 | Fine-tune the explain model for format and style, synthetic data only (D-72) | I | M | todo, only after G2 and only if T-RT-01 or T-EXP-05 shows the base model cannot keep the format |

## Intake

| ID | Task | Role | Size | Depends | Status | Done when |
|---|---|---|---|---|---|---|
| T-INT-01 | `packages/contracts`: types and JSON Schemas, verified against the 2026 forms | I | M | T-SCOPE-01 | **done** 2026-11-17: schema, generated types and our own validator; all 68 hand fixtures validate; went ahead before T-SCOPE-01 (D-100); card `cards/T-INT-01.md` | Schemas validate all fixtures |
| T-INT-02 | Typed entry for W-2, 1099-INT, 1099-DIV | I | M | T-INT-01 | todo | Keyboard-only entry works |
| T-INT-03 | Tier 1 W-2 parser: pdf.js text items, label anchoring, multi-copy de-duplication | I | L | T-INT-07 | **on hold** (D-120 j): cut if T-MOB-06 passes G-RT; otherwise the no-model path for PDFs | Result on the holdout set recorded (G3) |
| T-INT-04 | Tier 1 parsers for 1099-INT and 1099-DIV; detection of consolidated statements | I | M | T-INT-07 | **on hold**, as T-INT-03 | Same |
| T-INT-05 | Cross-checks (blueprint 8.3) | I | S | T-INT-01 | todo | One test per check |
| T-INT-06 | Confirm screen with source crops | I | M | T-MOB-03 (was T-INT-03) | todo; the crops come from the text-recognition positions (D-120 b), ready since T-MOB-03 (D-127); the page images are held by the app and the CSP keeps them out of the page for now (D-127 m) | Every field traceable to a region or marked typed |
| T-INT-07 | Synthetic document set for development: text-layer PDFs across several layouts, with ground-truth JSON; since D-120 also photos and scans of them (angles, blur, folds), and a holdout set kept apart for G3 | I | M | | **done** 2026-12-03 for the development set (D-126): 24 PDFs, 22 images and the manifest in `tests/documents/dev/`, finished by the architect (D-126 e); the G3 holdout is still to be made by another seat | Checked in under `tests/documents/` |
| T-INT-08 | Document type and year classifier, including "recognise only to refuse" types | I | M | T-INT-07 | todo | Each type in `SCOPE.md` section 7 has a test |
| T-INT-09 | OCR or vision-model tiers | I | L | | **v1** through T-RT-02 since 2026-11-19 (D-117 c) | |

## Explanation

| ID | Task | Role | Size | Status | Done when |
|---|---|---|---|---|---|
| T-EXP-01 | `labels.en.json`: plain-language label, one-line definition and verified 2026 form line for each user-visible fact | S, reviewed by V | M | todo | Every fact in `EngineOutput.amounts` has an entry |
| T-EXP-02 | Sentence templates per fact, driven by the trace; bound wording for class C results (D-62) | S | M | todo | Snapshot tests |
| T-EXP-03 | "Why" outline view | I | M | todo | Three levels deep; keyboard accessible |
| T-EXP-04 | Guards for model text (D-81), as a tested module | I | S | todo, after G2 | A planted wrong number, a percentage and "you should" are each rejected |
| T-EXP-05 | Explain feature with the chosen model, run natively in the app (D-120 c), falling back to templates (D-81, D-118) | I | M | todo, after G2 and T-MOB-05 | Meets G-RT criterion 5 on the production trace; template text one tap away |

## App

| ID | Task | Role | Size | Status | Done when |
|---|---|---|---|---|---|
| T-APP-01 | Shell, routing, landing, add documents (React, D-54); product name from one constant, placeholder "Private Tax Helper (working name)" (D-78) | I | M | **done** 2026-11-18: `packages/app` (React 19.3.1, Vite 7.3.8, no router or component library); hash routes, the landing page, and add documents (PDFs listed as not read yet; any other file listed with its reason); state in memory only; the product name and the CSP each in one constant. Chrome 157 and Safari 26.6.2 load the build under the CSP with no violation, from 320 px to 1280 px wide. Choices in D-110; card `cards/T-APP-01.md` | See the card |
| T-APP-02 | Screening questions and the "not covered" screen | I | S | todo | Every R item has its own sentence |
| T-APP-03 | "About you" | I | S | todo | |
| T-APP-04 | Dependents checklist | I | M | todo | Matches T-SCOPE-03 |
| T-APP-05 | Tips and overtime confirmation (only if D-45 is lifted) | I | S | todo | Matches T-SCOPE-02 |
| T-APP-06 | Result screen in the fixed order, including "answers we did not check" (D-63) and the wording in D-64 | I | M | todo | |
| T-APP-07 | Export (local print) and "erase everything" | I | S | todo | |
| T-APP-08 | Accessibility pass | I | M | todo | No critical issues in an automated audit plus a manual screen-reader pass |
| T-APP-09 | Copy review for plain language | S with O | S | todo; the "browser tab" and "private window" words were replaced by T-MOB-04, with the App Privacy Report (D-123 d) | |
| T-APP-10 | Compare with my return (D-43; first feature cut if the schedule slips, D-77): the user types AGI, taxable income, total tax, total payments and refund or amount owed from their own return; the app shows the first line that differs | I | S | todo | Depends on T-SCOPE-04 for line ids |
| T-APP-11 | Head of household checklist screen (D-59) | I | S | todo | Matches T-SCOPE-07 |
| T-APP-12 | Model download screen: names the host and the size before anything is fetched; download only on tap (D-83) | I | S | **replaced** 2026-11-19: the model ships with the app (D-117 b) | |

## Privacy

| ID | Task | Role | Size | Status | Done when |
|---|---|---|---|---|---|
| T-PRV-01 | Content-Security-Policy and other headers on the chosen host; model-host origins only as recorded by T-RT-01 (D-83) | I | S | **replaced by T-MOB-04** (D-120 h) | Policy blocks a test request to another origin |
| T-PRV-02 | Service worker; offline after first load | I | M | **replaced by T-MOB-04** (D-120 h): the app works offline from install | Airplane-mode test passes end to end |
| T-PRV-03 | "What left this device" panel | I | S | todo; in the app it points to iOS's App Privacy Report (D-120 h) | Shows nothing after load in normal use; lists the model download when the user chose it |
| T-PRV-04 | End-to-end test that fails on any unexpected network request | I | S | **replaced by T-MOB-04** (D-120 h) | In CI; model-host origins allowed only in the model flow (D-83) |
| T-PRV-05 | About screen: rules commit, hashes, patches, licences, disclaimers (D-64) | I | S | todo | |

## Launch

| ID | Task | Role | Size | Status | Done when |
|---|---|---|---|---|---|
| T-LCH-01 | Professional review of the legal questions in `RESEARCH/LICENSING.md`, the upstream "not an official IRS tool" disclaimer, and the privacy wording (D-64) | O | | todo | Before public launch |
| T-LCH-02 | Final disclaimer and landing copy | O with S | S | todo | |
| T-LCH-03 | January re-verification: re-pull upstream, final forms and instructions, all gates | V, I | M | todo | |
| T-LCH-04 **Gate G4** | Real-document trial with the owner's own and volunteers' documents, run through the app by the owner or the volunteer themselves; no agent or cloud model opens them (D-80) | O | M | todo | Refusal rate known |
| T-LCH-05 | Name, hosting and domain; the owner decides the name before hosting in week 4 (D-78) | O, I | S | todo; hosting is now only the privacy-policy page and the App Store listing (D-120) | |
| T-LCH-06 | A human tax preparer spot-checks ten hand fixtures and the disclaimer (D-47) | O | S | todo | Before the trial |
| T-LCH-07 | Model licence terms: the verifier summarises them with citations, then a lawyer confirms (D-76) | V, O | S | todo, only if G-RT passed | Before any model reaches trial users |
| T-LCH-08 | Revisit self-hosting the model files: licence result and bandwidth cost (D-75) | O | S | **replaced** 2026-11-19: the model ships with the app (D-117 b) | |

## After v1

| ID | Task | Role | Size | Status | Done when |
|---|---|---|---|---|---|
| T-MOB-08 | Android app: the same screens, engine and model format (llama.cpp, GGUF) as the iPhone app (D-117) | A, then I | L | todo, after the iPhone trial | A plan the owner approves, then the app |
