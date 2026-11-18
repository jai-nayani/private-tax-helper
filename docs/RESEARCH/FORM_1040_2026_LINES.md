# 2026 Form 1040 lines and their link to the IRS rules

## How this list was obtained

The draft 2026 Form 1040 could not be fetched directly. The line list below was produced by an automated summariser reading IRS ATS test scenario 6 (`1040-mef-ats-scenario-6-09222026.pdf`), which contains the draft form. **Status: machine-read from a draft. Verify every line id against the final 2026 Form 1040 on irs.gov before using it in the product.** The IRS draft directory listed `f1040--dft.pdf` dated 2026-09-17.

The numbering differs from 2024 and earlier: AGI is 11a (page 1) and 11b (page 2); the deduction block is 12a to 12f; Schedule 1-A feeds 13a; total tax is 24a to 24c; withholding is 25a to 25d; refundable credits end at 32a to 32c. **The IRS rule descriptions still cite older numbers** (for example `/totalTax` says "Form 1040 Line 24"), so never copy a line number out of a rule description.

## Line list (draft)

| Line | Meaning | In v1? | Fact path or source | Mapping status |
|---|---|---|---|---|
| 1a | Wages from W-2 box 1 | Yes | sum of W-2 box 1 (`/jobsIncomeSelf` + `/jobsIncomeSpouse`) | ASSUMED |
| 1b to 1i | Other wage items (household wages, unreported tips, Medicaid waiver, dependent care benefits, adoption benefits, Form 8919, other earned income, combat pay election) | No, refuse if present | n/a | n/a |
| 1z | Total of 1a to 1h | Yes (equals 1a in v1) | same as 1a | ASSUMED |
| 2a | Tax-exempt interest | Shown only | `/taxExemptInterestIncome` | ASSUMED |
| 2b | Taxable interest | Yes | `/taxableInterestIncome` | VERIFIED that the fact description says line 2b |
| 3a | Qualified dividends | Yes | `/qualifiedDividendsIncome` | VERIFIED description |
| 3b | Ordinary dividends (total, includes 3a) | Yes | `/totalOrdinaryDividends` (overlay, T-ENG-10) = `/ordinaryDividendsIncome` + `/qualifiedDividendsIncome`, the 1099-DIV box 1a total. **Not `/ordinaryDividendsIncome`,** which in the engine holds only the non-qualified part | VERIFIED trap |
| 3c | Child's dividends checkbox | No | n/a | n/a |
| 4a to 4c | IRA distributions | No | `/preTaxRetirementAccountIncome` exists for later | n/a |
| 5a to 5c | Pensions and annuities | No | pensions collection exists for later | n/a |
| 6a to 6d | Social Security benefits | No | `socialSecurity.xml` exists for later | n/a |
| 7a, 7b | Capital gain or loss | Open (capital gain distributions only) | `/longTermCapitalGainsIncome`; zero for every household that gets amounts while box 2a is refused (T-ENG-10) | ASSUMED |
| 8 | Additional income from Schedule 1 | No (zero) | n/a | n/a |
| 9 | Total income | Yes | `/incomeTotal` | ASSUMED |
| 10 | Adjustments from Schedule 1 | Zero in v1 | `/adjustmentsToIncome` | VERIFIED description says line 10 |
| 11a, 11b | Adjusted gross income | Yes | `/agi` | VERIFIED description (says line 11) |
| 12a to 12d | Checkboxes: can be claimed as dependent, spouse itemizes, dual-status, 65+/blind | Yes for 12a and 12d | `/primaryFilerIsClaimedOnAnotherReturn`, `/primaryFilerAge65OrOlder`, `/primaryFilerIsBlind` and spouse equivalents | ASSUMED |
| 12e | Standard or itemized deduction | Yes (standard) | `/standardOrItemizedDeduction` (or `/standardDeduction`) | VERIFIED description says line 12 |
| 12f | Charitable deduction for non-itemizers | Open | `nonItemizerCharitableDeduction.xml` | ASSUMED |
| 13a | Additional deductions from Schedule 1-A | Yes | `/oB3Deductions` ("sum of all OB3 below the line deductions"); components `/qualifiedTipDeduction`, `/overtimeCompensationDeduction`, `/seniorDeduction`, vehicle loan interest | ASSUMED that `/oB3Deductions` equals line 13a; check whether it includes 12f |
| 13b | Qualified business income deduction | No | `/qualifiedBusinessIncomeDeduction` | n/a |
| 14 | Sum of 12e, 12f, 13a, 13b | Yes | `/totalDeductions` | ASSUMED |
| 15 | Taxable income | Yes | `/taxableIncome` | VERIFIED by cases |
| 16 | Tax | Yes | `/tentativeTaxFromTaxableIncome` | VERIFIED by cases |
| 17 | Schedule 2, line 3 (AMT, excess premium credit repayment) | No | n/a | n/a |
| 18 | 16 + 17 | Yes | `/totalTentativeTax` | ASSUMED |
| 19 | Child tax credit / credit for other dependents | Yes | `/totalCtcAndOdc` | VERIFIED description (Schedule 8812 line 14) |
| 20 | Schedule 3, line 8 | Zero in v1 | `/schedule3NonRefundableCreditsTotal` | ASSUMED |
| 21 | 19 + 20 | Yes | `/totalNonRefundableCredits` | VERIFIED description says line 21 |
| 22 | 18 − 21 (not below zero) | Yes | `/tentativeTaxNetNonRefundableCredits` | ASSUMED |
| 23 | Other taxes from Schedule 2, line 21 | Zero in v1 (refuse if not) | `/totalOtherTaxes` | ASSUMED |
| 24a | Total tax | Yes | `/totalTax` | VERIFIED description (says line 24) |
| 24b | Form 1062 amount | No | n/a | Unknown form; look it up |
| 24c | 24a + 24b | Yes (equals 24a) | same | ASSUMED |
| 25a | Federal income tax withheld, W-2 | Yes | `/federalIncomeTaxWithheldW2` (overlay, T-ENG-06): sum of W-2 box 2, rounded as a total | Line read from the draft form PDF by T-ENG-06 |
| 25b | Federal income tax withheld, 1099 | Yes | `/federalIncomeTaxWithheld1099` (overlay): sum of 1099-INT and 1099-DIV box 4, rounded as a total | Line read from the draft form PDF by T-ENG-06 |
| 25c | Withheld, other forms | No | n/a | n/a |
| 25d | 25a + 25b + 25c | Yes | `/federalIncomeTaxWithheldTotal` (overlay) | Line read from the draft form PDF by T-ENG-06 |
| 26 | Estimated tax payments | Open | `/totalEstimatedTaxesPaid` | VERIFIED description says line 26 |
| 27a to 27c | Earned income credit and related boxes | Open | `eitc.xml` | n/a |
| 28 | Additional child tax credit | Yes | `/additionalCtc` | VERIFIED description says line 28 |
| 29 | Refundable American opportunity credit | No | n/a | n/a |
| 30 | Refundable adoption credit | No | n/a | n/a |
| 31 | Schedule 3, line 15 | No | `/schedule3OtherPaymentsAndRefundableCreditsTotal` | n/a |
| 32a | Sum of 27a, 28, 29, 30, 31 | Yes | `/totalRefundableCredits` (description says line 32) | ASSUMED |
| 32b | Schedule 3-A amount | No | n/a | New 2026 schedule ("Federal Public Benefit" per the draft forms list); look it up |
| 32c | 32a − 32b | Yes (equals 32a) | same | ASSUMED |
| 33 | Total payments | Yes | `/returnTotalPayments` (overlay) = 25d + upstream `/totalPayments` (26 + 32 + Social Security withholding, refused in v1) | Line read from the draft form PDF by T-ENG-06 |
| 34 | Overpayment | Yes | `/returnOverpayment` (overlay): 33 − 24c if positive | Line read from the draft form PDF by T-ENG-06 |
| 35a | Refund | Yes | adapter | n/a |
| 35b to 35d | Bank details | No | n/a | Never collect |
| 36 | Applied to 2027 estimated tax | No | n/a | n/a |
| 37 | Amount you owe | Yes | `/returnAmountOwed` (overlay): 24c − 33 if positive | Line read from the draft form PDF by T-ENG-06 |
| 38 | Estimated tax penalty | No, state that it is not calculated | n/a | n/a |

