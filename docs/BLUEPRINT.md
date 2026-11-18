# Blueprint: private tax-return helper

> **Updated 2026-11-16: read `DECISIONS.md` first.** This blueprint is the original proposal. These parts are replaced: section 6.1 step 4 "zero patches" and section 6.4's 3× overtime device (D-50, D-52); section 6.6 "explicit zeros" (D-53); sections 8 and 10 on OCR and models (no OCR or photo reading in v1, D-55; the model is an explain-only text model of at most 1 GB behind a runtime test, D-70 to D-76); section 9 E1 is optional with the guards in D-81; section 12 screen 11 "v1.1" (D-43); section 14 gate thresholds and section 15 milestones (Gates and Plan in `DECISIONS.md`); section 17 (decided: D-50 to D-61); section 7 data contracts (now `packages/contracts`, D-100). Section 7's `FilingStatus` still lists five values because the engine accepts five; v1 refuses two of them (D-44).

Version 1 of the blueprint, written 2026-11-16 by Claude (Fable 5.2) for the architect who takes over. It is a proposal backed by a working spike, not a finished architecture. Where a choice is still open it says so and gives a recommendation. The architect may overrule anything here except the owner's hard constraints in section 2.

Labels used throughout: **[VERIFIED]** run or read today; **[SOURCED]** from a cited page; **[ASSUMED]** from general knowledge, must be checked; **[OPEN]** undecided.

Contents: 1 Product · 2 Hard constraints and principles · 3 System overview · 4 Stack · 5 Repository layout · 6 Engine · 7 Data contracts · 8 Document intake · 9 Explanation · 10 Model runtime · 11 Privacy and security · 12 Screens · 13 Legal posture · 14 Testing · 15 Milestones · 16 Roadmap · 17 Decisions left to the architect

---

## 1. Product

**Problem.** People filing a US federal return do not know whether the number their software or preparer produced is right, or why it is what it is. Asking a cloud chatbot means handing over a W-2 with a Social Security number.

**Promise.** Upload your tax documents; nothing leaves your device; see your expected refund or amount owed and a plain-language reason for every line, so you can file feeling safe and confident.

**User.** A US individual with a simple 2026 return: wage income, some bank interest or dividends, maybe children, maybe tips or overtime. Not self-employed, not itemizing.

**What it is not.** It does not file. It is not tax advice. It is not an IRS product. It does not need an account.

**Positioning.** "Understand and check your return", not "do your taxes". This matches the owner's goal and keeps the liability surface small.

**Existing alternatives.**
- UsTaxes: free, open source, in-browser, no AI, covers through tax year 2025, typed entry. [VERIFIED]
- OpenTax (Filed): AI-built engine as a CLI for agents; 2026 partial. [VERIFIED]
- Commercial filing software: files for you, cloud based.
- **Difference here:** document upload read on the device, a line-by-line explanation, 2026 rules from the IRS's own published code, and a privacy claim the user can check for themselves.

**Success for v1.** A person with one or two W-2s and a 1099-INT gets, in under five minutes and with no network traffic after first load, a result that matches a correctly prepared return to the dollar, and can say in their own words why.

---

## 2. Hard constraints and principles

### Owner's hard constraints (not negotiable)

1. Personal tax information never leaves the user's device. No wrapper around a cloud model.
2. No sign-in.
3. An upload button for tax documents; the app checks each uploaded document.
4. The app explains how, what and why, and shows the final result.
5. Any language model used is a small open model running locally (Gemma was named; smaller is acceptable).
6. The rules reflect the latest tax year.
7. Timeline: about one month of solo part-time work, with AI coding agents.

### Design principles (recommended; each follows from evidence)

| # | Principle | Why |
|---|---|---|
| P1 | **A deterministic rules engine computes every number. A language model never does arithmetic and is never the source of tax law.** | Frontier models got under a third of test returns right with all inputs given (TaxCalcBench). [SOURCED] |
| P2 | **Use the IRS's own published 2026 rules, unmodified, and add to them rather than edit them.** | They exist, are public domain, run in JavaScript, and passed eight hand-checked cases. [VERIFIED] |
| P3 | **Never guess. Anything outside scope is detected and named.** Two classes: *refuse* when ignoring it could understate tax or change it unpredictably; *conservative with notice* when ignoring it can only overstate tax. | "Safe and confident" is the product. A silently wrong number destroys it. |
| P4 | **The app is complete without any model.** Models are optional enhancements. | Model download is 2 GB or more; the calculation needs under 1 MB. [SOURCED]/[VERIFIED] |
| P5 | **Every number shown can be traced to inputs and a cited rule.** | This is the "why", and it is what makes errors findable. |
| P6 | **The user confirms every extracted value before it is used.** | Extraction will make mistakes; the user is the final check. |
| P7 | **The privacy claim is enforced by the browser and visible to the user.** | A policy page is a promise; a Content-Security-Policy and a network log are proof. |
| P8 | **The party that writes the code does not write its own answer key.** | One model writing both repeats the same misreading in both. |
| P9 | **Expected values in tests are never edited to make a test pass.** | Otherwise the tests measure nothing. |
| P10 | **Money is integer cents in our code and decimal strings at the engine boundary. Never floats.** | Tax results must be exact. |

