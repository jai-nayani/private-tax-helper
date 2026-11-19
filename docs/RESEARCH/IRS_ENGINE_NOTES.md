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

In browsers **[VERIFIED by T-ENG-11]**: the bundle runs unchanged in a module Worker in Chrome 157 and Safari 26.6.2 under `script-src 'self'` (no `eval`, no WebAssembly; it parses XML itself). On an M2 laptop the Worker is ready in about 0.3 s (Chrome) and 0.4 s (Safari), and a full return takes about 10 ms; `docs/PERFORMANCE.md`. Safari does not load JSON modules inside a module Worker, so the browser build replaces them (D-108).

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
- `graph.explain('/agi')` returns, but took 4.3 s on the H01 graph: the explanation is the whole tree with no shared subtrees. The trace (T-ENG-08, D-106) walks the formulas itself instead. **[VERIFIED by T-ENG-08]**
- Enum option strings must match exactly. Filing status options: `marriedFilingJointly`, `marriedFilingSeparately`, `single`, `headOfHousehold`, `qualifiedSurvivingSpouse`. Job owner (`/filerAssignmentOption`): `self`, `spouse`. Overtime rate: `onePointFive`, `two`. Pay frequency: `weekly`, `biWeekly`, `semiMonthly`, `monthly`.

## 4. What the tax total depends on [VERIFIED by `SPIKE/tools/fact_inventory.py`]

| Target | Facts in closure | Writable inputs | From estimator-only modules |
|---|---:|---:|---:|
| `/totalTax` | 651 of 1,012 | 114 | 36 |
| `/totalOwed` | 726 | 118 | 36 |

- **None** of `withholdingCalculations`, `splitWithholdingCalculations`, `w4`, `pensionForms` is reachable from the tax totals. They can be left out of a return calculator entirely.
- The 36 estimator facts that are reachable are pay-period projections in `payPeriodCalculations.xml` (jobs) and `pensionPayPeriodCalculations.xml` (pensions). They are reached through exactly one door: `/jobs/*/income` (and `/pensions/*/income`).
- Full list of the 118 inputs: `generated/liability_inputs.md`. Per-target module breakdown: `generated/closure_report.md`.
- **Corrected by T-ENG-04 (2026-11-17) [VERIFIED by `tools/audit/dictionary-graph.mjs`].** The Python tool read relative paths inside `<Filter>` as top-level paths and never followed a filtered collection back to its base collection, so it missed seven inputs: `/jobs`, `/pensions`, `/selfEmploymentSources`, `/socialSecuritySources` and the three `filerAssignment` members. Our own reader gives `/totalTax` 665 facts and 121 inputs, and `/totalTax`, `/totalOwed` and `/totalRefund` together 741 facts and **125 inputs** (D-94). Every input in the old list is in the new one, and every old dependency that names a declared fact is also an edge in the new graph. Per-fact results: `generated/v1_closure_audit.json`.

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

**Empty collections [VERIFIED by T-ENG-04].** A writable collection that was never written (`/pensions`, `/selfEmploymentSources`, `/socialSecuritySources`, or `/jobs` with no W-2) has no value, so every total that depends on it is incomplete. `graph.set(path, '')` is rejected (`UnsupportedTypeError`) and an array throws. Adding one item and deleting it leaves a complete empty collection, `Collection(Vector())`. With that and every input in `tools/audit/v1-input-plan.json` written, all 741 facts behind the totals were complete in 300 synthetic households.

**Facts that throw when read alone [VERIFIED by T-ENG-04].** Six self-employment health insurance lines (`/selfEmploymentHealthInsuranceDeductionForm7206Line6` to `Line14`) throw "Division by zero" when read directly with no self-employment income. Their consumer never reads them in that case, so the totals are unaffected. A trace (T-ENG-08) must not read facts outside the branch the engine took.

## 7. Estimator assumptions that differ from a filed return

These are the places where the estimator's model is not the return's model. Rows 1 to 14 were found by reading or running the rules before T-ENG-04. T-ENG-04 (2026-11-17) then classified every one of the 741 facts behind the totals; rows 15 to 24 came from that audit, row 25 from T-ENG-03, and rows 9 to 11 and 14 were updated by it. The per-fact table is `docs/reports/T-ENG-04-audit.md`.

