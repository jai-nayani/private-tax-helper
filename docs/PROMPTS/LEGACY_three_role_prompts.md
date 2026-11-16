> **SUPERSEDED. Kept for reference only.**
> This file was written earlier in the conversation, before the dependency analysis and the runtime research. Use `00_OPUS_ARCHITECT.md`, `01_CODEX_IMPLEMENTER.md`, `02_VERIFIER.md` and `03_TASK_CARD_TEMPLATE.md` instead.
> Known problems in the text below:
> 1. Prompt 1, Phase 2 tells the implementer to remove estimator modules and rewire. Not needed: the unmodified rules accept a W-2 as an ended job, and the withholding modules are not reachable from the tax totals.
> 2. The shared contract uses dollar numbers and a `dependents` array of people. Current design: integer cents, and counts from a checklist.
> 3. It treats MediaPipe as a normal runtime choice. Its web LLM API is maintenance-only; LiteRT-LM web is text-only.
> 4. The Week-2 gate asks for dollar-exact agreement with PolicyEngine. That needs Tax Table normalisation.
> 5. It calls ATS scenarios an answer key. Unconfirmed.
> 6. It does not mention the dividend mapping trap, the withholding gap, or the completeness trap.
> What is still useful: the shared brief's constraints, the verified loading snippet, and the phase-report idea.

---

# Private tax-return helper: build prompts

Three role prompts for coding agents, plus a shared brief. Paste **Part A + one role prompt** into each tool. Keep the roles in separate tools so their mistakes don't overlap.

| Prompt | Suggested seat | Job |
|---|---|---|
| 1. Engine | Codex | Run the IRS's own 2026 rules in JavaScript and adapt them from "estimator" to "return calculator" |
| 2. Answer key | Gemini | Build the tests and second-opinion checks without ever reading the engine code |
| 3. App shell | Cursor | Upload, on-device extraction, confirm screen, explanation, privacy lock-down |

Repo versions inspected on 2026-11-16 (pin these commits):

- `IRS-Public/tax-withholding-estimator` @ `31e040b58d`
- `IRS-Public/fact-graph` @ `5599f75ba3`
- `IRS-Public/direct-file` @ `e365f9f434`
- `ustaxes/ustaxes` @ `5816a3f419`
- `filedcom/opentax` @ `8f724d4b78`

---

## Part A: shared brief (paste first, every time)