---

## 3. System overview

```
 ┌──────────────────────────── user's browser (one origin, no backend) ────────────────────────────┐
 │                                                                                                  │
 │  Upload / typed entry                                                                            │
 │        │                                                                                         │
 │        ▼                                                                                         │
 │  INTAKE ── classify document ── extract boxes ── cross-check ──▶ CONFIRM SCREEN (user approves)  │
 │   tier 1: PDF text layer (plain code)                                   │                        │
 │   tier 2: OCR (optional)                                                ▼                        │
 │   tier 3: vision model (optional, 2 GB+)                         TaxInput (JSON, cents)          │
 │                                                                         │                        │
 │  HOUSEHOLD QUESTIONS (filing status, age, dependents checklist) ────────┤                        │
 │                                                                         ▼                        │
 │                                              ┌───────── Web Worker ───────────────┐              │
 │                                              │ SCOPE GUARD: refuse / conservative │              │
 │                                              │ ADAPTER: TaxInput → fact writes    │              │
 │                                              │ IRS FACT GRAPH + 2026 rules (CC0)  │              │
 │                                              │ OVERLAY: withholding, refund, owed │              │
 │                                              │ TRACE builder                      │              │
 │                                              └───────────────┬────────────────────┘              │
 │                                                              ▼                                   │
 │                                         EngineOutput + Trace (JSON)                              │
 │                                                              │                                   │
 │                         EXPLAIN: templates (always) ── optional local model rewording            │
 │                                                              │                                   │
 │                                   RESULT · WHY · NOT COVERED · EXPORT (print to PDF locally)     │
 │                                                                                                  │
 │  Storage: memory only by default.  Network: none after first load (enforced by CSP).             │
 └──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

Offline tooling, never shipped: fixture converters, the differential test harness (Python, PolicyEngine), synthetic document generator, the fact inventory tool.

---

## 4. Stack (recommended, [OPEN] for the architect)

| Concern | Recommendation | Alternatives | Note |
|---|---|---|---|
| Language | TypeScript, strict mode | none | |
| Build | Vite | esbuild alone | Static output only |
| UI | React or Preact | Svelte, Lit, no framework | Pick what the implementing agent is strongest in; the UI is small |
| Engine host | Dedicated Web Worker | main thread | Keeps the 0.8 s dictionary load off the UI thread |
| PDF text | pdf.js | none | Tier 1 extraction |
| OCR (optional) | to be chosen in the runtime spike | | Tier 2 |
| Model (optional) | Transformers.js with Gemma 4 E2B for vision; a small text model for rewording | LiteRT-LM web (text only today), MediaPipe (frozen) | See section 10 and `RESEARCH/MODEL_RUNTIME.md` |
| Unit tests | Vitest + fast-check | Jest | |
| End-to-end | Playwright, including a test that fails on any network request after load | Cypress | |
| Differential tests | Python + PolicyEngine US, outside the app | | |
| Package manager | pnpm workspaces | npm | |
| Offline | Hand-written service worker, cache-first for app shell and engine | Workbox | Keep it small and auditable |
| Hosting | Any static host that lets you set response headers | | CSP and, if multi-threaded WebAssembly is used, cross-origin isolation headers [ASSUMED] |
| Runtime dependencies in the engine package | **zero** beyond the vendored IRS bundle | | Auditability |

---

## 5. Repository layout (proposed)

```
/
├─ AGENTS.md                      standing rules for every coding agent
├─ README.md
├─ docs/                          this handoff folder moves here
├─ packages/
│  ├─ contracts/                  TypeScript types + JSON Schemas for TaxInput, EngineOutput, Trace, documents
│  ├─ engine/
│  │  ├─ vendor/irs/              byte-identical IRS bundle and 43 rule modules + SHA256SUMS + VENDORED.md
│  │  ├─ rules-overlay/           our added rule modules (return-level facts)
│  │  ├─ rules-patches.json       list of replaced upstream facts; target: empty in v1
│  │  ├─ src/build-dictionary.ts  merge upstream + overlay, apply patches, verify hashes
│  │  ├─ src/adapter.ts           TaxInput → fact writes
│  │  ├─ src/scope-guard.ts       refuse / conservative rules
│  │  ├─ src/compute.ts           computeReturn()
│  │  ├─ src/trace.ts             trace()
│  │  ├─ src/tax-table.ts         independent Tax Table function used only by tests
│  │  └─ src/worker.ts            Web Worker entry
│  ├─ engine-cli/                 stdin TaxInput JSON → stdout EngineOutput JSON (for the test harness)
│  ├─ intake/                     document classifiers, per-form parsers, cross-checks
│  ├─ explain/                    labels, templates, number guard, optional model rewording
│  └─ app/                        UI, service worker, CSP headers config
├─ tools/                         fact_inventory.py, UAT converter, synthetic document generator
└─ tests/
   ├─ fixtures/irs-uat/           86 IRS scenarios as JSON (generated, CC0)
   ├─ fixtures/hand/              hand-worked returns with worksheets and citations (written by the verifier)
   ├─ differential/               Python harness against PolicyEngine and the OpenTax CLI
   └─ documents/                  synthetic W-2 and 1099 PDFs and photos
