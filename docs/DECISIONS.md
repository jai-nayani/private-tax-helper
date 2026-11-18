# Decision log

Status values: **Owner** (the owner said it), **Agreed** (proposed by Claude, accepted or not objected to by the owner in conversation), **Architect** (decided by the architect; reasoning in `ARCHITECT_REVIEW.md`), **Recommended** (proposed, never confirmed; treat as open), **Open**.

**This file wins.** Where an entry here conflicts with `BLUEPRINT.md`, `SCOPE.md`, `TASKS.md`, `START_HERE.md` or a prompt file, follow this file.

Each entry: decision, why, evidence, and what would prove it wrong.

## Owner answers, 2026-11-16

The owner accepted all ten recommendations in `ARCHITECT_REVIEW.md` section d.

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-40 | v1 ships with no AI model and no OCR. Models are reconsidered after launch. | Owner (Q1, O-3); **replaced by D-70** (no OCR still stands, D-55) | D-20 |
| D-41 | The source is published under a permissive licence (Apache-2.0 proposed). A lawyer confirms before public release. | Owner (Q2, O-2) | |
| D-42 | "Ship" means a private trial in late January or early February 2027, once final forms and real W-2s exist. Code complete in mid-December 2026. | Owner (Q3) | Blueprint section 15 |
| D-43 | "Compare with my return" is in v1. | Owner (Q4); refined by D-77 | Blueprint screen 11 "v1.1" |
| D-44 | v1 refuses married filing separately and qualifying surviving spouse. Covered statuses: single, married filing jointly, head of household. | Owner (Q5) | Narrows D-06 |
| D-45 | v1 refuses W-2 box 12 codes TP and TT until the qualification rule is cited from the 2026 Schedule 1-A instructions (T-SCOPE-02). The architect lifts this by a new entry here. | Owner (Q6) | Narrows D-06 |
| D-46 | The earned income credit is not in v1. The app shows a prominent "not calculated" notice. It is the first addition after v1. | Owner (Q7, O-12) | |
| D-47 | A human tax preparer spot-checks ten hand fixtures and the disclaimer before the trial. | Owner (Q8) | |
| D-48 | Gemini, a non-Claude model, checks every fixture that depends on law new for 2026 (tips, overtime, senior deduction, box 12 code TA, new Form 1040 lines). | Owner (Q9) | |
| D-49 | The other open questions take the folder's recommended answers. O-1: private trial with people the owner knows first. O-4: replaced by D-75. O-5: free for the first season. O-6: start from `SCOPE.md` section 8; professional review before public launch. O-7: no filing and no filled-in official form; a worksheet view uses verified line numbers. O-8: income ceiling, as defined in D-60. O-9: English only. O-11: replaced by D-80. O-10: replaced by D-78. | Owner (Q10) | |

## Owner answers, round 2 (2026-11-16)