## IRS ATS scenarios for tax year 2026

Page: `https://www.irs.gov/e-file-providers/tax-year-2026-form-1040-series-and-extensions-modernized-e-file-mef-assurance-testing-system-ats-information` (last updated 2026-11-03 per the page; ATS opened 2026-10-13).

| Scenario | Form | Forms included (where read) | v1 relevance |
|---|---|---|---|
| 1 | 1040 | not read | check |
| 2 | 1040 | includes the draft Form 1040 pages | check |
| 3 | 1040 | 1099-R, Schedules 1, 2, D, E | out of scope |
| 4 | 1040 | W-2, Schedules 1, 3, 3-A, Form 2441 | partly |
| 5 | 1040 | not read | check |
| 6 | 1040 | W-2 (with a box 12 code TT entry), W-2G, Schedule 1, Schedule E; filer can be claimed as a dependent | partly; useful as a TT example |
| 7 | 4868 | extension | no |
| 8, 9 | 1040-SS | territories | no |
| 12, 13, 14 | 1040 | "tentatively available" 2026-11-01 and 2026-12-13 | check when published |

**Important:** in the machine read of scenario 6 the numbered Form 1040 lines were blank. ATS scenarios appear to supply inputs for software to compute from, not an answer key. Earlier in the conversation they were described as "filled-in sample returns"; treat that as unconfirmed.