```

---

## 6. Engine

Read `RESEARCH/IRS_ENGINE_NOTES.md` first. This section is the design that follows from it.

### 6.1 Dictionary build

1. Verify every file in `vendor/irs/` against `SHA256SUMS`. Fail the build on mismatch.
2. Merge the 43 upstream modules exactly as the IRS does (concatenate the contents of each `<Facts>`).
3. Append overlay modules.
4. Apply `rules-patches.json`: for each entry `{path, reason, citation, replacement}`, remove the upstream fact with that path and insert the replacement. **Goal for v1: zero patches.**
5. Emit `dictionary.xml` and a `dictionary.meta.json` (upstream commit, hashes, overlay facts, patches, build time).
6. Optional later: drop upstream modules outside the closure (`withholdingCalculations`, `splitWithholdingCalculations`, `w4`, `pensionForms`) to shrink the file. Not needed: the whole thing is 77 KB gzipped. [VERIFIED]

### 6.2 Two ways to adapt the estimator, and the recommendation

| | Option A: feed the unmodified rules | Option B: cut at `/jobs/*/income` |
|---|---|---|
| How | Each W-2 becomes a job that ended on 2026-12-31 with `yearToDateIncome` = box 1; `/overrideDate` = 2026-12-31 | Patch `/jobs/*/income` to read a new writable `box1Wages`; drop pay-period modules |
| Rule changes | none | 1 to 3 patched facts |
| Evidence | Works on cases B, C, D, F, G [VERIFIED] | Not tried |
| IRS tests still apply to the shipped rules | Yes, all of them | Only those not touching patched facts |
| Risk | Depends on estimator date logic we must pin; carries unused facts | Cleaner model; diverges from upstream |

**Recommendation: Option A for v1.** Move to B only if the Day-2 gate or the assumptions audit shows A is fragile. [OPEN]

### 6.3 Input mapping (Option A)

Global, always: `/overrideDate` = `2026-12-31`.

| TaxInput field | Fact write | Status |
|---|---|---|
| `filingStatus` | `/filingStatus` (same five strings) | VERIFIED |
| `primary.age65OrOlder`, `.blind`, `.claimedOnAnotherReturn` | `/primaryFilerAge65OrOlder`, `/primaryFilerIsBlind`, `/primaryFilerIsClaimedOnAnotherReturn` | VERIFIED |
| `spouse.*` (joint only) | `/secondaryFilerAge65OrOlder`, `/secondaryFilerIsBlind`, `/secondaryFilerIsClaimedOnAnotherReturn` | VERIFIED |
| any dependents claimed | `/primaryFilerIsClaimingDependents` | VERIFIED |
| count of children qualifying for the Child Tax Credit | `/ctcEligibleDependents` (Int) | VERIFIED |
| count of other dependents | `/odcEligibleDependents` (Int) | VERIFIED |
| senior deduction, when 65+ and the user confirms eligibility | `/primaryTaxpayerElectsForSeniorDeduction`, `/secondaryTaxpayerElectsForSeniorDeduction` | VERIFIED (case G) |
| each W-2 | `addToCollection('/jobs', uuid)`; `filerAssignment` = `self` or `spouse`; `writableStartDate` = 2026-01-01; `writableEndDate` = 2026-12-31; `yearToDateIncome` = box 1 | VERIFIED |
| W-2 qualified tips | `/jobs/#id/qualifiedTipIncome`, `/jobs/#id/eligibleForNoTaxOnTips` = true | Engine VERIFIED (case D); derivation from box 12 TP and box 14b ASSUMED |
| W-2 qualified overtime (box 12 TT) | Until patched: `overtimeCompensationTotal` = 3 × TT, `overtimeCompensationRate` = `onePointFive`, `eligibleForNoTaxOnOvertime` = true | Engine VERIFIED (case F); the 3× device is a workaround, see 6.4 |
| Σ 1099-INT box 1 + box 3 | `/taxableInterestIncome` | Box 1 VERIFIED (case A); adding box 3 ASSUMED |
| Σ 1099-INT box 8, Σ 1099-DIV box 12 | `/taxExemptInterestIncome` | ASSUMED |
| Σ 1099-DIV box 1b | `/qualifiedDividendsIncome` | VERIFIED (case E-correct) |
| Σ 1099-DIV (box 1a − box 1b) | `/ordinaryDividendsIncome` | **VERIFIED trap**: never write box 1a here |
| Σ 1099-DIV box 2a (if supported) | `/longTermCapitalGainsIncome` | ASSUMED, untested |
| every other writable in the closure | explicit zero or false, so `complete` is meaningful | Design decision, see 6.6 |
| W-2 box 2, 1099 box 4 | **not written to the upstream rules**; consumed by the overlay | VERIFIED gap |

