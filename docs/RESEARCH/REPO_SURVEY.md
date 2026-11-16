# Repo survey

Inspected on 2026-11-16 by shallow-cloning each repository and reading the code. Every path below was checked against the clone. Labels: **[VERIFIED]** read or run today, **[SOURCED]** from a web page, **[ASSUMED]** from general knowledge.

## Summary table

| Repo | Pinned commit | Last commit date | License | Language | Tax year in code | Role in this project |
|---|---|---|---|---|---|---|
| `IRS-Public/tax-withholding-estimator` (TWE) | `31e040b58d` | 2026-10-22 | CC0 / US public domain | Scala (build) + XML rules + JS | **2026** | **The engine and the rules we ship** |
| `IRS-Public/fact-graph` | `5599f75ba3` | 2026-09-01 | CC0 / US public domain | Scala, compiled to JVM and JS | n/a (engine only) | Engine source, rule-format spec |
| `IRS-Public/direct-file` | `e365f9f434` | 2026-06-11 | CC0 / US public domain | Scala, TypeScript, XML rules | 2024 | Reference for return-level modelling (W-2 boxes, dependents). **Archived.** |
| `ustaxes/ustaxes` | `5816a3f419` | 2026-11-14 | AGPL-3.0 | TypeScript / React | 2020 to 2025 | Read for ideas only. Closest existing product. |
| `filedcom/opentax` | `8f724d4b78` | 2026-10-31 | AGPL-3.0 plus commercial licence plus NOTICE | TypeScript / Bun | 2025 (2026 partial) | Black-box second opinion only |

All five are public. The three IRS repos carry a "no endorsement, no warranty" disclaimer. [VERIFIED]

---

## 1. IRS-Public/tax-withholding-estimator (TWE)

**What it is.** The IRS's online Tax Withholding Estimator, version 2.0, live since 2026-02-27 per its README. It helps a taxpayer fill in Form W-4. To do that it has to estimate the taxpayer's full-year tax liability, so the repo contains a complete model of tax-year-2026 individual income tax. [VERIFIED]

**Why it matters.** It is the only source found that is (a) written by the IRS, (b) for tax year 2026 including the 2025 law changes, (c) public domain, and (d) already runs in a browser.

**Architecture (from `docs/adr/001-twe-architecture.md`).** A static site generator. Scala turns XML into HTML; the HTML uses custom elements that talk to a local Fact Graph JavaScript bundle. Tax law and page flow are both XML. Client dependencies are a vendored US Web Design System and one PDF library. [VERIFIED]

**Key paths.**

| Path | What |
|---|---|
| `src/main/resources/twe/facts/*.xml` | 43 rule modules, 1,012 facts, 22,646 lines [VERIFIED by parsing] |
| `src/main/resources/twe/facts/FactDictionaryModule.rng` | RELAX NG schema for a rule module |
| `src/main/resources/twe/website-static/vendor/fact-graph/factgraph-3.1.0.js` | Prebuilt Fact Graph engine, ES module, 7,728,873 bytes (832,779 gzipped) [VERIFIED] |
| `src/main/resources/twe/website-static/js/fg-components.js` | How the IRS page calls the engine (set, get, collections, save) |
| `src/main/resources/twe/website-static/js/audit-panel.js`, `debug-components.js` | IRS debugging views of the graph; reference for an explanation UI |
| `src/main/resources/twe/flow/*.xml` | Page flow (questions and conditions) |
| `src/main/resources/twe/locales/en.yaml`, `flow_en.yaml`, `es.yaml`, `flow_es.yaml` | Question wording in English and Spanish |
| `src/main/scala/gov/irs/twe/TweFactDictionary.scala` | How modules are merged into one dictionary |
| `src/main/scala/gov/irs/twe/scenarios/Scenario.scala` | 598 lines. Maps IRS spreadsheet rows to fact paths. `SHEET_ROW_TO_WRITABLE_FACT` at line 402, `DERIVED_FACT_TO_SHEET_ROW` at line 533 |
| `src/test/resources/csv/twe-uat-split-withholdings-2026-04-30.csv` | 86 IRS scenarios, 360 rows, 98 columns |
| `src/test/scala/gov/irs/twe/factDictionary/scenarios/UatScenariosSpec.scala` | 1,584 lines, about 980 `assertEquals("/factPath", value)` lines |
| `src/test/scala/gov/irs/twe/factDictionary/*Spec.scala` | 21 unit specs by topic (standard deduction, EITC, credits, income, jobs, etc.) |
| `docs/taxes/withholdings-basics.md` | Plain explanation of withholding |

