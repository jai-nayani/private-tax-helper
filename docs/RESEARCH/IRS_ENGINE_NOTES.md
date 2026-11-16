# IRS engine notes

Everything learned about running the IRS Fact Graph and the tax-year-2026 rules, with the traps found by actually running them. Labels: **[VERIFIED]** run or read today (2026-11-16), **[ASSUMED]** not checked.

## 1. The two parts

1. **Engine:** `factgraph-3.1.0.js`, an ES module compiled from Scala. Vendored copy: `SPIKE/vendor/irs-twe/factgraph-3.1.0.mjs` (renamed `.mjs` so Node loads it as a module; bytes unchanged).
2. **Rules:** 43 XML modules, 1,012 facts. Vendored: `SPIKE/vendor/irs-twe/facts/`.

A **fact** has a path (`/agi`, `/jobs/*/income`), and is either **writable** (an input, with a type) or **derived** (a formula over other facts). 138 are writable and 874 are derived; 90 of the writable facts declare a placeholder value (see section 6). Full list: `generated/fact_inventory.csv`.

## 2. Loading [VERIFIED]

The IRS build merges modules by taking everything inside `<Facts>` of each file and wrapping it in one `<FactDictionaryModule><Facts>…</Facts></FactDictionaryModule>`. `SPIKE/merge-facts.mjs` does the same and changes no rule text.

```js
import * as fg from './vendor/irs-twe/factgraph-3.1.0.mjs'
const dict  = fg.FactDictionaryFactory.importFromXml(mergedXmlText)
const graph = fg.GraphFactory.apply(dict)          // empty graph
// or: fg.GraphFactory.fromJSON(dict, savedJsonString)
```

Measured in Node 22 on a cloud VM: dictionary load 824 ms once; a full case (new graph, about 15 sets, 14 gets) 18 to 57 ms. Wire size: engine 833 KB gzipped, merged rules 77 KB gzipped.

## 3. Writing and reading [VERIFIED]

```js
graph.set('/filingStatus', 'single')            // Enum: pass the option string
graph.set('/taxableInterestIncome', '60000')    // Dollar: pass a string
graph.set('/primaryFilerIsBlind', false)        // Boolean: JS boolean
graph.set('/ctcEligibleDependents', 2)          // Int: JS number
graph.set('/overrideDate', '2026-12-31')        // Day: ISO date string

graph.addToCollection('/jobs', 'A3006AF1-A040-4235-9D31-68C5830C55FD')   // item id is any UUID
graph.set('/jobs/#A3006AF1-A040-4235-9D31-68C5830C55FD/yearToDateIncome', '85000')

const r = graph.get('/totalTax')
r.hasValue      // boolean
r.complete      // boolean, see section 6
r.get.toString()  // "9876.00"
```

Other methods the IRS page uses: `graph.delete(path)`, `graph.getCollectionIds(path)`, `graph.getVect(path)`, `graph.save()`, `graph.toJSON()`, `graph.paths()`. See `SPIKE/vendor/irs-twe/docs/fg-components.reference.js`.

Things that bite:
- `String(result)` throws ("Cannot convert object to primitive value"). Read `result.get.toString()`.
- Results and values are Scala.js objects. Do not JSON-serialise them directly.
- `graph.explainAndSolve('/totalTax')` did not return within 120 seconds and was killed. Do not call it on top-level facts in the UI thread. Not investigated further.
- Enum option strings must match exactly. Filing status options: `marriedFilingJointly`, `marriedFilingSeparately`, `single`, `headOfHousehold`, `qualifiedSurvivingSpouse`. Job owner (`/filerAssignmentOption`): `self`, `spouse`. Overtime rate: `onePointFive`, `two`. Pay frequency: `weekly`, `biWeekly`, `semiMonthly`, `monthly`.

## 4. What the tax total depends on [VERIFIED by `SPIKE/tools/fact_inventory.py`]

| Target | Facts in closure | Writable inputs | From estimator-only modules |
|---|---:|---:|---:|
| `/totalTax` | 651 of 1,012 | 114 | 36 |
| `/totalOwed` | 726 | 118 | 36 |

- **None** of `withholdingCalculations`, `splitWithholdingCalculations`, `w4`, `pensionForms` is reachable from the tax totals. They can be left out of a return calculator entirely.
- The 36 estimator facts that are reachable are pay-period projections in `payPeriodCalculations.xml` (jobs) and `pensionPayPeriodCalculations.xml` (pensions). They are reached through exactly one door: `/jobs/*/income` (and `/pensions/*/income`).
- Full list of the 118 inputs: `generated/liability_inputs.md`. Per-target module breakdown: `generated/closure_report.md`.

## 5. How a job's income is computed, and how to feed a W-2 [VERIFIED]