### 6.4 Overlay (our added rules)

New facts, in a module of our own, each with a description that cites the 2026 form line:

| Fact | Definition |
|---|---|
| `/return/federalWithholdingW2` | sum of W-2 box 2 |
| `/return/federalWithholding1099` | sum of 1099-INT box 4 and 1099-DIV box 4 |
| `/return/totalWithholding` | sum of the two (line 25d) |
| `/return/totalPayments` | `/return/totalWithholding` + `/totalPayments` (line 33). Upstream `/totalPayments` already holds estimated payments and refundable credits. |
| `/return/overpayment` | greater of 0 and `/return/totalPayments` − `/totalTax` (line 34) |
| `/return/amountOwed` | greater of 0 and `/totalTax` − `/return/totalPayments` (line 37) |

Whether these are XML facts or plain TypeScript after reading upstream values is [OPEN]. XML keeps one trace mechanism; TypeScript is quicker. Recommended: XML, so the explanation of "why this refund" uses the same machinery as everything else.

Candidate patch, only if the 3× overtime device is judged too hacky: replace `/jobs/*/deductibleOvertimeCompensation` so it reads a new writable `/jobs/*/qualifiedOvertimeFromW2`. Record it in `rules-patches.json` with the Schedule 1-A citation.

### 6.5 Public API

```ts
computeReturn(input: TaxInput): EngineOutput          // pure; no I/O
trace(input: TaxInput, factPath: string, depth = 3): TraceNode
explainableFacts(): FactMeta[]                          // facts the UI may show, with labels and form lines
engineInfo(): { upstreamCommit: string; rulesHash: string; taxYear: 2026; patches: Patch[]; overlay: string[] }
```

Runs in a Worker. The Worker loads the dictionary once (about 0.8 s in Node [VERIFIED]; phone timing unknown) and builds a fresh graph per computation (tens of milliseconds [VERIFIED]).

### 6.6 Completeness and "what is still missing"

- Upstream placeholders make totals report `complete = false` even when a value exists. [VERIFIED]
- The adapter writes an explicit value for all 114 inputs in the `/totalTax` closure (118 counting the payment side; list: `RESEARCH/generated/liability_inputs.md`). In-scope ones come from `TaxInput`; out-of-scope ones are written as zero or false.
- After that, `complete = false` on a total means a real gap. Map the incomplete inputs back to `TaxInput` field names for the UI.
- Every out-of-scope zero is recorded in `EngineOutput.assumedZero[]` and shown to the user under "What we assumed you don't have".
- Do not call `explainAndSolve` (it hung). [VERIFIED]

### 6.7 Scope guard

Runs before the engine. Pure function `guard(input) → { refusals[], notices[] }`. Rules are data (`scope-rules.json`) so they can be reviewed without reading code. The full tables are in `SCOPE.md`. If `refusals` is non-empty the engine is not run and the UI shows the "not covered" screen naming each item.

### 6.8 Rounding and the Tax Table

- The IRS rules already apply the Tax Table midpoint for taxable income under $100,000 (`/roundedTaxableIncome`). [VERIFIED]
- A filed return may round every amount to whole dollars or none. How the upstream rules round intermediate lines was not audited. [OPEN] Task T-ENG-05.
- Tests carry their own independent Tax Table function (`tax-table.ts`), written by the verifier from the form instructions, so the engine is not checked against itself.
- When comparing with PolicyEngine, expect differences of a few dollars below $100,000 of taxable income (measured: $3 to $6). [VERIFIED]

### 6.9 Trace

`trace()` walks dependencies using our own parse of the dictionary XML (the same parse as `tools/fact_inventory.py`: relative paths, collection aliases, `Day` sub-paths) and reads each value from the graph.

```ts
interface TraceNode {
  path: string                 // '/taxableIncome'
  kind: 'input' | 'derived' | 'constant'
  value: string | null         // decimal string, boolean, enum, or null
  complete: boolean
  label?: string               // from our curated label file, plain language
  formLine?: string            // 2026 Form 1040 or schedule line, from our curated file, never from upstream text
  upstreamDescription?: string // the IRS developer description, for debugging only
  operation?: string           // 'Subtract', 'Switch', 'Add', ... top-level operator of the formula
  children: TraceNode[]
}
```

Upstream descriptions are written for developers and cite outdated line numbers. User-facing labels and line references live in `explain/labels.en.json`, curated by hand for the roughly 40 facts a v1 user can see.

### 6.10 Yearly update procedure

1. Pull the new upstream commit; regenerate hashes.
2. Run `tools/fact_inventory.py`; diff `tax_year_tagged_facts.md` against last year.
3. Re-verify every constant in that diff against the new revenue procedure.
4. Update overlay, labels and form-line map from the new forms.
5. Rebuild fixtures; run all gates.
6. The app refuses to run for a tax year the bundled rules do not declare (`/taxYear`).