| # | Fact(s) | What the estimator does | What a return needs | Status |
|---|---|---|---|---|
| 1 | `/ordinaryDividendsIncome`, `/qualifiedDividendsIncome` | **Adds both** into income (`income.xml` lines 606 to 607) | 1099-DIV box 1a already includes box 1b. Set ordinary = box 1a − box 1b, qualified = box 1b. | **[VERIFIED]** Naive mapping double counts: spike case E-naive gives income 50,000 instead of 45,000. |
| 2 | `/totalPayments` | Estimated payments + Social Security benefit withholding + refundable credits. Description: "Does not include taxes withheld from W-2 Jobs or Pensions". | Form 1040 total payments include W-2 box 2 and 1099 box 4 withholding. Add them outside or in an overlay. | **[VERIFIED]** Handled by the overlay (T-ENG-06, D-103): lines 25a to 37 are our own facts. |
| 3 | `/totalOwed`, `/totalRefund` | `/totalTax − /totalPayments`, so they ignore W-2 withholding | Refund or amount owed must subtract withholding too | **[VERIFIED]** Handled by the overlay (T-ENG-06, D-103): lines 25a to 37 are our own facts. |
| 4 | `/jobs/*/overtimeCompensationTotal` + `/jobs/*/overtimeCompensationRate` | User gives total overtime pay; the engine deducts 1/3 of it at 1.5x or 1/4 at 2x (`/jobs/*/deductibleOvertimeCompensation`) | W-2 box 12 code TT already reports the qualified (premium) amount. Either replace that fact with a direct input, or feed total = 3 × TT at `onePointFive`. | **[VERIFIED]** engine behaviour (case F). Mapping from TT is **[ASSUMED]**; confirm with Schedule 1-A instructions. |
| 5 | `/jobs/*/qualifiedTipIncome` | User types qualified tips | W-2 box 12 code TP is cash tips reported to the employer; qualification also depends on the occupation code in box 14b. | Engine behaviour **[VERIFIED]** (case D). Mapping **[ASSUMED]**. |
| 6 | `/ctcEligibleDependents`, `/odcEligibleDependents`, `/eitcQualifyingChildren` | User types counts | Eligibility per person (age, relationship, residency, SSN, support). Not in these rules. Direct File has 2024 eligibility logic. | **[VERIFIED]** that the inputs are counts |
| 7 | `/jobs/*/income` | Subtracts pre-tax contributions from gross pay | Box 1 is already net. Leave contribution fields empty. | **[VERIFIED]** by reading |
| 8 | `/today` | Real date unless overridden | Must be pinned to the tax year | **[VERIFIED]** |
| 9 | Additional Medicare Tax, FICA facts (`/socialSecurityTaxesWithheld`, `/medicareTaxesWithheld`) | Form 8959 line 1 is `/jobsIncomeTotal` (box 1). Social Security and Medicare tax are the employee rates times box 1 | A return uses actual box 4, 5, 6 amounts (Form 8959) | **[VERIFIED by T-ENG-04]** Additional Medicare Tax is refused by the D-60 ceiling (see row 22). The FICA estimate is read only by Schedule 8812 Part II-B (row 16). **Patched** by P-03 (T-ENG-15, 2026-11-19): the shipped dictionary no longer reads the estimate. |
| 10 | Net investment income tax | `/totalInvestmentIncomeForm8960Line8` adds taxable interest and `/ordinaryDividendsIncome`, not `/qualifiedDividendsIncome`. With ordinary = box 1a − box 1b, box 1b is left out | Form 8960 includes all dividends | **[VERIFIED by T-ENG-04]** Zero when AGI is at or under the threshold, so the D-60 ceiling refuses every case where it applies. Patch before the ceiling could be lifted. |
| 11 | `/odcDependentGrossIncomeThreshold` | Tagged `<TaxYear>2025</TaxYear>` with value 5,200 | Needs the 2026 figure | **[VERIFIED by T-ENG-04]** No rule reads it, so it changes no amount. The dependents checklist (T-SCOPE-03) must take the 2026 figure from the verifier. |
| 12 | Fact descriptions cite old line numbers (for example `/totalTax`: "Form 1040 Line 24", `/agi`: "line 11") | Written against an earlier form layout | 2026 draft form has 11a/11b, 12a to 12f, 13a/13b, 24a to 24c, 25a to 25d, 32a to 32c | **[VERIFIED]** descriptions; 2026 lines are machine-read, see `FORM_1040_2026_LINES.md` |
| 13 | Senior deduction | Requires `/primaryTaxpayerElectsForSeniorDeduction = true` in addition to age 65+ | Same in substance (self-certification of eligibility) | **[VERIFIED]** case G |
| 14 | Tips and overtime | Gated by filing status only (married filing separately is ineligible per the rule descriptions citing Notice 2025-69). `/jobs/*/eligibleForNoTaxOnTips` and `/jobs/*/eligibleForNoTaxOnOvertime` are declared, but no rule reads them | Same | **[VERIFIED by T-ENG-04]** This corrects the 2026-11-16 entry, which said the two flags gate the deductions. |
| 15 | `/minimumStandardDeduction` (filer who can be claimed as a dependent) | Greater of 1,350 and `/incomeTotal` + 450, plus the additional amounts | The greater of $1,350 or "the sum of $450 and the individual's earned income" (Rev. Proc. 2025-32 p.18, §3.14(2), final), so interest and dividends do not count | Formula **[VERIFIED]**; law **[VERIFIED]** from the Rev. Proc., found in the T-VER-01 review. **Patched** by P-01 (T-ENG-16, 2026-11-17): the shipped dictionary reads `/earnedIncomeTotal`. On a joint return that is both spouses' earned income, as line 1z is; the 2026 worksheet text is for T-SCOPE-01 to quote. |
| 16 | Schedule 8812 Part II-B (`/maximumActc`, `/ficaAndSETaxDeductionExcessOverEITC`) | With three or more children, the larger of Part II-A and (estimated FICA − earned income credit). D-53 switches the credit off, so nothing is subtracted | Actual boxes 4 and 6, and the real earned income credit | **[VERIFIED]** formula and, by changing `/eitcQualifyingChildren`, that the credit feeds `/additionalCtc`. **Patched** by P-03 (T-ENG-15, D-116): `/withheldFICA` is the rounded sum of W-2 boxes 4 and 6 over every job (overlay members `/jobs/*/w2SocialSecurityTaxWithheld` and `/jobs/*/w2MedicareTaxWithheld`), so H51 gives 1,929 as the verifier expects. The earned income credit stays switched off (D-53). The IRS scenarios have no boxes 4 and 6, so `test:irs` keeps the upstream fact for this one path (`irsScenariosUseUpstream`). |
| 17 | `/totalAdditionalTaxesOwed` (Schedule 2 line 3) | Hard-coded 0: no alternative minimum tax, no excess advance premium tax credit repayment | Form 6251 and Form 8962 where they apply | **[VERIFIED]** Premium tax credit is refused (1095-A). Whether AMT can apply in v1 scope is for T-SCOPE-01 to cite. |
| 18 | `/schedule3Line11` (excess Social Security tax withheld) | Hard-coded 0 | A credit when two or more employers withheld over the wage base | **[VERIFIED]** Class C in SCOPE.md section 4. |
| 19 | `/creditLimitWorksheetALine4` | Hard-coded 0 inside the child credit limit | Whatever line 4 of Credit Limit Worksheet A holds in 2026 | **[VERIFIED]** that it is 0. T-SCOPE-03 to quote the line. |
| 20 | `/eligibleTaxpayersForSeniorDeduction` | Its fifth case counts the secondary filer's age and election for any filing status | Only a spouse on a joint return | **[VERIFIED]** Handled by the adapter: write every secondary-filer answer as false unless married filing jointly (D-96). |
| 21 | `/standardDeductionWillBeUsed` | Reads `/wantsStandardDeduction` only for married filing separately; otherwise compares itemized with standard | Same | **[VERIFIED]** With itemized deductions pinned at zero the standard deduction is always used. |
| 22 | Additional Medicare Tax and the D-60 ceiling | Threshold by filing status applied to box 1 | Box 5; for a joint return, combined **[ASSUMED]** until T-SCOPE-05 cites Form 8959 | **[VERIFIED]** formula. D-60 tests one person's box 5; if the joint threshold is on combined wages, a couple over it with AGI under 250,000 would get through. D-95. |
| 23 | Tips and overtime phase-out | `StepwiseMultiply(excess, 100/1000)`: the excess is rounded down to whole thousands | Schedule 1-A wording | **[VERIFIED]** formula. T-SCOPE-02 to confirm that a partial 1,000 does not count. |
| 24 | `/jobs/*/income` under the D-50 device | Projection + year to date + future bonus − pre-tax deductions | Box 1 | **[VERIFIED by T-ENG-04]** Equals box 1 for every job in 300 households. Changing pay frequency, pay dates, the all-year flag or `/overrideDate` changes no amount; `totalFutureBonus` and the pre-tax `ToDate` fields do, so they must stay 0. |
| 25 | Rounding of line amounts | `/jobsIncomeTotal` and the interest and dividend inputs keep their cents, and `/tentativeTaxFromTaxableIncome` can carry cents on the qualified dividends worksheet path; `/incomeTotal` (added with cents, then rounded), `/agi`, `/taxableIncome` and `/totalTax` come out as whole dollars | A whole-dollar filer rounds every line, adding with cents and rounding only the total of a line that adds (I1040-2025 p.23, D-97) | **[VERIFIED by T-ENG-03]** on the rounding fixtures H64 to H66 the totals equal the verifier's whole-dollar results; their wage, interest and dividend lines differ only by the rounding. H45's line 16 is $5,841 where `/tentativeTaxFromTaxableIncome` is 5,840.50; its total tax agrees. The output mapping must round line amounts (T-ENG-10, T-ENG-05). **Settled by T-ENG-05 (D-105):** the adapter writes lines 2a, 2b, 3a and 3b whole; line 1a and line 16 keep cents in the engine and the output mapping rounds them. |
| 26 | Totals over rounded lines | `/incomeTotal` adds the income lines with their cents and rounds once | A whole-dollar filer adds lines that are already whole dollars (I1040-2025 p.23, D-97) | **[VERIFIED by T-ENG-10]** Single, wages 30,000.50 and taxable interest 100.50: lines 1a and 2b round to 30,001 and 101, so the filer's line 9 is 30,102, while `/incomeTotal` is 30,101 and `/agi` and `/taxableIncome` follow it (14,001 against 14,002). Two lines at .49 go the other way. No hand fixture hits this. A dollar of taxable income can cross a Tax Table row. T-ENG-05 decides; the output mapping shows the engine's totals unchanged (D-104). **Fixed by T-ENG-05 (D-105):** with lines 2a to 3b written whole, wages are the only line with cents and one rounding at line 9 matches the filer; 4,970 seeded households agree (`docs/reports/T-ENG-05-rounding.md`). |
| 27 | Senior deduction phase-out | `/phaseOutAmountSeniorDeduction` = 0.06 × excess × people, rounded only in `/seniorDeduction` | Schedule 1-A line 40 (6% of line 39) is a line of its own, rounded before line 41 subtracts it from $6,000 (SCH1A-2026-DFT p.4; D-97) | **[VERIFIED by T-ENG-05]** a dollar high when line 40 ends in exactly 50 cents (6 of 4,970 seeded households). Patch P-02. |

