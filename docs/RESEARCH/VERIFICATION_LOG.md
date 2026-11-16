# Verification log

What was actually run on 2026-11-16, with results. Anything not listed here was not run.

## V-01. IRS 2026 rules load and compute in plain JavaScript

- **How:** `cd SPIKE && node merge-facts.mjs && node run-cases.mjs` (Node 22.23.4, no dependencies).
- **Result:** 43 modules merged, dictionary loaded in 824 ms, eight cases, all pass. Full output: `SPIKE/expected-output.txt`.
- **Rules used:** unmodified, pinned at TWE commit `31e040b58d`.

| Case | Inputs | Hand calculation | Engine `/totalTax` |
|---|---|---|---|
| A | Single, taxable interest 60,000 | 60,000 − 16,100 = 43,900. Table midpoint 43,925. 1,240 + 12% × (43,925 − 12,400) = 5,023 | 5,023.00 |
| B | Single, wages 85,000 | 68,900, midpoint 68,925. 5,800 + 22% × (68,925 − 50,400) = 9,875.50, rounds to 9,876 | 9,876.00 |
| C | Joint, wages 60,000 + 40,000, two CTC children | 100,000 − 32,200 = 67,800, midpoint 67,825. 2,480 + 12% × 43,025 = 7,643. Less 2 × 2,200 = 3,243 | 3,243.00 (credits 4,400) |
| D | Single, wages 50,000 incl. 10,000 qualified tips | 50,000 − 16,100 − 10,000 = 23,900, midpoint 23,925. 1,240 + 12% × 11,525 = 2,623 | 2,623.00 (tip deduction 10,000) |
| E-naive | Single, wages 40,000, dividends "ordinary 5,000" and "qualified 5,000" | Shows the trap: engine adds both | 3,223.00 with income 50,000 (wrong for a return) |
| E-correct | Same, ordinary 0, qualified 5,000 | Income 45,000, taxable 28,900. Ordinary part 23,900 taxed 2,623; qualified part in 0% band | 2,623.00 |
| F | Single, wages 60,000 incl. 6,000 total overtime at 1.5x | Deduction 6,000 / 3 = 2,000. Taxable 41,900, midpoint 41,925. 1,240 + 12% × 29,525 = 4,783 | 4,783.00 (overtime deduction 2,000) |
| G | Single, 65+, wages 40,000, senior deduction | Standard 16,100 + 2,050 = 18,150; senior 6,000. Taxable 15,850, midpoint 15,875. 1,240 + 12% × 3,475 = 1,657 | 1,657.00 |

**What this proves:** the engine and rules run locally; brackets, standard deduction, Tax Table rounding, Child Tax Credit, tips, overtime and senior deductions behave as the hand calculations expect on these cases.
**What it does not prove:** correctness on phase-outs, EITC, the refundable child credit, married-separately rules, dependents' standard deduction, high incomes, or any combination not listed.

## V-02. PolicyEngine US computes tax year 2026 and agrees except for Tax Table rounding

- **How:** `pip install policyengine-us` in a fresh venv (version 2.138.1), then `SPIKE/policyengine/pe_cases.py`. Output: `SPIKE/policyengine/expected-output.txt`.

| Case | PolicyEngine income tax | IRS engine | Difference | Cause |
|---|---:|---:|---:|---|
| A | 5,020 | 5,023 | 3 | PolicyEngine applies rates to exact taxable income; a return under $100,000 uses the Tax Table midpoint |
| B | 9,870 | 9,876 | 6 | same |
| C | 3,240 (7,640 before credits, CTC 4,400) | 3,243 | 3 | same |
| E-correct | 2,620 | 2,623 | 3 | same |

PolicyEngine's standard deduction (16,100 / 32,200), taxable income and CTC (4,400) match exactly.
**Consequence:** "dollar-exact agreement" with PolicyEngine is impossible below $100,000 of taxable income without normalising for the Tax Table. The comparison must be on taxable income and credits exactly, and on tax within the table-rounding band, or must re-apply the table rule to PolicyEngine's taxable income.

## V-03. Dependency analysis of the IRS rules

- **How:** `python3 SPIKE/tools/fact_inventory.py SPIKE/vendor/irs-twe/facts RESEARCH/generated`
- **Result:** 1,012 facts, 43 modules, 128 year-tagged. Closure of `/totalTax`: 651 facts, 114 writable inputs, 36 facts from estimator-only modules (all pay-period projections), 0 unresolved paths. Closure of `/totalOwed`: 726 facts.
- **Caveat:** the resolver handles relative paths, collection aliases (`/jobsAssignedToSelf` and similar) and `Day` sub-paths. It is a static read of the XML, not the engine's own resolution. The engine reports 1,013 paths versus 1,012 parsed; the one-off difference was not chased.

## V-04. Repos read

All five repos shallow-cloned and inspected; see `REPO_SURVEY.md`. Licence files read directly.

## V-05. Not done (do not assume these)

- **IRS UAT scenarios were not reproduced.** The 86 scenarios need the 598-line `Scenario.scala` mapping ported to JavaScript. That is task T-ENG-02 and the Day-2 gate.
- No browser run. The same bundle runs in browsers on the IRS site, but this project has only run it in Node.
- No model was downloaded or run. No extraction was tested.
- The 2026 Form 1040 line list was read by an automated summariser from an IRS test-scenario PDF, not by a person.
- IRS ATS scenarios were not opened one by one. The one that was machine-read (scenario 6) showed **blank** computed lines on Form 1040: it supplies inputs, not answers.
- No legal review of any kind.