Also re-pull upstream in January 2027 before launch: the IRS repo is actively maintained and final 2026 forms are typically released around the turn of the year. [ASSUMED]

---

## 7. Data contracts

All amounts are **integer cents**. (The earlier prompts file, now `PROMPTS/LEGACY_three_role_prompts.md`, used dollar numbers; this supersedes it.)

```ts
type Cents = number
type FilingStatus = 'single' | 'marriedFilingJointly' | 'marriedFilingSeparately' | 'headOfHousehold' | 'qualifiedSurvivingSpouse'
type Owner = 'primary' | 'spouse'

interface TaxInput {
  schemaVersion: 1
  taxYear: 2026
  filingStatus: FilingStatus
  primary: Filer
  spouse?: Filer                       // required when filing jointly
  dependents: DependentsAttestation
  w2s: W2[]
  f1099Int: F1099Int[]
  f1099Div: F1099Div[]
  estimatedTaxPaid?: Cents             // only if that input is in scope
}

interface Filer { age65OrOlder: boolean; blind: boolean; claimedOnAnotherReturn: boolean; hasValidSsn: boolean; seniorDeductionEligible?: boolean }

interface DependentsAttestation {      // counts the user attested through the checklist in section 12
  childTaxCreditChildren: number
  otherDependents: number
}

interface W2 {
  id: string; owner: Owner; employerName?: string
  box1Wages: Cents; box2FederalWithheld: Cents
  box3SsWages?: Cents; box4SsWithheld?: Cents; box5MedicareWages?: Cents; box6MedicareWithheld?: Cents
  box7SsTips?: Cents; box8AllocatedTips?: Cents; box10DependentCare?: Cents; box11Nonqualified?: Cents
  box12: { code: string; amount: Cents }[]
  box13: { statutoryEmployee: boolean; retirementPlan: boolean; thirdPartySickPay: boolean }
  box14b?: string                      // tipped occupation code, new in 2026
  tipsQualify?: boolean; overtimeQualifies?: boolean   // user confirmations
  provenance: Provenance
}

interface F1099Int { id: string; owner: Owner | 'joint'; payerName?: string
  box1Interest: Cents; box2EarlyWithdrawalPenalty?: Cents; box3TreasuryInterest?: Cents; box4FederalWithheld?: Cents
  box6ForeignTax?: Cents; box8TaxExemptInterest?: Cents; box9PrivateActivityBond?: Cents
  box10MarketDiscount?: Cents; box11BondPremium?: Cents; box12?: Cents; box13?: Cents
  provenance: Provenance }

interface F1099Div { id: string; owner: Owner | 'joint'; payerName?: string
  box1aOrdinary: Cents; box1bQualified: Cents; box2aCapGainDistributions?: Cents
  box2b?: Cents; box2c?: Cents; box2d?: Cents; box3Nondividend?: Cents; box4FederalWithheld?: Cents
  box5Section199A?: Cents; box7ForeignTax?: Cents; box9CashLiquidation?: Cents; box10NoncashLiquidation?: Cents
  box12ExemptInterestDividends?: Cents; box13PrivateActivityBond?: Cents
  provenance: Provenance }

interface Provenance {
  source: 'typed' | 'pdf-text' | 'ocr' | 'vision-model'
  fields: Record<string, { confidence?: number; page?: number; bbox?: [number, number, number, number]; confirmedByUser: boolean }>
}

interface EngineOutput {
  schemaVersion: 1
  status: 'ok' | 'refused' | 'incomplete'
  refusals: Finding[]                  // class R items; engine not run when non-empty
  notices: Finding[]                   // class C items and cross-check warnings
  missing: string[]                    // TaxInput field paths still needed
  assumedZero: string[]                // out-of-scope inputs written as zero, in plain language keys
  amounts?: {
    wages: Cents; taxableInterest: Cents; taxExemptInterest: Cents; ordinaryDividendsTotal: Cents; qualifiedDividends: Cents
    totalIncome: Cents; adjustments: Cents; agi: Cents
    standardDeduction: Cents; tipsDeduction: Cents; overtimeDeduction: Cents; seniorDeduction: Cents; totalDeductions: Cents
    taxableIncome: Cents; taxBeforeCredits: Cents; childAndDependentCredits: Cents; totalTax: Cents
    withholdingW2: Cents; withholding1099: Cents; refundableCredits: Cents; totalPayments: Cents
    refund: Cents; amountOwed: Cents
  }
  formLines?: Record<string, { amount: Cents; factPath: string }>   // keyed by verified 2026 line id
  engine: { upstreamCommit: string; rulesHash: string; appVersion: string }
}

interface Finding { code: string; where: string; what: string; why: string; class: 'refuse' | 'conservative' | 'check' }
```

Box names and numbers above are from memory of long-standing form layouts. **[ASSUMED]** Verify against the 2026 Form W-2, 1099-INT and 1099-DIV and their instructions before freezing the schema.

---

## 8. Document intake

### 8.1 Tiers