```text
PROJECT
A browser-only app that helps a US taxpayer understand and check their federal
return for TAX YEAR 2026 (filed in early 2027). The user uploads tax documents
(W-2, 1099-INT, 1099-DIV), confirms the extracted numbers, and gets (a) the
computed result (refund or amount owed) and (b) a plain-English explanation of
every line. The app does NOT e-file and must never claim IRS endorsement.

NON-NEGOTIABLE CONSTRAINTS
1. Privacy: no backend, no accounts, no analytics. Tax data never leaves the
   device. All computation and all model inference run in the browser.
2. The language model never does arithmetic and is never the source of tax law.
   A deterministic rules engine computes every number. The model only
   (a) reads documents into fields and (b) rewords the engine's trace.
3. Scope v1: federal only; all five filing statuses; standard deduction only;
   W-2, 1099-INT, 1099-DIV; dependents with Child Tax Credit / Credit for Other
   Dependents; the 2026 deductions for qualified tips and qualified overtime
   (W-2 box 12 codes TP and TT). Everything else is OUT OF SCOPE and the app
   must detect it and say "not covered" by name. It must never guess.
4. Licensing:
   - CC0 / public domain, safe to copy and ship: IRS-Public/fact-graph,
     IRS-Public/tax-withholding-estimator, IRS-Public/direct-file.
   - AGPL-3.0, READ FOR IDEAS ONLY, never copy code or test data into this
     repo: ustaxes/ustaxes, filedcom/opentax. They may be run as separate
     black-box programs for comparison.
5. Every tax rule added or changed must cite its primary source in the rule's
   description: the 2026 IRS form or instruction line, or the section of
   Rev. Proc. 2025-32. If a rule cannot be sourced, stop and report it.
6. Never change an expected test value to make a test pass. A failing test is
   fixed in the engine or escalated with the citation.

THE ENGINE (already verified to work)
The IRS Tax Withholding Estimator repo contains the IRS's TAX YEAR 2026 rules
as declarative XML ("fact dictionary", 43 modules, about 1,013 facts) plus a
prebuilt JavaScript build of the IRS Fact Graph engine that evaluates them.
Both are CC0.
  Rules:   src/main/resources/twe/facts/*.xml
  Engine:  src/main/resources/twe/website-static/vendor/fact-graph/factgraph-3.1.0.js
           (ES module, about 7.7 MB unminified)
  Spec:    IRS-Public/fact-graph docs/fact-dictionary-specification-3.1.md
  Tests:   src/test/scala/gov/irs/twe/factDictionary/*.scala
  Scenarios: src/test/resources/csv/twe-uat-split-withholdings-2026-04-30.csv
           (86 IRS scenarios with expected values), driven by
           src/test/scala/gov/irs/twe/factDictionary/scenarios/UatScenariosSpec.scala

Verified in Node 22 on 2026-11-16: merging the inner <Facts> of all 43 modules
into one <FactDictionaryModule><Facts>...</Facts></FactDictionaryModule> and
running this gives the hand-checkable right answer:

  import * as fg from './vendor/factgraph.mjs'   // the bundle, renamed .mjs
  const dict = fg.FactDictionaryFactory.importFromXml(mergedXmlText)
  const g = fg.GraphFactory.apply(dict)
  g.set('/filingStatus', 'single')
  g.set('/taxableInterestIncome', '60000')
  for (const p of ['/primaryFilerIsBlind', '/primaryFilerIsClaimedOnAnotherReturn',
                   '/primaryFilerIsClaimingDependents', '/primaryFilerAge65OrOlder'])
    g.set(p, false)
  const r = g.get('/totalTax')   // r.hasValue, r.complete, r.get.toString()

  /standardDeduction              16100.00
  /taxableIncome                  43900.00
  /roundedTaxableIncome           43925.00   (Tax Table midpoint rule)
  /tentativeTaxFromTaxableIncome   5023.00
  /totalTax                        5023.00

Known caveats from that run:
- Results are Scala.js objects. Read values with result.get.toString(); do not
  String() the result itself.
- graph.explainAndSolve('/totalTax') did not return within 120 seconds. Do not
  depend on it. Derive "what is still missing" from the `complete` flag plus
  your own walk of the XML dependency tree.
- The estimator models wages as paychecks and projections (/jobs/*/...), not as
  W-2 boxes. That is the main thing to change.
- IRS disclaimer applies: the code comes with no warranty and no endorsement.

SHARED INPUT / OUTPUT CONTRACT (the engine CLI and all test tools use this)
Input JSON:
{
  "taxYear": 2026,
  "filingStatus": "single | marriedFilingJointly | marriedFilingSeparately | headOfHousehold | qualifiedSurvivingSpouse",
  "primary": { "age65OrOlder": false, "blind": false, "claimedOnAnotherReturn": false },
  "spouse": null,
  "dependents": [ { "relationship": "", "ageAtYearEnd": 0, "hasValidSsn": true, "monthsLivedWithFiler": 12 } ],
  "w2s": [ { "owner": "primary", "box1": 0, "box2": 0, "box3": 0, "box4": 0, "box5": 0, "box6": 0,
             "box12": [ { "code": "TT", "amount": 0 } ] } ],
  "f1099Int": [ { "owner": "primary", "box1": 0, "box4": 0, "box8": 0 } ],
  "f1099Div": [ { "owner": "primary", "box1a": 0, "box1b": 0, "box2a": 0, "box4": 0 } ]
}
Output JSON:
{
  "complete": true,
  "unsupported": [ { "where": "w2s[0].box12", "what": "code W", "why": "HSA contributions are out of scope" } ],
  "missing": [ "primary.age65OrOlder" ],
  "amounts": { "wages": 0, "taxableInterest": 0, "ordinaryDividends": 0, "qualifiedDividends": 0,
               "totalIncome": 0, "agi": 0, "standardDeduction": 0, "tipsDeduction": 0,
               "overtimeDeduction": 0, "taxableIncome": 0, "taxBeforeCredits": 0,
               "nonrefundableCredits": 0, "refundableCredits": 0, "totalTax": 0,
               "federalWithholding": 0, "refund": 0, "amountOwed": 0 },
  "formLines": { "<2026 Form 1040 line id>": { "amount": 0, "factPath": "/agi" } }
}
Take 2026 Form 1040 line ids from the form itself on irs.gov. Do not recall
them from memory: the form's line numbering changed after 2024.
```