**Modules and what they cover.** See `generated/module_summary.md`. Liability modules include `taxCalculations`, `standardDeduction`, `deductions`, `seniorDeduction`, `qualifiedTipDeduction`, `overtimeCompensationDeduction`, `qualifiedPersonalVehicleLoanInterestDeduction`, `nonItemizerCharitableDeduction`, `ctcOdc`, `eitc`, `cdcc`, `educationCredits`, `adoptionCredit`, `retirementSavingsContributionsTaxCredit`, `schedule3`, `qualifiedDividendsCapitalGainsWorksheet`, `netInvestmentIncomeTax`, `additionalMedicareTax`, `selfEmployment`, `qualifiedBusinessIncomeDeduction`, `socialSecurity`, `studentLoanInterestDeduction`, `educatorExpenseAdjustment`, `adjustments`, `itemizedDeduction`, `stateAndLocalTaxDeduction`, `mortgageInsurancePremiumDeduction`, `excessBusinessLossAdjustment`, `elderlyAndDisabled`. Estimator-only modules: `payPeriodCalculations`, `withholdingCalculations`, `splitWithholdingCalculations`, `pensionPayPeriodCalculations`, `pensionForms`, `w4`.

**Limits.**
- It is an estimator. Wages come in as paychecks and projections, not W-2 boxes. See `IRS_ENGINE_NOTES.md` for exactly where that matters.
- Dependents are counts the user types in (`/ctcEligibleDependents`, `/odcEligibleDependents`, `/eitcQualifyingChildren`). It does not decide who qualifies.
- It does not produce a Form 1040, does not e-file, and is federal only.
- README legal text says the repo is draft, not an official tool, and must not be used by taxpayers to estimate withholding. Our app must not present itself as the IRS tool.

---

## 2. IRS-Public/fact-graph

**What it is.** The engine. A knowledge graph that evaluates a "fact dictionary" (XML) and can reason about incomplete information. Version 3.1. README says development happens privately and approved changes are pushed to this repo. [VERIFIED]

| Path | What |
|---|---|
| `docs/fact-dictionary-specification-3.1.md` | The rule-format spec. Read this before writing any rule. |
| `docs/fact-graph-3.1-adr.md`, `docs/from-3.0-to-3.1.md` | What changed since Direct File's version |
| `demo/index.html`, `demo/loader.js`, `demo/fg.js` | Minimal browser demo. `fg.js` is a 7.4 MB dev build. |
| `js/`, `jvm/`, `shared/` | Source. Build needs `sbt`; `sbt fastOptJS` or `sbt fullOptJS` produce the JS build. |

You do **not** need to build it: TWE ships a prebuilt bundle, which is what the spike uses.

The spec's own introduction says the library has awkward, leaky interfaces (wrapper types exposed in JSON, three ways to write dependency paths, a clumsy way to inspect types from JavaScript). Expect to wrap it. [VERIFIED]

---

## 3. IRS-Public/direct-file

**What it is.** The IRS's free e-filing product, tax year 2024 law, **archived and unmaintained** (README says not for production). It predates the 2025 law changes, so its numbers and some rules are stale. Its value is that it models a real return: W-2 boxes, 1099s, dependent eligibility, MeF output. [VERIFIED]

| Path | What |
|---|---|
| `direct-file/backend/src/main/resources/tax/*.xml` | 36 rule modules, 65,475 lines |
| `.../tax/formW2s.xml` | 6,970 lines. How a W-2 is modelled box by box. |
| `.../tax/interest.xml`, `form1099Rs.xml`, `form1099Misc.xml`, `unemployment.xml`, `socialSecurity.xml`, `hsa.xml` | Other documents |
| `.../tax/familyAndHousehold.xml` (5,204 lines), `dependentsRelationship.xml`, `dependentsBenefitSplit.xml`, `filers.xml` (5,544 lines) | Who counts as a dependent, qualifying child tests, filing status eligibility |
| `.../tax/ctcOdc.xml`, `eitc.xml`, `cdcc.xml`, `saversCredits.xml`, `ptc.xml` | Credits, 2024 rules |
| `direct-file/backend/src/test/resources/scenarios/` | 324 scenario JSON files |
| `direct-file/df-client/df-client-app/src/test/scenarioTests/` | 178 files |
| `docs/testing/fact-graphs/` | 27 ready-made fact graphs by filing status |
| `docs/adr/tax-logic-testing-strategy.md`, `adr-fact-dictionary-tests.md`, `adr-fact-modules.md` | How the IRS team tested tax logic |
| `docs/design/Direct File Content Style Guide.md`, `Direct File Resources for Learning About Taxes.md`, `all screens - without alerts.pdf` | Plain-language guidance and every screen of the product |