| Tier | Input | Method | Ships in v1 |
|---|---|---|---|
| 0 | Nothing uploaded | Guided typed entry, one box at a time, with a picture of where the box is on the form | Yes |
| 1 | PDF with a text layer | pdf.js text items with positions; anchor on printed labels ("1 Wages, tips, other compensation") and read the nearest value | Yes |
| 2 | Scan or photo | OCR to words with positions, then the same anchoring | If the runtime spike supports it |
| 3 | Hard photos | Vision model returning schema-validated JSON for one form type | Opt-in, later |

### 8.2 Realities of the documents ([ASSUMED] from general knowledge; verify with real samples)

- An employee W-2 PDF usually repeats the form several times on a page (Copy B, C, 2). De-duplicate: identical employer id, employee and box values count once.
- The same W-2 uploaded twice must be detected and counted once, with a notice.
- Payroll providers use different layouts. Anchor on box numbers and label text, never on fixed coordinates.
- Box 12 has four slots (12a to 12d), each a code plus an amount.
- State and local boxes (15 to 20) are ignored, with a plain statement that the app is federal only.
- A corrected form (W-2c, or a 1099 marked corrected) is refused in v1.
- Brokerage "consolidated 1099" statements combine 1099-DIV, 1099-INT and 1099-B over many pages. If a 1099-B section with sales is present, refuse.
- Social Security numbers are often masked. Never require, store or display more than the last four digits; ideally do not read them at all.

### 8.3 Cross-checks before the confirm screen

| Code | Check | Action |
|---|---|---|
| W2-SS-RATE | box 4 is within a dollar of 6.2% × box 3 | Flag for re-check |
| W2-MED-RATE | box 6 is within a dollar of 1.45% × box 5, allowing the extra 0.9% on wages over 200,000 | Flag |
| W2-WH-LT-WAGES | box 2 is less than box 1 | Flag |
| W2-SS-BASE | box 3 does not exceed 184,500 (2026 wage base in the IRS rules) | Flag |
| W2-BOX1-VS-5 | box 1 is not greater than box 5 by an implausible amount | Flag |
| DIV-QUAL-LE-ORD | 1099-DIV box 1b is not more than box 1a | Flag; block if violated |
| DUP-DOC | two documents with the same payer and the same amounts | Ask the user |
| YEAR | the form's year reads 2026 | Refuse other years |
| NEG | no negative amounts | Flag |

### 8.4 Confirm screen

One row per box: label in plain words, extracted value, a crop of the source region, an edit control, and any flags. Nothing reaches the engine until the user confirms the document. A changed value is recorded as `source: 'typed'` for that field.

### 8.5 Accuracy measurement

A synthetic set of at least 50 documents (clean PDFs from several layouts, scans, phone photos with skew, shadow and blur). Report box-level accuracy by tier and how many errors the cross-checks caught. Use obviously fake identifiers. Gates in section 14.

---

## 9. Explanation

**E0, always on: templates.** For each user-visible fact there is a label, a one-sentence explanation template with slots filled from the trace, and a link to the form line. Example shape: "Your taxable income is {taxableIncome}. That is your income of {agi} minus your deductions of {totalDeductions}." The "why" view is the trace rendered as an expandable outline, three levels deep.

**E1, optional: local model rewording.** The model receives only the trace JSON and a fixed instruction. Guards:
1. Every number in the output must appear in the trace. Otherwise discard and fall back to E0.
2. No second-person directives about what to file or claim.
3. Length cap; reading level around ninth grade.
4. The E0 text stays one tap away ("see the exact calculation").

**Fixed order on the result screen:** what you gave us → what we calculated → why → what we assumed you don't have → what is not covered → what to do next (compare with your return; this is an estimate).

**Not in v1:** free-form questions to a model. If added later, the model may only select and reword trace content.

---

## 10. Model runtime

Full findings in `RESEARCH/MODEL_RUNTIME.md`. Summary:
- Gemma 4 E2B web builds are about 2 GB; ONNX with all encoders about 3.2 GB. The "0.5 to 1.5 GB" figure given earlier in the conversation was too low. [SOURCED]
- MediaPipe's web LLM API is maintenance-only. LiteRT-LM's web API is text-only for now. Transformers.js is the current route for image input in a browser. [SOURCED]
- WebGPU is available in Chrome, Edge, Safari 26 (including iOS) and Firefox on Windows and Apple-silicon macOS. [SOURCED]

**Design consequence:** P4. Build tiers 0 and 1 and E0 first; they need no model. Run the one-day runtime spike in week 1 to decide tiers 2 and 3 and E1 from measurements.

---

## 11. Privacy and security

### 11.1 Threat model