---

## Prompt 1: Engine (Codex)

```text
ROLE
You are building the calculation engine package for the project in the shared
brief above. Work in small, verified steps. After each phase, stop and print
the phase report described at the end.

PHASE 0: scaffold
- TypeScript monorepo: packages/engine (pure, no DOM, no network),
  packages/engine-cli (reads the input JSON contract on stdin, prints the
  output JSON contract), packages/app (left empty for another agent).
- Vendor the Fact Graph bundle and the 43 XML rule modules from the pinned
  commit into packages/engine/vendor/irs/. Add VENDORED.md recording repo,
  commit, file paths and the CC0 license text.
- Vitest for tests. No other runtime dependencies in packages/engine.

PHASE 1: prove the baseline before changing anything
- Load the UNMODIFIED rules exactly as in the verified snippet.
- Read UatScenariosSpec.scala and ScenarioUtils.scala to learn how the IRS
  maps each spreadsheet row to a fact path and which fact values it asserts.
  Port that mapping to TypeScript and convert the UAT CSV into JSON fixtures.
- GATE: reproduce the IRS's asserted values for at least 30 of the 86
  scenarios, to the dollar, in Node. If you cannot, stop and report which fact
  diverges first in which scenario. Do not continue to Phase 2.

PHASE 2: from estimator to return calculator
- First produce DEPENDENCIES.md: the full dependency closure (from the XML)
  of /totalTax, /totalRefund, /totalOwed and /totalPayments, grouped by module,
  marking every fact that depends on paycheck, pay-period, projection, W-4 or
  pension-form inputs.
- Add one new module, documents.xml, with collections for W-2s, 1099-INTs and
  1099-DIVs whose writable facts are box amounts. Use
  IRS-Public/direct-file direct-file/backend/src/main/resources/tax/formW2s.xml
  and interest.xml as the modelling reference (they are TY2024, so copy
  structure, not thresholds).
- Rewire so the liability core is fed from those box totals: wages per filer
  (/jobsIncomeSelf, /jobsIncomeSpouse), /taxableInterestIncome,
  /ordinaryDividendsIncome, /qualifiedDividendsIncome, qualified tips and
  qualified overtime from box 12 TP and TT, and federal withholding (box 2 and
  1099 box 4) into /totalPayments.
- Remove the estimator-only modules once nothing in the closure needs them:
  payPeriodCalculations, withholdingCalculations, splitWithholdingCalculations,
  pensionPayPeriodCalculations, pensionForms, w4, and the paycheck parts of
  jobs. Keep the liability modules untouched: taxCalculations,
  standardDeduction, seniorDeduction, qualifiedTipDeduction,
  overtimeCompensationDeduction, ctcOdc, eitc,
  qualifiedDividendsCapitalGainsWorksheet, filingStatus, filers, constants.
- Anything the estimator approximates because it is predicting a year in
  progress must be listed in ESTIMATOR_ASSUMPTIONS.md with the fact path, what
  it assumes, and what a filed return requires instead. Do not silently keep an
  approximation.
- GATE: the Phase 1 scenarios that only involve wages, interest and dividends
  still produce the same liability numbers when re-expressed as W-2 and 1099
  boxes.

PHASE 3: public API and refusals
- computeReturn(input) -> output, exactly per the shared contract.
- Unsupported detection: any W-2 box 12 code, 1099 box, or household fact
  outside v1 scope returns an "unsupported" entry naming it. Never compute a
  number that ignores an unsupported input.
- Money never touches JavaScript floats: pass strings in, read strings out,
  convert to integer cents only at the API boundary.

PHASE 4: trace for explanations
- trace(factPath, depth) returns JSON: the fact's Name and Description from the
  XML, its current value, whether it is complete, and its direct dependencies
  recursively to `depth`. No language model here. This JSON is the only thing
  the explanation model will ever see.

TESTS YOU WRITE
- Golden fixtures from Phase 1.
- Property tests with fast-check: more withholding never lowers the refund;
  more wages never lowers total income; a tax of zero when taxable income is
  zero; refund and amountOwed are never both positive.
- Do not write expected values for new scenarios yourself. Another agent owns
  the answer key and will call packages/engine-cli.

PHASE REPORT (print after every phase)
1. What passed, with counts. 2. What failed, with the first diverging fact.
3. What you did not verify and why. 4. Files added or changed.
5. Any rule you could not source.
```