## 8. 2026 constants found in the IRS rules [VERIFIED by parsing; these are what the IRS code says, not an independent check of the law]

| Item | Value |
|---|---|
| Standard deduction | 16,100 single / married separately; 32,200 joint / surviving spouse; 24,150 head of household |
| Additional standard deduction (65+ or blind), each | 2,050 single or head of household; 1,650 married |
| Dependent filer minimum standard deduction | greater of 1,350 or income + 450. Upstream adds **total** income; patch P-01 makes it earned income (section 7 row 15) |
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

New facts can be added by including another module in the merge. A new fact may depend on any existing fact. Redefining an existing path was **not tested**; a duplicate path is treated as an error.

**Replacing an upstream fact [VERIFIED by T-ENG-16].** `scripts/build-dictionary.mjs` writes the unmodified merge to `dist/dictionary.upstream.xml` and the shipped dictionary to `dist/dictionary.xml`: the same merge with each fact listed in `packages/engine/rules-patches.json` swapped in place for the one fact in its replacement module (`packages/engine/rules-patches/`), after an XML comment naming the patch. The build stops if the upstream fact is missing, duplicated, in another module, or no longer hashes to the recorded `upstreamFactSha256` (a new upstream release), and if a replacement module holds anything but one fact with that path. The engine loads the result unchanged, and the swapped fact keeps its place and module. D-99.

**Overlay modules [VERIFIED by T-ENG-06].** The build appends each module in `packages/engine/rules-overlay/` after the patches, under a `<!-- module: overlay/<name> -->` comment, and stops if an overlay fact reuses a path. A module of ours can declare a member of an upstream collection (`/jobs/*/w2FederalIncomeTaxWithheld`) and the engine accepts it. Fact Graph `<Round>` rounds half up, as the Form 1040 instructions round: two W-2 box 2 amounts adding to 300.50 give line 25a of 301, and 300.49 gives 300 (`tests/overlay.test.mjs`). D-103.