| Threat | Control |
|---|---|
| App sends tax data to its own server | There is no server. Static hosting only. |
| A dependency sends data to a third party | `Content-Security-Policy: default-src 'self'; connect-src 'self'; img-src 'self' blob: data:; worker-src 'self' blob:; script-src 'self' 'wasm-unsafe-eval'; object-src 'none'; base-uri 'none'; form-action 'none'` (exact directives to be tuned for the chosen runtime) [ASSUMED syntax; test it] |
| Data persists on a shared device | Memory only by default. "Remember on this device" is opt-in, stored locally, with a visible "erase everything" control. |
| Malicious update | Minimal dependencies, lockfile, reproducible build, published hash of the engine and rules shown in the app's About screen |
| Model weights fetched from a third party reveal usage | Decision O-4: self-host under the same origin, or allow exactly one named origin and say so in the UI |
| Uploaded PDF is hostile | pdf.js in a Worker, scripting disabled; never execute embedded content |
| User misreads an estimate as advice | Persistent, plain disclaimer; "not covered" list always visible |
| Screenshots or exports leak | Export is a local print; the app never uploads it |

### 11.2 Proof the user can see

- A "What left this device" panel listing network requests since load (from the Performance and Resource Timing APIs or a service-worker log). After first load it must be empty.
- An "airplane mode" instruction on the landing page: load, go offline, then upload.
- An automated end-to-end test that fails the build if any request other than same-origin static assets occurs.

### 11.3 No analytics

No telemetry at all. Feedback is a `mailto:` link. An optional "copy diagnostic info" button shows the user the exact text (app version, browser capabilities, tiers used, refusal codes; never amounts or names) before they choose to paste it anywhere.

---

## 12. Screens

1. **Landing.** The promise, the privacy proof, what is covered and not covered, "start". No account.
2. **Device check.** WebGPU present or not; storage available; which tiers are available. Never blocks typed entry.
3. **Add documents.** Upload (PDF or image) or "type it in". Per document: detected type, year, payer.
4. **Confirm each document.** Section 8.4.
5. **About you.** Filing status with a short chooser; 65 or older; blind; can someone else claim you. For joint filers, the same for the spouse.
6. **Dependents checklist.** For each child or relative, a short list of yes/no questions leading to "counts for the Child Tax Credit", "counts as an other dependent" or "does not count; here is why". The engine receives counts only. The exact questions come from the 2026 Schedule 8812 instructions. [OPEN] Direct File's `familyAndHousehold.xml` is a 2024 reference.
7. **Tips and overtime.** Shown only when a W-2 has code TP or TT: a short confirmation of the conditions the form instructions set.
8. **Result.** Refund or amount owed, large. Below it the fixed order from section 9.
9. **Why.** Expandable outline per line, with form line references.
10. **Not covered.** Each refusal or notice by name, with what the user can do instead.
11. **Compare with my return (v1.1).** User types the AGI, taxable income, total tax and refund from their software or preparer; the app shows where they differ.
12. **Export.** Print-friendly summary generated locally.
13. **Erase everything.** One control, always reachable.