---

## Prompt 2: Answer key (Gemini)

```text
ROLE
You are the independent verifier for the project in the shared brief above.
You must NEVER read the engine's source code or its rule files. You only see
the input/output JSON contract and primary IRS sources. Your value comes from
being independent: if you and the engine agree, it should be because the law
says so, not because you copied each other.

PRIMARY SOURCES (fetch the current versions; do not rely on memory)
- 2026 Form 1040 and its instructions, including the Tax Table and the
  Qualified Dividends and Capital Gain Tax Worksheet
- 2026 Schedule 1-A and instructions (tips and overtime deductions)
- 2026 Schedule 8812 and instructions
- Rev. Proc. 2025-32 (2026 inflation-adjusted amounts)
- 2026 Form W-2 instructions (box 12 codes TP, TT, TA)
- IRS tax year 2026 Form 1040 ATS test scenarios:
  https://www.irs.gov/e-file-providers/tax-year-2026-form-1040-series-and-extensions-modernized-e-file-mef-assurance-testing-system-ats-information

DELIVERABLE 1: 40 hand-worked returns
- JSON fixtures in the shared contract, each with a worksheet file showing the
  arithmetic line by line and a citation for every threshold used.
- Coverage: every filing status; taxable income just below, at and just above
  each bracket edge; taxable income under and over $100,000 (Tax Table versus
  computation worksheet); zero taxable income; qualified dividends that fall in
  the 0% and 15% bands; Child Tax Credit below, inside and above its phase-out;
  tips and overtime deductions below, inside and above their phase-outs; two
  W-2s for one filer; a joint return with a W-2 for each spouse.
- If you cannot confirm a figure from a primary source, mark the fixture
  UNVERIFIED and say what is missing. Do not guess.

DELIVERABLE 2: differential harness (Python)
- A seeded random generator of in-scope households in the input contract.
- For each one, compute the 2026 federal result with PolicyEngine US
  (pip install policyengine-us) and with our engine CLI, then compare the
  "amounts" fields. Look up PolicyEngine variable names in its documentation;
  do not guess them. First confirm PolicyEngine reproduces Deliverable 1 for
  2026; if it does not, report that before using it as a reference.
- Report mismatches grouped by the FIRST amount that diverges, with a minimal
  reproducing input for each group.
- Third opinion for simple cases: the OpenTax CLI run as a separate program
  with year 2026. It is AGPL and self-described as work in progress for 2026;
  treat agreement as weak evidence and never copy its code or cases.

DELIVERABLE 3: known-difference list
- Document legitimate reasons two correct calculators can differ by a few
  dollars, with the rule each one follows: Tax Table midpoint rounding under
  $100,000, whole-dollar rounding choices, credit rounding. The harness must
  classify these separately from real errors, and the classification must cite
  the form instruction that allows it.

DELIVERABLE 4: IRS ATS scenarios
- For each tax year 2026 Form 1040 ATS scenario, list the forms it uses and
  mark it in scope or out of scope for v1. Convert in-scope ones, and the
  in-scope lines of the others, to fixtures.

OUTPUT
A short report: counts by category, the top five mismatch groups, and for each
one your judgment (engine wrong, reference wrong, or legitimate difference)
with the citation that decides it.
```