Direct File uses an older Fact Graph (3.0). Its XML will not necessarily load in the 3.1 bundle unchanged; `from-3.0-to-3.1.md` lists the differences. [ASSUMED that porting is needed; not tested]

The whole `tax/` directory and five docs are copied into `SPIKE/vendor/irs-direct-file-ty2024/` for reference.

---

## 4. ustaxes/ustaxes

**What it is.** A free, open-source federal filing app that runs entirely in the browser, with a desktop build. No AI. README lists W-2, 1099-INT, 1099-DIV, 1099-B, 1099-DA, 1098-E, 1099-R, SSA-1099 and schedules including 1-A, 8812 and EIC, for tax years 2020 to 2025. **There is no `Y2026` directory yet.** [VERIFIED]

**Licence: AGPL-3.0.** Do not copy code or test data into this project. Read it, learn from it, write your own.

| Path | Worth reading for |
|---|---|
| `docs/ARCHITECTURE.md` | One-way data flow: forms to data model to tax forms to PDF |
| `docs/adding_year.md` | Their checklist for rolling to a new tax year |
| `docs/pdf-form-filling.md`, `src/core/pdfFiller/` | Filling IRS PDF forms with pdf-lib |
| `src/forms/Y2025/irsForms/` | One class per form (F1040, Schedule1A, Schedule8812, ScheduleEIC, TaxTable, ...) |
| `src/forms/Y2025/irsForms/TaxTable.ts` | Tax Table midpoint rule: $5 bands under $25, $25 bands under $3,000, $50 bands under $100,000 |
| `src/forms/Y2025/tests/`, `src/tests/arbitraries.ts` | Property-based tests with fast-check (for example "AGI never exceeds total income") |
| `src/redux/data.ts` | Their data model for W-2s and 1099s |

**Product meaning.** "Private, in-browser tax calculation" already exists. This project's difference is document upload, on-device reading, and a plain-language explanation of every line.

---

## 5. filedcom/opentax

**What it is.** A federal tax engine "built and maintained by AI agents", shipped as a single CLI binary. README: Form 1040 for tax year 2025, with 2026 Form 1040 and Form 4868 "started". [VERIFIED]

**Licence.** AGPL-3.0, with a separate commercial licence, and a `NOTICE` that reserves to Filed Inc. the right to apply as an IRS e-file software developer or transmitter using this code. Do not copy code or cases.

| Path | What |
|---|---|
| `AGENTS.md` | Their rules for coding agents. A good model for ours: proof before PR, never edit expected values, never pin a tax year in shared code. |
| `forms/f1040/nodes/` | Engine as a graph of pure nodes with Zod schemas |
| `forms/f1040/2026/README.md` | 2026 status: shared 2025 nodes run with 2026 config; several new 2026 lines "refuse by name", including Schedule 1-A tip and overtime rows |
| `forms/f1040/nodes/config/2026.ts`, `docs/ty2026/readiness/CONSTANTS.md` | Their 2026 constants with sources |
| `docs/ty2026/` | A large research corpus on the 2026 form changes |
| `benchmark/cases/f1040/2025/` | 137 case directories (`input.json`, `correct.json`); README says 133 scenarios |
| `benchmark/README.md` | States the expected values are regression fixtures, not proof of correctness, with a $5 tolerance |
| `benchmark/taxcalcbench/` | Wrapper around Column Tax's MIT-licensed TaxCalcBench |

**Use.** Install the binary separately and run it as an outside checker on simple 2026 cases. Treat agreement as weak evidence.

---

## Other repos in the IRS-Public organisation [SOURCED from the org page, 2026-11-16]

| Repo | Description | Possible use |
|---|---|---|
| `eitc-assistant` | IRS EITC Assistant (Scala, Fact Graph) | EITC eligibility questions and rules when EITC is added |
| `form-builder` | Declarative presentation layer for Fact Graph applications | Reference for generating question flows from XML |
| `form-builder-examples`, `form-builder-template` | Examples and a starter template | Same |
| `taxpert` | Tooling to better understand Fact Graph and Form Builder applications | Possibly useful for explanation and debugging |
| `design` | IRS online design guide | Plain-language and accessibility patterns |

None of these were cloned or read. Check licence and content before use.