Copy rules: plain words, short sentences, no tax jargon without a definition, amounts with thousands separators, never "you should". Accessibility target: WCAG 2.2 AA, full keyboard use, screen-reader labels on every box. English first; Spanish later (the IRS estimator's `es.yaml` is a reference for terminology).

---

## 13. Legal posture (facts and open items, not advice)

- The app computes and explains; it does not prepare or transmit a return and does not act for the user before the IRS.
- IRS code is public domain with a no-endorsement, no-warranty disclaimer. Say so; never imply endorsement.
- Items for a professional before public launch are listed in `RESEARCH/LICENSING.md`. None has been researched.
- Disclaimer text is an owner decision (O-6).

---

## 14. Testing and gates

| Layer | What | Written by | Gate |
|---|---|---|---|
| L0 | Vendored files match checksums | build | must pass |
| L1 | IRS baseline: the 86 UAT scenarios through the unmodified rules reproduce the IRS's asserted values (about 980 assertions) | implementer ports the mapping; expected values come from the IRS files | **Day-2 gate: at least 30 scenarios exact.** Target: all in which our port of the mapping is complete. |
| L2 | Hand-worked returns: 40 fixtures with worksheets and citations | verifier (not the implementer) | 100% exact |
| L3 | Differential: thousands of random in-scope households against PolicyEngine US, normalised for the Tax Table | verifier | **Week-2 gate: 99.9% agreement after known differences are classified; below 99% cut scope** |
| L4 | Property tests: more withholding never lowers the refund; more wages never lowers total income; zero taxable income means zero tax; refund and amount owed are never both positive; a refused input never yields a number | implementer | must pass |
| L5 | Scope guard: every row of the tables in `SCOPE.md` has a test | implementer | must pass |
| L6 | Extraction accuracy on the synthetic set | implementer builds the set; verifier scores | Tier 1: 99% of boxes; tier 2 or 3 enabled by default only at 95% |
| L7 | Explanation number guard and template coverage (every visible fact has a label and a template) | implementer | must pass |
| L8 | Privacy: no network after load; works offline | implementer | must pass |
| L9 | Performance: engine ready within 2 s and a computation within 200 ms on a mid-range phone | implementer | target, [OPEN] until measured |
| L10 | Third opinion on simple cases: OpenTax CLI for 2026, run separately | verifier | informational |

Second-opinion sources and their limits: PolicyEngine does not use the Tax Table [VERIFIED]; OpenTax's 2026 is partial [VERIFIED]; UsTaxes has no 2026 [VERIFIED]; ATS scenarios may not contain computed answers [see `RESEARCH/FORM_1040_2026_LINES.md`].

---

## 15. Milestones

Dates assume a start on 2026-11-17 and part-time solo work with agents. [ASSUMED]

| Week | Goal | Exit gate |
|---|---|---|
| 1 (Nov 17 to 23) | Repo scaffold; engine package with vendored rules; L0; port the IRS scenario mapping; runtime spike; freeze contracts; scope tables reviewed | Day-2 gate (L1, 30 scenarios). Runtime decision recorded. |
| 2 (Nov 24 to 30) | Adapter, overlay, scope guard, trace; hand fixtures; differential harness; assumptions audit complete | L2, L3, L4, L5 |
| 3 (Dec 1 to 7) | Intake tiers 0 and 1, confirm screen, cross-checks; explanation E0; result screens | L6 (tier 1), L7 |
| 4 (Dec 8 to 14) | Privacy hardening, offline, accessibility pass, export, device testing, copy review | L8, L9; ship candidate |
| January 2027 | Re-pull upstream rules; re-verify against final forms and instructions; real-document testing as W-2s arrive | all gates again |

Cut order if behind: tier 2 and 3 extraction → E1 rewording → 1099-DIV capital gain distributions → tips and overtime → dependents. Never cut: scope guard, confirm screen, L1 to L5, privacy tests.

W-2s must reach employees by 2027-02-01 according to one payroll source. [SOURCED] The IRS filing-season opening date for 2027 was not looked up. [OPEN]

---

## 16. Roadmap after v1

The IRS rules already accept these inputs, so each is mostly intake, scope rules and tests:

| Addition | Upstream input | Document |
|---|---|---|
| Unemployment compensation | `/unemploymentIncome` | 1099-G |
| Student loan interest | `/studentLoanInterestAmount` | 1098-E |
| Charitable deduction for non-itemizers (new line 12f) | `/nonItemizerCharitableContributionDeductionAmount` | receipts |
| Vehicle loan interest deduction | `/personalVehicleLoanInterestAmount` | lender statement |
| Estimated tax payments | `/totalEstimatedTaxesPaid` | user entry |
| Early withdrawal penalty | `/penaltyForEarlySavingsWithdrawal` | 1099-INT box 2 |
| Earned income credit | `/eitcQualifyingChildren` and age inputs | checklist; see the IRS `eitc-assistant` repo |
| Social Security benefits | `/socialSecuritySources/*` | SSA-1099 (estimator models monthly amounts; needs adapting) |
| Retirement distributions | `/preTaxRetirementAccountIncome`, `/pensions/*` | 1099-R |
| Capital gains | `/shortTermCapitalGainsIncome`, `/longTermCapitalGainsIncome` and losses | 1099-B |
| HSA, IRA, educator expenses | `/hsaContributionAmount`, `/deductionForTraditionalIRAContribution`, `/educatorExpenses` | various |
| Education credits, dependent care credit, saver's credit | present upstream | 1098-T and others |
| Self-employment | `/selfEmploymentSources/*` | 1099-NEC |
| Itemized deductions | `itemizedDeduction.xml` | Schedule A inputs |

Not available upstream: state returns, alternative minimum tax, e-filing, per-person dependent eligibility.

---

## 17. Decisions left to the architect

Each has a recommendation; the reasoning is in the section cited. Record the final call in `DECISIONS.md`.

| # | Decision | Recommendation | Section |
|---|---|---|---|
| A-1 | Option A (unmodified rules) or B (patch at `/jobs/*/income`) | A | 6.2 |
| A-2 | Overlay as XML facts or TypeScript | XML | 6.4 |
| A-3 | Overtime: 3× device or one patched fact | Patch, once the Schedule 1-A citation is confirmed | 6.4 |
| A-4 | Completeness: explicit zeros or own computation | Explicit zeros | 6.6 |
| A-5 | UI framework | Whatever the implementer is strongest in | 4 |
| A-6 | Which extraction tiers ship in v1 | 0 and 1; decide 2 and 3 from the spike | 8, 10 |
| A-7 | Whether E1 rewording ships in v1 | No, unless the spike shows a small text model loads fast on phones | 9, 10 |
| A-8 | Trim unused upstream modules from the shipped dictionary | No (keep byte-identical; it is only 77 KB) | 6.1 |
| A-9 | Amount representation in contracts | Integer cents | 7 |
| A-10 | How dependents are captured | Checklist that produces counts; no per-person facts in the engine | 12 |
| A-11 | Income ceiling for v1 | Refuse above 200,000 (250,000 joint, 125,000 separately) of total income to avoid Additional Medicare Tax, net investment income tax and untested phase-outs | `SCOPE.md` |
| A-12 | Whether to run the engine on the main thread for simplicity | No | 6.5 |