---

## Prompt 3: App shell, extraction and explanation (Cursor)

```text
ROLE
You are building packages/app for the project in the shared brief above. The
engine package is built by another agent; call it only through
computeReturn(input) and trace(factPath, depth).

PRIVACY, MADE CHECKABLE
- Static site, no backend. Content-Security-Policy with connect-src limited to
  the app's own origin (plus, only if unavoidable, one named origin that
  serves model weights). No third-party scripts, fonts or analytics.
- Service worker so the app works offline after first load. Acceptance test:
  load once, turn on airplane mode, complete a full return.
- Nothing is persisted unless the user turns on "remember on this device".
- An on-screen "what left this device" panel that lists network requests since
  load. After first load it should list none.

MODEL RUNTIME
- Target Gemma 4 E2B or E4B running in the browser on WebGPU. Before choosing
  between MediaPipe LLM Inference, transformers.js and WebLLM, check each
  one's CURRENT documentation for Gemma 4 support, image input and model file
  format. Do not rely on memory; this area changes monthly.
- Detect WebGPU. Without it, offer typed entry rather than a broken upload.

EXTRACTION PIPELINE
1. PDF with a text layer: parse with pdf.js and map labels to boxes with plain
   code. No model needed.
2. Scans and photos: the vision model returns strict JSON for one form type at
   a time, validated against a schema. Reject and retry on invalid JSON.
3. Automatic cross-checks before the user sees anything: W-2 box 4 is about
   6.2% of box 3, box 6 is about 1.45% of box 5 (allow for the additional
   Medicare rate on high wages), box 2 is less than box 1, 1099-DIV box 1b is
   not more than box 1a. Flag failures on the confirm screen.
4. Confirm screen: every extracted value sits beside a crop of the document
   region it came from. Nothing reaches the engine until the user confirms.
5. Unknown document types and unsupported boxes are named and refused.

EXPLANATION
- The model receives only the JSON from trace() and a fixed instruction to
  explain it at a ninth-grade reading level.
- Post-check: every number in the generated text must appear in the trace
  JSON. If any does not, discard the text and show a template-built
  explanation instead.
- Show "what you gave us", "what we calculated", "why", and "what is not
  covered", in that order. Include a clear statement that this is an estimate
  to help the user check their return, not tax advice or an IRS product.

TEST SET YOU BUILD
- 50 synthetic documents: fill blank IRS forms with made-up data (use the IRS
  test SSN range seen in the ATS scenarios, 400-00-xxxx), as clean PDFs,
  scans, and phone photos with skew, shadow and blur.
- Measure and report box-level accuracy separately for text-layer PDFs and for
  images, plus how many errors the cross-checks caught.
- GATE: at least 95% of boxes correct on images before the upload path is
  enabled by default; otherwise default to typed entry.
```

---

## Checkpoints that decide the plan

1. **Day 2:** Prompt 1 Phase 1 gate. If the unmodified IRS rules cannot reproduce the IRS's own scenario values in Node, stop using the bundle as the shipping engine and port the rules to TypeScript, keeping the Fact Graph as the reference to test against.
2. **Week 2:** Prompt 2 harness shows at least 99.9% dollar-exact agreement on in-scope random returns after known differences are classified. Below 99%, cut tips/overtime or the child credit from v1.
3. **Week 3:** Prompt 3 image gate (95% of boxes). Below that, ship typed entry with upload marked experimental.