```
/jobs/*/income = restOfYearIncome + yearToDateIncome + totalFutureBonus − preTaxDeductions
/jobs/*/restOfYearIncome = 0 when isPastJob, else effectivePayPerPayPeriod × remainingPayPeriods
/jobs/*/isPastJob = endDate <= /today
/today = /overrideDate if set, else the real current date (UTC−5)
```

So a W-2 can be fed to the **unmodified** rules as a job that has ended:

```js
graph.set('/overrideDate', '2026-12-31')
graph.addToCollection('/jobs', id)
graph.set(`/jobs/#${id}/filerAssignment`, 'self')
graph.set(`/jobs/#${id}/writableStartDate`, '2026-01-01')
graph.set(`/jobs/#${id}/writableEndDate`,   '2026-12-31')
graph.set(`/jobs/#${id}/yearToDateIncome`,  box1)    // W-2 box 1, already net of pre-tax deductions
```

Leave every pre-tax contribution field unset or zero, because box 1 is already net of them. The IRS's own tests do the same thing for "previous jobs" (`Scenario.scala`: start 2026-01-01, end 2026-01-15).

**If `/overrideDate` is not set and the app runs in 2027, `/today` will be in 2027.** Every job will still be "past", but any rule that uses `/today` relative to the tax year may misbehave. Always set `/overrideDate` to 2026-12-31.

## 6. Completeness [VERIFIED from the spec and from runs]

A writable fact can declare a `<Placeholder>`. If the user never set it, the fact evaluates to the placeholder **but is still "incomplete", and so is everything that depends on it.** In every spike case `/totalTax` has a value and `complete = false`, because inputs such as `/eitcQualifyingChildren` were left at their placeholder.

Consequence: `complete` on a total is useless as "is the return finished" unless the adapter explicitly writes a value (usually zero or false) for every one of the 114 inputs. Decide one of:
1. Write explicit zeros for every out-of-scope input, then `complete` means what it says.
2. Ignore the engine flag and compute completeness in our own code over the in-scope inputs.

Option 1 is recommended because it also makes the "we assumed zero for X" list explicit and showable to the user.

## 7. Estimator assumptions that differ from a filed return

These are the places where the estimator's model is not the return's model. Each one was found by reading or running the rules. This list is certainly incomplete; Task T-ENG-04 is to finish it.

| # | Fact(s) | What the estimator does | What a return needs | Status |
|---|---|---|---|---|
| 1 | `/ordinaryDividendsIncome`, `/qualifiedDividendsIncome` | **Adds both** into income (`income.xml` lines 606 to 607) | 1099-DIV box 1a already includes box 1b. Set ordinary = box 1a − box 1b, qualified = box 1b. | **[VERIFIED]** Naive mapping double counts: spike case E-naive gives income 50,000 instead of 45,000. |
| 2 | `/totalPayments` | Estimated payments + Social Security benefit withholding + refundable credits. Description: "Does not include taxes withheld from W-2 Jobs or Pensions". | Form 1040 total payments include W-2 box 2 and 1099 box 4 withholding. Add them outside or in an overlay. | **[VERIFIED]** |
| 3 | `/totalOwed`, `/totalRefund` | `/totalTax − /totalPayments`, so they ignore W-2 withholding | Refund or amount owed must subtract withholding too | **[VERIFIED]** |
| 4 | `/jobs/*/overtimeCompensationTotal` + `/jobs/*/overtimeCompensationRate` | User gives total overtime pay; the engine deducts 1/3 of it at 1.5x or 1/4 at 2x (`/jobs/*/deductibleOvertimeCompensation`) | W-2 box 12 code TT already reports the qualified (premium) amount. Either replace that fact with a direct input, or feed total = 3 × TT at `onePointFive`. | **[VERIFIED]** engine behaviour (case F). Mapping from TT is **[ASSUMED]**; confirm with Schedule 1-A instructions. |
| 5 | `/jobs/*/qualifiedTipIncome` | User types qualified tips | W-2 box 12 code TP is cash tips reported to the employer; qualification also depends on the occupation code in box 14b. | Engine behaviour **[VERIFIED]** (case D). Mapping **[ASSUMED]**. |
| 6 | `/ctcEligibleDependents`, `/odcEligibleDependents`, `/eitcQualifyingChildren` | User types counts | Eligibility per person (age, relationship, residency, SSN, support). Not in these rules. Direct File has 2024 eligibility logic. | **[VERIFIED]** that the inputs are counts |
| 7 | `/jobs/*/income` | Subtracts pre-tax contributions from gross pay | Box 1 is already net. Leave contribution fields empty. | **[VERIFIED]** by reading |
| 8 | `/today` | Real date unless overridden | Must be pinned to the tax year | **[VERIFIED]** |
| 9 | Additional Medicare Tax, FICA facts (`/socialSecurityTaxesWithheld`, `/medicareTaxesWithheld`) | Derived from job income and statutory rates | A return uses actual box 4, 5, 6 amounts (Form 8959) | **[ASSUMED]** from fact names; not traced. Avoid by refusing wages above the threshold in v1. |
| 10 | Net investment income tax | `netInvestmentIncomeTax.xml` line 17 references `/ordinaryDividendsIncome`; whether qualified dividends are included elsewhere was not traced | Form 8960 includes all dividends | **[ASSUMED]** possible gap. Avoid in v1 with an income ceiling. |
| 11 | `/odcDependentGrossIncomeThreshold` | Tagged `<TaxYear>2025</TaxYear>` with value 5,200 | Needs the 2026 figure | **[VERIFIED]** that the tag says 2025. Check the 2026 amount. |
| 12 | Fact descriptions cite old line numbers (for example `/totalTax`: "Form 1040 Line 24", `/agi`: "line 11") | Written against an earlier form layout | 2026 draft form has 11a/11b, 12a to 12f, 13a/13b, 24a to 24c, 25a to 25d, 32a to 32c | **[VERIFIED]** descriptions; 2026 lines are machine-read, see `FORM_1040_2026_LINES.md` |
| 13 | Senior deduction | Requires `/primaryTaxpayerElectsForSeniorDeduction = true` in addition to age 65+ | Same in substance (self-certification of eligibility) | **[VERIFIED]** case G |
| 14 | Tips and overtime | Also gated by `/jobs/*/eligibleForNoTaxOnTips` and `/jobs/*/eligibleForNoTaxOnOvertime`, and by filing status (married filing separately is ineligible per the rule descriptions citing Notice 2025-69) | Same | **[VERIFIED]** gates exist |

## 8. 2026 constants found in the IRS rules [VERIFIED by parsing; these are what the IRS code says, not an independent check of the law]

| Item | Value |
|---|---|
| Standard deduction | 16,100 single / married separately; 32,200 joint / surviving spouse; 24,150 head of household |
| Additional standard deduction (65+ or blind), each | 2,050 single or head of household; 1,650 married |
| Dependent filer minimum standard deduction | greater of 1,350 or earned income + 450 |
| Brackets, single | 10% to 12,400; 12% to 50,400; 22% to 105,700; 24% to 201,775; 32% to 256,225; 35% to 640,600; 37% above |
| Brackets, joint / surviving spouse | 24,800; 100,800; 211,400; 403,550; 512,450; 768,700 |
| Brackets, head of household | 17,700; 67,450; 105,700; 201,750; 256,200; 640,600 |
| Brackets, married separately | 12,400; 50,400; 105,700; 201,775; 256,225; 384,350 |
| Child Tax Credit | 2,200 per child; refundable part up to 1,700; earned income floor 2,500 |
| Credit for other dependents | 500 |
| Dependent credit phase-out starts | 400,000 joint; 200,000 others |
| Qualified tips deduction | max 25,000; reduced 100 per 1,000 of MAGI over 150,000 (300,000 joint) |
| Overtime deduction | max 12,500 (25,000 joint); same phase-out |
| Senior deduction | 6,000 per eligible person; reduced by 6% of MAGI over 75,000 (150,000 joint) |
| EITC investment income limit | 12,200 |
| Social Security wage base and rate | 184,500; 6.2% |
| Medicare rate; Additional Medicare Tax | 1.45%; 0.9% over 200,000 (250,000 joint, 125,000 separately) |
| Net investment income tax | 3.8% over 200,000 / 250,000 / 125,000 |

All 128 year-tagged facts: `generated/tax_year_tagged_facts.md`. That file is the annual update checklist.

## 9. Rule-format features worth knowing (from the 3.1 spec)

- Types: `Int`, `Boolean`, `Dollar`, `Day`, `String`, `Collection`, `Enum`, `MultiEnum`, `Rational`.
- Writable controls: `<Limit type="Min|Max">`, `<Placeholder>`, `<Override>` (replaces the user's entry when a condition holds).
- Expressions: `Add`, `Subtract`, `Multiply`, `Divide`, `Modulo`, `Round`, `Floor`, `Ceiling`, `GreaterOf`, `LesserOf`, `StepwiseMultiply`, `Count`, `Switch/Case/When/Then`, `All`, `Any`, `Not`, comparisons, `IsComplete`, `Today`, `Days`, `LastDayOfMonth`.
- Collections: `Filter`, `CollectionSum`, `CollectionSize`, `Maximum`, `Minimum`, `IndexOf`. Members are declared as `/collection/*/member`; a specific item is `/collection/#<uuid>/member`. Filtered views such as `/jobsAssignedToSelf` alias the base collection.
- Dependencies can be absolute (`/agi`) or relative (`../yearToDateIncome`). `Day` facts expose `/day`, `/month`, `/year`, `/ordinal` sub-paths.

## 10. Adding our own rules

New facts can be added by including another module in the merge. A new fact may depend on any existing fact. Redefining an existing path was **not tested**; assume a duplicate path is an error and handle replacements in the merge script (drop the upstream definition, insert ours, record it in a patch list). **[ASSUMED]**