After the first round, the owner went through every question one at a time (29 questions). These entries change or refine round 1. Answers that only confirmed round 1: Q8 (D-44), Q9 (D-59), Q10 (D-45), Q11 (D-46), Q12 (D-60), Q13 (D-59), Q15 (D-62), Q16 (D-55, D-06), Q17 (D-42), Q18 (O-1), Q19 (free), Q20 (English only), Q23 (D-41), Q24 (O-7), Q25 (D-64 disclaimer), Q26 (D-64 privacy wording), Q27 (D-47, plus a lawyer before public launch). **Still open:** Q22, how many hours a week the owner can give.

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-70 | v1 may include one AI feature: an optional "explain this in plain words" button. Conditions: the runtime test (T-RT-01) is time-boxed to 2 days in week 1; no other model work starts until gate G2 has passed; if T-RT-01 fails its criteria (D-82), v1 ships with no model. | Owner (Q1) | D-40 |
| D-71 | What a model may do. v1: reword the calculation only. Next: read photos and scans of documents, with the user confirming every value. Later, with strict limits: answer the user's typed questions about their own result, from the calculation and cited rules only. Never: answer general tax questions. | Owner (Q2) | |
| D-72 | Start with an off-the-shelf instruction-tuned model. Fine-tune only if testing shows it cannot keep to the format. Fine-tuning teaches format and style only, never tax rules, and uses synthetic data only. | Owner (Q3) | |
| D-73 | Use the smallest model that passes the quality test, from the Gemma family if possible. The explain-only feature downloads at most 1 GB, and only when the user taps. Revisit up to 2 GB when photo reading is added. Note: the folder records Google's web build of Gemma 4 E2B at 2.01 GB [SOURCED], above this cap. | Owner (Q4) | |
| D-74 | Laptop and desktop first. Phones only if T-RT-01 shows acceptable load time and memory there. | Owner (Q5) | |
| D-75 | For the private trial, model files come from a public model host, with a plain statement in the app. Self-hosting is revisited before public launch, once D-76 is settled and the bandwidth cost is known. | Owner (Q6) | O-4 part of D-49 |
| D-76 | The model's licence terms are checked by the verifier and then a lawyer before any model reaches trial users. | Owner (Q7) | |
| D-77 | "Compare with my return" stays in v1 but is the first feature cut if the schedule slips. | Owner (Q14) | Refines D-43 |
| D-78 | Product name undecided. Code uses the placeholder "Private Tax Helper (working name)", defined in one constant. The owner decides the name and domain before hosting in week 4. | Owner (Q21) | O-10 part of D-49 |
| D-79 | The verifier is Sonnet 5.5 in a separate session (D-66 applies). Gemini double-checks anything about new 2026 law (D-48). | Owner (Q28) | Refines D-30, D-31 |
| D-80 | The owner's own tax documents are run through the app by the owner, on the owner's machine. No coding agent or cloud model opens them, the architect included. They are never committed. | Owner (Q29) | O-11 part of D-49 |
| D-81 | Rules for the explain feature (E1). The model receives only the trace (labels and the values the engine computed) and a fixed instruction, never documents or free text from the user. Template text (E0) is always one tap away. Output is discarded and the template text shown when any guard fails: a number that is not in the trace; a percentage or spelled-out number; advice phrasing ("you should", "you must", "we recommend"); text over the length cap. The runtime's JavaScript and WebAssembly come from our own origin; only weight files come from the model host. | Architect | Replaces D-56 (A-7) |
| D-82 | T-RT-01 pass criteria, all required. (1) Total download for the feature at most 1 GB. (2) Runs in a Web Worker in current Chrome on the reference laptop (the owner's Mac) with WebGPU, and the tab survives 30 explanations. (3) With weights cached, first words within 15 s of the tap and a complete explanation within 30 s. (4) On 30 synthetic traces, the guard accepts at least 27 outputs. (5) The architect reads all 30 outputs against their traces and finds none that misdescribes the calculation. Phones are measured if time allows and do not gate (D-74). These targets may change only after measurement, with the reason recorded here. | Architect | |
| D-83 | Model download and privacy (implements D-75). The download starts only after the user taps and sees a screen naming the host and the size. Requests are plain GETs for model files, with no user data in the URL, headers or body. The Content-Security-Policy adds only the origins that download needs, as recorded by T-RT-01 (a public host may redirect to more than one origin [ASSUMED]). "What left this device" lists those requests. The no-network end-to-end test allows those origins only in the model flow. | Architect | |

## Model candidates (2026-11-17)

The owner asked about four models listed on Ollama, then asked for a wide search: any family, the smallest model that does the job well, a cap that may rise to 1.5 or 2 GB if needed, and phones as the end goal. Findings, sizes and scores are in `RESEARCH/MODEL_CANDIDATES_2026-11.md`. Of the four Ollama models, only LFM3-1.7B writes sentences, and it is in the 1.5 GB tier. Q30 (what the phone goal means) was answered the same day: a store app, later (D-89).

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-84 | "1 GB" in D-73 and D-82 means 1,000,000,000 bytes, counted over every file the feature downloads (weights, tokenizer, config, and any runtime files fetched for the model), as measured by the T-RT-01 page. Why: model pages list decimal sizes, and the smaller reading is the safer one. | Architect | |
| D-85 | Ollama, LM Studio and any other program the user must install separately are not a runtime for this app. Why: the app is browser-only; the user would have to install and configure a second program; and the model code would not come from our origin (D-81). The owner may use Ollama privately to try prompts on synthetic traces, but those results do not count toward G-RT. Proven wrong if no in-browser runtime can meet D-82. The owner may overrule this. | Architect | |
| D-86 | T-RT-01 tests models from any family. The chosen model is the one with the smallest total download (D-84) that meets every D-82 criterion. If two that pass differ by less than 100 MB, the architect chooses on the guard's pass count, then on the simpler licence. The licence check (D-76) still comes before trial users; if a model fails it, the next model that passed is chosen. | Owner (2026-11-17: "check the best options available, not only Gemma"; "the least sized model but the best") | The Gemma preference in D-73; the card's "one non-Gemma only if no Gemma fits" |
| D-88 | Size cap in tiers. Test models of at most 1 GB first. Only if none passes, test models of at most 1.5 GB; only if none of those passes, test models of at most 2 GB. D-82 criterion 1 uses the cap of the tier being tested. In the web app, a model over 1 GB is offered on laptops and desktops only, unless a phone-browser run shows it works there. | Owner (2026-11-17: the cap may rise to 1.5 or 2 GB "if necessary"); the tier order and the device rule are Architect | Refines D-73 and D-82 (1) |
| D-89 | The end goal is an app most people can use on their phones, delivered as a **store app for iPhone and Android, built later** as its own project after v1 (T-MOB-01). v1 is this web app, laptop and desktop first (D-74). Consequences: (a) the phone-browser run in T-RT-01 is optional and never gates; (b) T-RT-01 records, for each candidate, whether native phone builds exist (llama.cpp GGUF, LiteRT-LM, MLC, Apple MLX), so the chosen model, instruction and guard can carry over to the store app; (c) the size tiers in D-88 apply to the web app only, and the store app sets its own limits after measuring native runtimes. | Owner (2026-11-17, Q1 and Q30: "Store app later"); (a) to (c) are Architect | Refines D-74 |
| D-90 | T-RT-01 works in two stages. Stage 1, automatic: Codex runs every candidate in the tier on the 30 traces in Node, with greedy decoding and the same instruction and guard, and records the guard's pass count. Stage 2, measured: the owner runs only the two smallest candidates that passed stage 1 in Chrome on the Mac. A phone-browser run of the winner is optional (D-89). Only stage-2 browser outputs count for D-82 criteria 2 to 5. Why: it saves the owner's time and keeps the two-day time box. Proven wrong if stage-1 and browser pass counts differ by more than three traces for the same model. | Architect | |
| D-87 | Model runtime packages are pinned to exact versions published at least 14 days before install, and recorded in the T-RT-01 report. WebLLM's compiled model libraries (`.wasm`) are runtime code: they are served from our origin, never from `raw.githubusercontent.com` (D-81). | Architect | |

## Process change (2026-11-17)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-91 | Claude, in the architect's session, now implements every implementer card. Codex is no longer used. Safeguards, because one session now writes and reviews the code: (a) the answer key stays independent. The T-VER cards run in a separate Claude session on Sonnet 5.5 that never sees engine code (D-66, D-79), and the implementing session never writes an expected value (AGENTS.md, Never 12). (b) The independent checks of Claude's code are the IRS's own scenarios (G1) and the verifier's fixtures (G2). Before accepting its own card, Claude reruns everything from a clean checkout with the network blocked, works through `PROMPTS/04_REVIEW_CHECKLIST.md`, and writes the fixed-format report. (c) Each card is built on its own branch and merged into main only after that report. (d) The owner still runs whatever needs the owner's machine or documents: the Chrome measurement for T-RT-01 (D-82) and the real-document trial (G4, D-80). Codex's unfinished T-RT-01 work, left uncommitted in the `pth-t-rt-01` folder, is reviewed before any of it is reused. | Owner (2026-11-17: "u do everything no codex. just you"); safeguards (a) to (d) are Architect | The implementer role in `TASKS.md` and `START_HERE.md` |

## Architect decisions, 2026-11-17 (T-ENG-02)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-92 | In the IRS scenario port, a sheet cell is read with the IRS's own Dollar parser, which the vendored bundle exports as `DollarFactory`. It is the same `Dollar.apply` the Scala test calls through `Dollar(inputValue)`; the only difference is that `DollarFactory` passes allowRounding = false where the Scala default is true. That matters only for cells with more than two decimals, which are still recorded as unreadable sheet cells. Why: 512 of the 957 assertion cells use thousands separators ("156,000") or a bracketed negative ("(10,240)"). The card said not to guess how the IRS code reads them; running the IRS's own parser is not a guess. Evidence: the bundle's `Dollar$package$Dollar$.apply(String, Boolean)` and its two default-argument call sites. | Architect | Card T-ENG-02 step 5, "unreadable sheet cell" for separators and brackets |
| D-93 | The scenario port replays each test body in source order, not only its assertEquals and assertOffset calls. Four tests call `scenario.graph.set("/wantsStandardDeduction", false)` before or between their assertions, and twelve make plain ScalaTest `assert(...)` checks on graph values. The converter records all three statement kinds and stops on any other form, so nothing is skipped silently. The card's counts (957; 500 + 22 return-level, 389 + 46 withholding) are unchanged; the 12 plain asserts are reported separately. Why: without the four sets, three married-filing-separately scenarios diverged on 11 return-level and 10 withholding assertions. That was a gap in the port, not in the rules. | Architect | Card T-ENG-02 step 3 schema (assertions only) |

## Architect decisions, 2026-11-17 (T-ENG-04)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-94 | The closure of `/totalTax`, `/totalOwed` and `/totalRefund` has **125** writable inputs, not 118. The 2026-11-16 Python inventory read relative paths inside `<Filter>` as top-level paths and never followed a filtered collection back to its base, so it missed `/jobs`, `/pensions`, `/selfEmploymentSources`, `/socialSecuritySources` and the three `filerAssignment` members. `closure-inputs.json` (T-ENG-14) has 125 rows and starts from `tools/audit/v1-input-plan.json`. Why: our own reader (`tools/audit/dictionary-graph.mjs`) resolves every path to a declared fact or fails, and keeps every dependency of the old inventory that names a declared fact. | Architect | The count "118 today" in D-53 and "118 rows" in T-ENG-14 |
| D-95 | The D-60 ceiling also refuses a joint return when the couple's combined W-2 box 5 is above the Form 8959 threshold for a joint return. It takes effect with the rest of D-60, once T-SCOPE-05 cites the threshold and confirms that it applies to combined Medicare wages. Why: the engine computes Additional Medicare Tax from box 1 (`/jobsIncomeTotal`), and D-60's per-person box 5 test lets through a couple whose combined box 5 is over the threshold while AGI stays under 250,000 (large pre-tax deferrals). | Architect | Refines D-60 |
| D-96 | Adapter rules found by T-ENG-04, binding on T-ENG-03 and T-ENG-14. (a) An empty collection is written by adding one item and deleting it; a collection never written leaves every total incomplete. (b) Every secondary-filer answer (age 65, blind, can be claimed, senior election) is written as false unless the status is married filing jointly, because `/eligibleTaxpayersForSeniorDeduction` counts the secondary filer for any status. (c) A W-2 is fed with the job pins in `tools/audit/v1-input-plan.json`; `totalFutureBonus` and every pre-tax `ToDate` field must be 0, because they change job income, while pay frequency, pay dates, the all-year flag and `/overrideDate` were shown not to change any amount. (d) The trace (T-ENG-08) reads only facts on the branch the engine took: six self-employment lines throw "Division by zero" when read on their own. | Architect | |

## Architect decisions, 2026-11-17 (T-VER-02 review)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-97 | Hand fixtures (T-VER-01) and the app's results follow a filer who rounds to whole dollars. The instructions allow rounding and, once chosen, require it of every amount; a line that adds several amounts keeps the cents while adding and rounds only the total (I1040-2025 p.23, in `tests/sources/`). The reference function's `rounding: 'dollars'` mode is the yardstick for fixtures; `'none'` stays for the known-difference catalogue (T-VER-04). Why: fixtures need one convention, the two modes differ by up to about $6 at a Tax Table row edge, and the result is shown in whole dollars. The 2026 wording is unverified until the final 2026 instructions appear (T-VER-09). | Architect (answers T-VER-02 question 1) | |
| D-98 | Until the final 2026 Instructions for Form 1040 are published, the 2026 Tax Table and Tax Computation Worksheet come from the draft Publication 1040 (2026) (PUB1040-2026-DFT in `tests/sources/SOURCES.md`), and the 2026 Qualified Dividends and Capital Gain Tax Worksheet is the 2025 layout with the 2026 amounts from Rev. Proc. 2025-32. Results that depend on them are DRAFT-BASED. The table's construction (the rate-schedule tax at the midpoint of the row, rounded half up to a dollar) is accepted as verified by reproduction: it gives every one of the 2,062 rows for single, joint and head of household in both the 2026 draft and the 2025 final table, and the architect's own re-extraction of both tables with a third, unrelated tool agreed on every row. The verifier re-checks against the final instructions when they appear (T-VER-09). | Architect | The T-VER-02 card's statement that the 2026 table is in the 2026 Form 1040 instructions; the verifier prompt's "PolicyEngine ... is $0 to about $6 lower" (it differs by up to about $6 either way, depending on where the income falls in its row) |

## Architect decisions, 2026-11-17 (T-ENG-16)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-99 | Patches are applied when the dictionary is built. `dist/dictionary.xml` is the shipped dictionary: the unmodified upstream merge with each fact listed in `packages/engine/rules-patches.json` swapped, in place, for the one fact in its replacement module (`packages/engine/rules-patches/`). `dist/dictionary.upstream.xml` keeps the unmodified merge. Each entry pins the SHA-256 of the upstream fact's exact text, so a new upstream release stops the build until the patch is reviewed, and names its card, reason, 2026 citations, tests and the verifier's fixtures that exercise it. The product, the spike cases, `test:irs` and G2 read the shipped dictionary; the T-ENG-04 closure audit reads the upstream one, because it audits the IRS rules and the G1b record must stay reproducible. Each patch is tested against the verifier's fixtures and by running both dictionaries over the T-ENG-04 households. First patch, approved here (AGENTS.md Never 5): **P-01**, `/minimumStandardDeduction` reads `/earnedIncomeTotal` instead of `/incomeTotal` (T-ENG-16; Rev. Proc. 2025-32 section 3.14(2); I1040-2025 p.35). Every later patch needs its own approval. | Architect | Blueprint 6.1 steps 4 and 5 in detail (two output files, not one) |

## Architect decisions, 2026-11-17 (T-INT-01)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-100 | The contracts (`packages/contracts`) go ahead before T-SCOPE-01. They carry every amount and checkbox on the federal part of the 2026 Form W-2 and of Forms 1099-INT and 1099-DIV (Rev. January 2024, the revisions in force), read from the forms in `tests/sources/`; T-SCOPE-01 decides only how each box is handled, in the scope guard (T-ENG-07). The JSON Schema is the single source, the TypeScript types are generated from it, and validation is our own interpreter of the keywords the schema uses, which refuses any other keyword (no dependency; compiling validators need `unsafe-eval`, which D-22's policy forbids). Changes to blueprint section 7: W-2 boxes 3 to 6 are required, because D-60 reads boxes 5 and 6; box 14b is a list of up to two three-digit codes (W-2 and W-3 instructions 2026, p.24); box 9 is gone (blank in 2026); provenance is optional; the senior-deduction answer is present exactly when the filer is 65 or older; amounts carry the 24 names in the verifier's fixtures; a finding can be informational; the engine block names both rules hashes and the patches (D-99); amounts appear only when the status is ok. Left out until their cards: form-line ids (T-SCOPE-04, T-ENG-10), the trace (T-ENG-08), screening answers (T-SCOPE-06) and estimated tax payments (not decided). | Architect | Blueprint section 7 |

## Architect decisions, 2026-11-17 (T-ENG-14)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-101 | `packages/engine/closure-inputs.json` is the adapter's table (D-53): 125 rows, one per closure input of the shipped dictionary, each an input (TaxInput fields and the rule), a fixed value, an empty collection or an absent member. A fixed value has a basis (policy, device, refused, conservative, unclassified) and a direction of error (none, or conservative: it can only raise the tax or lower the refund); refused and conservative rows name the trigger the guard and the notices act on. The T-ENG-04 plan stays the audit's input, and a test keeps the two in agreement. Choices made in the review: (a) tips, overtime and capital gain distributions are fixed at zero while the guard refuses codes TP and TT and 1099-DIV box 2a above zero, and name the fields that will feed them; (b) the senior-deduction election is true only when the person's answer is true and that person has a valid SSN (I1040-2025 p.110); (c) until T-SCOPE-03 settles how to ask about SSN and ITIN, the guard refuses a return that counts children for the child tax credit when no filer has a valid SSN (draft 2026 Schedule 8812 instructions p.1; D-07); (d) the items SCOPE.md does not list are all deductions or credits, so they are conservative until T-SCOPE-01 classifies them; (e) the qualified business income deduction is conservative when 1099-DIV box 5 is above zero; (f) 1099-INT box 3 is counted in full as taxable interest, and the part that may not be taxable is conservative. 36 rows name a citation still owed: 35 to T-SCOPE-01 (34 D-62 arguments, box 3) and 1 to T-SCOPE-03 (the SSN question). | Architect | |

## Architect decisions, 2026-11-17 (T-ENG-03)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-102 | The adapter (`packages/engine/src/adapter.ts`) writes every row of `closure-inputs.json` and nothing else, so its rules and the table cannot drift: the module stops at load if an input row has no rule or a rule has no row. It imports only the contract's types, keeping `packages/engine` free of runtime dependencies (AGENTS.md Always 7); whoever calls it (the Worker, the CLI) runs `validateTaxInput` first, and the adapter itself stops on bad money and on 1099-DIV box 1b above box 1a. Each W-2 is one `/jobs` item with an id from its position; the adapter returns the W-2 id to job id map for the trace. The engine's line amounts keep cents while its totals are whole dollars (IRS_ENGINE_NOTES section 7 row 25), so the output mapping (T-ENG-10) rounds each line as a whole-dollar filer does (D-97). | Architect | |

## Architect decisions, 2026-11-17 (T-ENG-06)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-103 | Facts of our own (D-51) live in `packages/engine/rules-overlay/`. The build appends each module to the shipped dictionary after the patches (D-99), under a `<!-- module: overlay/<name> -->` comment, records its hash and facts in the metadata, and stops if an overlay fact reuses any path: replacing a fact is a patch, never an overlay. `returnPayments.xml` computes Form 1040 lines 25a (`/federalIncomeTaxWithheldW2`), 25b (`/federalIncomeTaxWithheld1099`), 25d (`/federalIncomeTaxWithheldTotal`), 33 (`/returnTotalPayments`), 34 (`/returnOverpayment`) and 37 (`/returnAmountOwed`), with line ids from the draft 2026 form until T-SCOPE-04 confirms them. Withholding is added with its cents and only each line's total is rounded (I1040-2025 p.23). Line 24c is `/totalTax` because line 24b is zero in v1; line 25c is zero because every form it covers is refused; withholding from Social Security benefits is refused with the benefits. Upstream `/totalOwed` and `/totalRefund` stay as they are but nothing shows them: the output mapping (T-ENG-10) reads lines 34 and 37. The overlay's three inputs join `closure-inputs.json` (128 rows), whose roots become the upstream totals plus lines 34 and 37. Vitest runs on half the cores (`maxWorkers: '50%'`) because the vendor build test starved under full parallelism; no timeout changed. | Architect | |

## Architect decisions, 2026-11-18 (T-ENG-10)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-104 | `computeReturn` (`packages/engine/src/compute.ts`) is the only way to an `EngineOutput`. It runs the scope guard first and, on any refusal, returns status "refused" without using the engine (AGENTS.md Never 8). Each of the 24 amounts is read from one fact (`AMOUNT_FACTS`) and rounded half up to whole dollars (D-97, I1040-2025 p.23); nothing else is computed outside the engine. Line 3b gets an overlay fact, `/totalOrdinaryDividends` (`rules-overlay/incomeLines.xml`), because the adapter splits box 1a (AGENTS.md Always 4). `capitalGainDistributions` reads `/longTermCapitalGainsIncome`, zero while box 2a is refused; revisit before accepting it. `assumedZero` lists the refused, conservative and unclassified rows of `closure-inputs.json` (54); device and policy rows are not assumptions about the user. An incomplete amount stops with an `EngineError` until T-ENG-09 gives the status "incomplete" its `missing` list. Until T-ENG-07 builds the guard, `src/scope-guard.ts` refuses every input (SCOPE-GUARD-PENDING), so the program prints no amounts; tests of the amounts pass their own guard and only use fixtures not tagged scopePending. The program is `packages/engine-cli` (`pnpm --silent engine-cli`, `--lines` for one TaxInput per line): it validates input and output against `packages/contracts`, exits 2 on bad input and 1 when the engine stops, and loads the engine only for an input the guard lets through. The engine's totals are shown unchanged, although `/incomeTotal` can be a dollar off the sum of the rounded lines (IRS_ENGINE_NOTES section 7 row 26): T-ENG-05 settles that before T-VER-03. | Architect | |

## Architect decisions, 2026-11-18 (T-ENG-05)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-105 | The engine's amounts follow the whole-dollar filer of D-97 for every household v1 accepts, not only the hand fixtures. Where the adapter writes a Form 1040 line, it writes it as that filer does: lines 2a, 2b and 3a are the rounded sum of their boxes, and `/ordinaryDividendsIncome` is line 3b minus line 3a, both rounded (I1040-2025 p.23; AGENTS.md Always 4). W-2 box 1 is then the only line with cents, and a single sum rounded once later gives what rounding it first gives, so line 1a needs no patch; the output mapping still rounds it, line 16 and the dependent standard deduction (D-104). Patch P-02 rounds Schedule 1-A line 40 before line 41 subtracts it (SCH1A-2026-DFT p.4); upstream rounded only the deduction. Evidence: `docs/reports/T-ENG-05-rounding.md` (`pnpm audit:rounding`): before, total income and AGI were a dollar off in 724 of 3,000 seeded households; after, 4,970 households agree with the verifier's `work()` on every amount compared. Households where `work()` leaves Schedule 8812 line 20 with cents (a question to the verifier, T-VER-10) or where Part II-B decides the credit (T-ENG-15) are compared on the other 20 amounts, never with a tolerance. Every fact that can still hold cents carries a reviewed note in `tools/audit/rounding.mjs`, and the tool stops when the list changes. | Architect | Refines D-102 ("the engine's line amounts keep cents") |

## Architect decisions, 2026-11-18 (T-ENG-08)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-106 | The trace (`packages/engine/src/trace.ts`) is our own walk over the formulas of the shipped dictionary, with values read from the graph; it never calls `graph.explain`, which took 4.3 s for `/agi` and shares no subtrees. It follows only the branch the engine took (D-96 d): a Switch's conditions are evaluated in order from their facts' values (a sum or difference inside a comparison exactly, only to choose the branch), and where the chosen case is one fact or a constant its value must equal the fact's, or the walk stops. A writable fact is a leaf, an input with the TaxInput fields it comes from or a fixed value with its basis; device rows are left out, and `/jobs/*/income` is shown as the W-2's box 1, because under the D-50 device it equals box 1 and its own formula is estimator machinery. A trace exists only for a complete amount: every node has a value, and an incomplete one stops the walk. `traceReturn` runs the scope guard first, like `computeReturn`, so a refused input gets no trace (AGENTS.md Never 8). The trace holds no document text (D-81): fact paths, values, and pointers into TaxInput by position. `TraceNode` is part of `packages/contracts`; labels and form lines are T-EXP-01's. The dictionary reader moved from `tools/audit/dictionary-graph.mjs` into `packages/engine/src/dictionary-graph.ts` so the Worker can run it; the tools file re-exports it, and the T-ENG-04 report regenerates byte for byte. | Architect | The `TraceNode` sketch in BLUEPRINT 6.9 (no `complete`, `label`, `formLine` or `upstreamDescription`; adds `fields`, `basis`, `amount`, `truncated`) |

## Architect decisions, 2026-11-18 (T-ENG-09)

| ID | Decision | Status | Replaces |
|---|---|---|---|
| D-107 | What is still missing is found from the contract, before the engine. A valid TaxInput leaves the engine no gap: the adapter writes every input of the closure from TaxInput or as a fixed value (D-96, D-102, `pnpm check:closure-inputs`), and every amount was complete for the 68 hand fixtures, the 300 T-ENG-04 households and the 4,970 T-ENG-05 households. So `EngineOutput.missing` lists the TaxInput fields that are absent, as JSON Pointers in the order the validator meets them, and an incomplete amount after a valid TaxInput stays a defect (`EngineError` INCOMPLETE, engine-cli exit 1), never a question for the user. `checkTaxInput` (`packages/contracts`) answers valid; incomplete, when the only errors are absent required fields (flagged `missing: true` on the `ValidationError`; the message text is never read); or invalid, when anything present is wrong, with every error listed, absent fields included. An unanswered field is absent; null is never a value. The two cross-checks (unique document ids, box 1b not over box 1a) also run on a partial input, so an incomplete input has nothing wrong in what it holds. Each condition in the schema now requires the field it tests, so neither applies while that field is absent: a missing `filingStatus` no longer asks for a spouse (the T-ENG-10 report's question), nor a missing `age65OrOlder` for the senior answer. What a complete TaxInput must satisfy is unchanged. `incompleteReturn(missing, info)` (`packages/engine/src/compute.ts`) gives the status "incomplete" with no amounts, refusals, notices or assumptions. The scope guard is not run on a partial input, because it is defined on a TaxInput; no amount is given either way (AGENTS.md Never 8), and T-ENG-07 may revisit the order. engine-cli prints the incomplete output with exit 0 and never loads the engine for it. | Architect | BLUEPRINT 6.6, "map the incomplete inputs back to TaxInput field names" (done at the contract instead); D-104's "until T-ENG-09" |

## Architect decisions, 2026-11-16

A-1 to A-12 are the items in `BLUEPRINT.md` section 17.

| ID | Decision | Status | Replaces | Would be proven wrong if |
|---|---|---|---|---|
| D-50 (A-1) | Each W-2 is fed as a job that ended 2026-12-31 (Option A). Vendored IRS files stay byte-identical. Replacing an upstream fact is allowed and expected: each replacement is recorded in `rules-patches.json` with its reason, a 2026 primary-source citation and a test. Every place where the estimator differs from a return is patched, refused, or shown to be conservative. There is no "zero patches" target. | Architect | D-12, D-13 | T-ENG-04 finds a divergence that a fact replacement cannot express, or more than about ten patches in the v1 scope |
| D-51 (A-2) | Our added rules (withholding, payments, refund, amount owed) are XML fact modules in an overlay. | Architect | D-14 open point | An overlay fact cannot express a needed computation |
| D-52 (A-3) | Overtime: patch `/jobs/*/deductibleOvertimeCompensation` to read the box 12 TT amount directly, once T-SCOPE-02 cites Schedule 1-A. The "total = 3 × TT" device is not used, because it puts an invented number into the trace. | Architect | | Schedule 1-A says the TT amount is not the deductible amount |
| D-53 (A-4) | Every writable input in the closure of `/totalTax` and `/totalOwed` (118 today) gets an explicit value from a reviewed table, `packages/engine/closure-inputs.json`. Each row gives the fact path, where the value comes from (a `TaxInput` field or a fixed value), and for fixed values the direction of error. A test fails when the closure contains an input that is not in the table. Fixed values include `/eitcQualifyingChildren` = 0 and both age-25 flags = false (this keeps an unverified credit out of the refund, and is disclosed under D-46), and `/wantsStandardDeduction` = true. | Architect | D-16 | |
| D-54 (A-5) | React, TypeScript (strict) and Vite. No component library. No external fonts, scripts or CDNs. | Architect | | |
| D-55 (A-6) | Intake tiers 0 (typed entry) and 1 (PDF text layer) only. | Architect | | |
| D-56 (A-7) | No model rewording. Explanations are templates over the trace (D-21 stands). | Architect; **replaced by D-70 and D-81** (templates stay the base) | | |
| D-57 (A-8) | Ship all 43 upstream modules byte-identical. No trimming. | Architect | | |
| D-58 (A-9) | Money is integer cents held as JavaScript safe integers. Decimal strings at the engine boundary are produced and parsed by string operations. No floating-point arithmetic on money anywhere, tests included. The spike's `parseFloat` comparison must not be copied. | Architect | D-19 | |
| D-59 (A-10) | Dependents: a checklist produces counts (D-17 stands). A second checklist, from the 2026 instructions, decides whether the user may use head of household. | Architect | | Users cannot answer the checklists reliably |
| D-60 (A-11) | Income ceiling. Refuse when AGI is above 200,000 (250,000 joint), or one person's W-2 box 5 total is above 200,000, or a W-2's box 6 exceeds 1.45% of its box 5 by more than rounding. These thresholds are [IRS CODE] values. They take effect only once the verifier cites the 2026 Form 8959 and Form 8960 instructions (T-SCOPE-05). | Architect | D-23 | The high-income rules get audited and tested |
| D-61 (A-12) | The engine runs in a Web Worker (D-18 stands). | Architect | | |
| D-62 | Every class C (conservative) item carries a cited argument, reviewed by the verifier, that ignoring it can only raise the tax or lower the refund. A result with a class C item applied is worded as a bound ("at most $X owed", "at least $Y refund"), never as "your result". | Architect | Refines D-07 | |
| D-63 | The result screen names the answers that were the user's own and that the app did not check (filing status, dependents, tips and overtime qualification, senior eligibility). | Architect | | |
| D-64 | Copy never suggests IRS backing. Wording: "built on public-domain code published by the IRS; not reviewed or endorsed by the IRS". The privacy claim is "this app sends nothing", with a recommendation to use a private window, because browser extensions are outside the app's control. | Architect | Refines D-22 | |
| D-65 | Expected values come only from IRS files (the scenario spreadsheet and the IRS test file) or from the verifier. Printed engine output is a regression snapshot and is labelled as one. The hand-worked figures in `RESEARCH/VERIFICATION_LOG.md` V-01 are provisional expected values until T-VER-01 replaces them. | Architect | Refines D-31 | |
| D-66 | Verifier independence. The verifier never opens `packages/**`, `docs/SPIKE/**`, `docs/RESEARCH/generated/**`, `docs/RESEARCH/IRS_ENGINE_NOTES.md` or `docs/ARCHITECT_REVIEW.md`. It never takes a number from `TAX_PRIMER.md` or `VERIFICATION_LOG.md`, because those numbers came from the rules under test. Every figure is cited to a primary source and the fixture quotes the sentence relied on. | Architect | Refines D-31 | |
| D-67 | Repository layout. This folder is the repository root, because the folder above it is the owner's Downloads folder. The handoff lives in `docs/`. `AGENTS.md` at the root is the one agents follow; `docs/AGENTS.md` is the original copy. Task cards are files in `docs/cards/`. | Architect | | |
| D-68 | The IRS scenario port (T-ENG-02) sets `/overrideDate` from each scenario's `DateRun` cell, exactly as the IRS test code does. This is the only exception to "always set `/overrideDate` to 2026-12-31" (AGENTS.md, Always 3). | Architect | | |

## Gates (replaces D-35 and the gate wording in blueprint section 14 and `START_HERE.md`)

| Gate | When | Measure | Pass | If it fails |
|---|---|---|---|---|
| G1, IRS baseline (T-ENG-02) | End of week 1 (2026-11-23) | The IRS's 86 scenarios through the unmodified rules in JavaScript. A "withholding" assertion is one whose fact is defined in `withholdingCalculations.xml`, `splitWithholdingCalculations.xml`, `w4.xml`, `pensionForms.xml`, `payPeriodCalculations.xml` or `pensionPayPeriodCalculations.xml`. Every other assertion is "return-level". Counted 2026-11-16: 957 live assertions, 522 return-level (22 of them `assertOffset`) and 435 withholding. | Every return-level assertion reproduces exactly, `assertOffset` ones included. Withholding assertions are reported but do not gate. | Find the first diverging fact and decide whether it is a port bug or a real difference between the JavaScript bundle and the IRS's values. An unexplained difference on an in-scope fact narrows scope. A TypeScript port of the rules is not a fallback within the schedule. |
| G1b, assumptions audit (T-ENG-04) | End of week 1 | Every fact in the closure of the v1 output amounts is classified: fine, handled by adapter, needs overlay, needs patch, or refused. | All classified; the number of patches is known. | A feature whose divergence cannot be patched is refused. |
| G-RT, runtime test (T-RT-01) | Week 1, two days at most | The criteria in D-82 | All five criteria met | v1 ships with no model (D-70) |
| G2, differential (T-VER-03) | End of week 2 (2026-11-30) | At least 5,000 households, stratified so each in-scope feature, bracket edge and phase-out region is hit at least 50 times. AGI, deductions, taxable income and credits compared exactly; tax compared after Tax Table normalisation. | Zero unexplained mismatch classes, and 100% of hand fixtures. | Each feature with an unresolved class is refused in v1. |
| G3, intake | End of week 3 (2026-12-07) | Every extracted value is shown for confirmation. Tier 1 accuracy on a holdout set made by a different seat from the one that wrote the parser. | Confirm screen complete; holdout result recorded. | Ship typed entry; tier 1 is best-effort or cut. |
| G4, real documents (T-LCH-04) | January 2027 | The owner's and volunteers' documents, on their own devices. | Refusal rate and extraction errors recorded. | Widen scope or fix parsers before the trial. |

## Plan (replaces blueprint section 15)

| Week | Goal |
|---|---|
| 1 (Nov 17 to 23) | Engine package with vendored rules and checks (T-ENG-01). IRS baseline (T-ENG-02, G1). Assumptions audit (T-ENG-04, G1b). Verifier starts hand fixtures, the independent tax function and the tax-content checks. Runtime test for the explain feature (T-RT-01, two days, gate G-RT), in a separate session. |
| 2 (Nov 24 to 30) | A thin slice, end to end and offline in a browser: contracts, closure-inputs table, adapter, overlay, scope guard, typed W-2 and 1099-INT entry, single and joint filers, standard deduction, withholding, refund, result and "why" screens. Differential harness (G2). |
| 3 (Dec 1 to 7) | Widen: head of household with its checklist, 1099-DIV, child credits, senior deduction, tips and overtime (if D-45 is lifted), PDF text layer and confirm screen, "compare with my return" (G3). |
| 4 (Dec 8 to 14) | Privacy hardening, accessibility, export, copy review. Code complete. The explain feature is built in weeks 3 and 4 only if G-RT and G2 have passed (D-70); it is never on the critical path. |
| January 2027 | Re-pull upstream; re-verify against final forms and instructions; all gates again; real documents (G4); Gemini review (D-48); preparer spot-check (D-47). |
| Late January or early February 2027 | Private trial. |

Cut order if behind: "compare with my return" (D-77) → PDF text layer → 1099-DIV capital gain distributions → tips and overtime → senior deduction → child credits. The explain feature is not in this list: it starts only after G2 and only if G-RT passed, so a slip simply means it does not start. Never cut: the scope guard, the confirm screen, G1, G2, the privacy tests.

## Product

| ID | Decision | Status | Why | Would be proven wrong if |
|---|---|---|---|---|
| D-01 | The product helps users with their tax return while keeping all personal data on their device; it is not a wrapper around a cloud model | Owner | Private information must stay on the device | n/a (constraint) |
| D-02 | No sign-in | Owner | Simplicity and privacy | n/a |
| D-03 | Core interaction is uploading documents; the app checks each one, explains how, what and why, and shows the final result | Owner | His description of the product | n/a |
| D-04 | Position as "understand and check your return", not "file your return" | Agreed | Matches the goal of feeling safe and confident; far smaller liability | Users only want filing |
| D-05 | Tax year 2026, federal only | Agreed | Filing season starts early 2027; states multiply the work | n/a |
| D-06 | v1 scope: W-2, 1099-INT, 1099-DIV, standard deduction, dependents with child credit, tips and overtime | Agreed; narrowed by D-44 (filing statuses), D-45 (tips and overtime) and D-46 (earned income credit) | Largest group of simple filers; the 2026 W-2 codes make tips and overtime unavoidable | A feature has an unresolved mismatch class at G2: refuse it |
| D-07 | Anything outside scope is named and refused or disclosed, never guessed (classes R, C, I, K) | Agreed; refined by D-62 | "Safe and confident" | Refusal rate in real use is so high the app is useless: widen scope, do not loosen the rule |
| D-08 | Web app first | Agreed (default the owner did not change) | No install, runs on phone and laptop, privacy is checkable | |

## Architecture

| ID | Decision | Status | Why | Evidence | Would be proven wrong if |
|---|---|---|---|---|---|
| D-10 | A deterministic engine computes every number; a model never does arithmetic or supplies tax law | Agreed | Models fail at return arithmetic | TaxCalcBench: under a third of returns correct [SOURCED] | n/a |
| D-11 | Use the IRS Fact Graph and the IRS's tax-year-2026 rule files as the engine, instead of writing rules | Agreed | Public domain, IRS-authored, 2026, runs in JavaScript | Seven hand-checked cases and one deliberate trap pass [VERIFIED, re-run 2026-11-16 on Node 24.22.1] | G1 or G1b fails in a way that narrowing scope cannot fix |
| D-12 | Keep upstream IRS files byte-identical; add an overlay; record any replaced fact in a patch list | Replaced by D-50 (byte-identical stands; "zero patches" dropped) | | | |
| D-13 | Feed each W-2 as an ended job (Option A) | Architect (D-50) | Zero rule changes for wages | Cases B, C, D, F, G [VERIFIED] | The assumptions audit finds date logic that breaks for a completed year |
| D-14 | Withholding, total payments, refund and amount owed are computed in our overlay | Architect (D-51) | Upstream `/totalPayments` excludes W-2 withholding | Fact description [VERIFIED] | n/a |
| D-15 | 1099-DIV mapping: ordinary = box 1a − box 1b; qualified = box 1b | Architect | Upstream adds the two | Case E [VERIFIED] | n/a |
| D-16 | The adapter writes explicit zeros for out-of-scope inputs and reports them | Replaced by D-53 | | | |
| D-17 | Dependents are captured by a checklist that produces counts | Architect (D-59) | Upstream takes counts only | Inventory [VERIFIED] | Users cannot answer the checklist reliably |
| D-18 | The engine runs in a Web Worker | Architect (D-61) | Dictionary load off the UI thread | 272 to 824 ms in Node [VERIFIED] | n/a |
| D-19 | Amounts are integer cents in our contracts | Architect (D-58) | Exactness | n/a | n/a |
| D-20 | The model is an optional enhancement; the app is complete without it | Replaced by D-40 | | | |
| D-21 | Explanations come from templates over the engine trace | Architect (D-56) | Deterministic, testable, no download | n/a | Users find template text unreadable |
| D-22 | No analytics, no third-party origins; privacy enforced by Content-Security-Policy and shown to the user | Agreed; wording refined by D-64 | The claim must be checkable | n/a | |
| D-23 | v1 income ceiling | Replaced by D-60 | | | |

## Process

| ID | Decision | Status | Why |
|---|---|---|---|
| D-30 | Opus 5.5 (extra high) is the architect; Codex implements Opus's plan; Sonnet 5.5 for occasional smaller tasks | Owner; the verifier is Sonnet 5.5 (D-79) | Context window and usage limits |
| D-31 | The implementer does not write its own answer key. Expected values come from IRS files or the verifier | Architect; see D-65, D-66, D-48 | One model writing code and tests repeats its own misreading |
| D-32 | Never edit an expected value to make a test pass | Agreed | Tests must mean something |
| D-33 | Read AGPL repos for ideas; never copy; run them only as separate programs | Agreed | Licence |
| D-34 | Skip Grok | Agreed (owner did not object) | The bottleneck is checking, not generating |
| D-35 | Three hard gates decide the plan | Replaced by the Gates section above | |

## Gate results

Each gate decision is recorded here with its numbers.

| Gate | Date | Numbers | Decision |
|---|---|---|---|
| G1, IRS baseline | 2026-11-17 | 522 of 522 return-level assertions reproduce exactly (500 assertEquals, 22 assertOffset); 435 of 435 withholding assertions; 12 of 12 plain asserts in the test bodies; 86 of 86 scenarios built; 0 sets rejected by the engine. Converter counts match the card. Rerun from a clean checkout with the network blocked; fixtures and report regenerate byte-identical. Report: `reports/T-ENG-02-results.md`. Port choices: D-92, D-93. | **Go.** The JavaScript bundle, driven by a faithful port of the IRS's own mapping, gives every value the IRS's own tests expect. Limits: these are the IRS estimator's scenarios, run at their mid-year DateRun dates with estimator inputs. Whether those formulas hold for a completed 2026 return is gate G1b (T-ENG-04). The IRS wrote both the rules and these expected values, so G1 is not an independent check of the law; that is the verifier's fixtures (G2). |
| G1b, assumptions audit | 2026-11-17 | All 741 facts in the closure of `/totalTax`, `/totalOwed` and `/totalRefund` classified (125 inputs, D-94): fine 224, handled by adapter 235, needs overlay 3, needs patch 2, refused 277. Patches: `/jobs/*/deductibleOvertimeCompensation` (D-52, T-ENG-13) and `/minimumStandardDeduction` (pending citation, T-ENG-16), plus at most one more if T-ENG-15 patches Schedule 8812 Part II-B. In 300 synthetic households every fact is complete, every job's income equals its box 1, and no amount fails to evaluate; every pinned input was also changed in 24 households to show which pins carry weight. Seven open checks assigned to T-SCOPE-01, -02, -03 and -05. Rerun from a clean checkout with the network blocked; the report regenerates byte-identical, and `test:irs` still passes 86 of 86. Report: `reports/T-ENG-04-audit.md`. | **Go.** Two certain patches and at most three, against D-50's limit of about ten. Every divergence found can be expressed as a fact replacement, a refusal or an adapter rule (D-95, D-96), so D-11 and D-50 stand. Limits: the 195 hand classifications (147 effective facts, 48 gates) are one reviewer's reading (D-91). "Refused" holds only once T-ENG-07 implements the refusals it relies on: D-44, D-60 with D-95, T-ENG-15, and the alternative minimum tax check. "Fine" says nothing about law figures; G2 checks those. |

## Superseded statements (kept so nobody re-litigates them)

| Earlier statement | Replaced by | Why |
|---|---|---|
| "Write the engine as IRS worksheets in code, one small function per form line" | D-11 | The IRS already published its rules |
| "Remove the estimator modules and rewire" (Prompt 1, Phase 2 in the legacy prompts file) | D-50 | The unmodified rules accept a W-2 as an ended job |
| "A one-time model download of roughly 0.5 to 1.5 GB" | D-73 | Gemma 4 E2B web builds are about 2 GB; the explain feature is capped at 1 GB |
| "No AI model in v1" (D-40) | D-70 | The owner wants an optional explain feature, behind a runtime test |
| "Check each runtime: MediaPipe, transformers.js, WebLLM" and the one-day vision spike in `RESEARCH/MODEL_RUNTIME.md` section 5 | D-70, `docs/cards/T-RT-01.md` | v1 tests only an explain-only text model, two days, no photo reading |
| "At least 99.9% dollar-exact agreement with PolicyEngine", then "99.9% agreement on 5,000 households" | G2 | PolicyEngine does not apply the Tax Table; 99.9% tolerates five unexplained errors |
| "Day-2 gate: at least 30 of 86 scenarios exact; if not, port the rules to TypeScript" | G1 | 435 of the 957 assertions are withholding outputs; a faithful port should reproduce every return-level one; a TypeScript port does not fit the schedule |
| "Goal for v1: zero patches" | D-50 | It pushes toward workarounds; the refundable child credit for three or more children already needs attention (`ARCHITECT_REVIEW.md` a.1) |
| "Write explicit zeros for every out-of-scope input" | D-53 | Some values are statements about the user or switch a credit on or off |
| "Refuse above 200,000 of total income" | D-60 | Additional Medicare Tax depends on box 5, not total income |
| "Compare with my return (v1.1)" | D-43 | Without it there is nothing to check |
| "All filing statuses" in v1 | D-44 | Married filing separately and surviving spouse are refused |
| "IRS ATS scenarios are filled-in sample returns" | `RESEARCH/FORM_1040_2026_LINES.md` | The one scenario read had blank computed lines |
| Dollar amounts as JSON numbers in the shared contract | D-58 | Cents |
| "The dependents array with age and months lived with filer feeds the engine" | D-59 | The engine takes counts |
| "Eight hand-checked returns" | D-11 evidence | Seven, plus one deliberate trap (E-naive) |
| "The row labelled `Scenario:` holds the scenario name used by the IRS test code" (`uat_scenarios_index.md`, pre-filled T-ENG-02 card) | `docs/cards/T-ENG-02.md` | The IRS test code matches the test name against the second row of the sheet |
