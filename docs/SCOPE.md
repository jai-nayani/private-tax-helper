# Scope of version 1: what is covered, what is refused, and how the app tells

> **Changes decided 2026-11-16 (`DECISIONS.md`), not yet folded into the tables below (task T-SCOPE-08):**
> - Married filing separately and qualifying surviving spouse: **refused** (D-44). Covered statuses are single, married filing jointly and head of household. Head of household needs its own checklist (D-59).
> - W-2 box 12 codes TP and TT: **refused** until the qualification rule is cited and the architect lifts D-45.
> - Income ceiling: refuse on AGI above 200,000 (250,000 joint), on one person's box 5 total above 200,000, or on box 6 above 1.45% of box 5 beyond rounding, once the thresholds are cited (D-60).
> - Earned income credit: class C with a prominent notice; the engine's own credit is switched off (D-46, D-53).
> - Every class C row needs a cited argument that ignoring the item can only raise tax, and a class C result is worded as a bound (D-62).
> - The refundable child credit with three or more children is computed from W-2 boxes 4 and 6 (Schedule 8812 Part II-B; T-ENG-15, D-116).

Status: proposal. The owner agreed the headline scope in conversation (federal, tax year 2026, W-2, 1099-INT, 1099-DIV, standard deduction, dependents, tips and overtime). The detailed tables below were written afterwards and have **not** been reviewed by the owner or a tax professional.

Form box numbers and code meanings in this file are from memory of long-standing form layouts. **[ASSUMED]** Every row must be checked against the 2026 form instructions before it becomes a rule (task T-SCOPE-01).

## 1. The rule for anything outside scope

| Class | When | What the app does |
|---|---|---|
| **R, refuse** | Ignoring the item could make the result too low, or change it in a way we cannot bound | No number is shown. The item is named, with a one-line reason and what to do instead. |
| **C, conservative with notice** | Ignoring the item can only make the tax shown too high (a benefit we do not calculate) | The number is shown, labelled as possibly higher than the real figure, with the item named. |
| **I, informational** | The item does not affect the federal calculation in scope | Accepted silently or with a short note. |
| **K, check** | A value looks inconsistent | Flagged on the confirm screen; the user corrects or confirms. |

Never a fourth behaviour. In particular, never drop an unsupported item silently.

## 2. Covered in v1

| Area | Covered | Engine input |
|---|---|---|
| Tax year | 2026 only | `/taxYear` is 2026 in the rules |
| Jurisdiction | Federal only | n/a |
| Filing status | Single, married filing jointly, head of household, qualifying surviving spouse, married filing separately (with the limits in section 3) | `/filingStatus` |
| Age and blindness | Additional standard deduction | `/primaryFilerAge65OrOlder`, `/primaryFilerIsBlind`, spouse equivalents |
| Filer who can be claimed as a dependent | Limited standard deduction | `/primaryFilerIsClaimedOnAnotherReturn` |
| Wages | W-2 box 1 | one job per W-2, `yearToDateIncome` |
| Interest | 1099-INT boxes 1, 3, 8 | `/taxableInterestIncome`, `/taxExemptInterestIncome` |
| Dividends | 1099-DIV boxes 1a, 1b | `/ordinaryDividendsIncome` (= 1a − 1b), `/qualifiedDividendsIncome` |
| Deduction | Standard deduction | upstream |
| 2026 deductions | Qualified tips, qualified overtime, senior deduction | upstream modules |
| Credits | Child Tax Credit, credit for other dependents, refundable additional child tax credit | `/ctcEligibleDependents`, `/odcEligibleDependents` |
| Payments | Federal withholding from W-2 box 2 and 1099 box 4 | overlay |
| Result | Total tax, total payments, refund or amount owed | overlay |

Verified by running: wages, interest, qualified dividends, standard deduction, age-65 addition, Child Tax Credit, tips, overtime, senior deduction (cases A to G in `RESEARCH/VERIFICATION_LOG.md`). Not yet exercised: head of household, surviving spouse, married separately, dependent filer, blindness, credit for other dependents, the refundable child credit, phase-outs.

## 3. Household situations

| Situation | Class | Detection | Note |
|---|---|---|---|
| Total income above 200,000 (250,000 joint; 125,000 separately) | R | computed from confirmed documents | Proposed ceiling (decision A-11). Avoids Additional Medicare Tax, net investment income tax, and the tips, overtime and child-credit phase-outs at the top end, none of which has been tested. |
| Married filing separately and spouse itemizes | R | question | Standard deduction is not available in that case. [ASSUMED] |
| Married filing separately with tips or overtime codes | handled upstream (deduction denied) | automatic | Rule descriptions cite Notice 2025-69. [VERIFIED that the gate exists] |
| Nonresident or dual-status alien | R | question | Different form |
| Filer can be claimed as a dependent **and** has interest or dividends above the "kiddie tax" threshold | R | computed + question | Threshold not looked up [OPEN] |
| Self-employment, gig or contract income (1099-NEC, 1099-K, 1099-MISC) | R | screening question; document type | |
| Sold stocks, funds, crypto or other assets (1099-B, 1099-DA) | R | screening question; document type | |
| Unemployment (1099-G) | R in v1 | screening; document type | Cheap to add later |
| Social Security benefits (SSA-1099) | R in v1 | same | |
| Retirement distributions (1099-R) | R in v1 | same | |
| Marketplace health insurance (1095-A) | R | screening question | Reconciliation can add tax |
| Health savings account activity (W-2 code W, 1099-SA) | R | box 12 code; screening | Requires its own form |
| Rental, royalty, partnership, S-corporation, trust income | R | screening | |
| Foreign income, foreign accounts, living abroad | R | screening | |
| Household employees; alimony; gambling winnings (W-2G); other income | R | screening | |
| Wants to itemize deductions | C | question | Using the standard deduction can only overstate tax |
| May qualify for the earned income credit (earned income and AGI under the 2026 limits in the IRS rules) | C, shown prominently | computed | Can be worth thousands. Strong candidate for v1.1. |
| Made estimated tax payments or applied last year's refund | C, or support via `/totalEstimatedTaxesPaid` | question | Supporting it is a single input |
| Education expenses, child care expenses, retirement contributions, student loan interest, charitable gifts, vehicle loan interest | C | screening | Each is a credit or deduction not calculated in v1 |
| Estimated-tax penalty | I, stated | always | "We do not calculate any underpayment penalty." |
| State and local returns | I, stated | always | "Federal only." |

**Screening questions** come first, before any upload, as one short yes/no list. A "yes" on an R item ends the flow politely before the user spends time uploading.

## 4. Form W-2

| Box | v1 handling | Class |
|---|---|---|
| a to f (identifiers, names, addresses) | Not needed. Do not store. Employer name may be shown for the user's own reference. | I |
| 1 Wages | Used | covered |
| 2 Federal income tax withheld | Used | covered |
| 3, 4 Social Security wages and tax | Cross-check only. If one person's box 4 total across employers exceeds 6.2% × 184,500 = 11,439.00, they may be owed a credit we do not calculate. | K; C when exceeded |
| 5, 6 Medicare wages and tax | Cross-check only. Wages over 200,000 bring Additional Medicare Tax; covered by the income ceiling. | K |
| 7 Social Security tips | Cross-check against code TP | K |
| 8 Allocated tips | Refuse if greater than zero | R |
| 10 Dependent care benefits | Refuse if greater than zero | R |
| 11 Nonqualified plans | Refuse if greater than zero | R |
| 12 codes | See next table | varies |
| 13 Statutory employee | Refuse if checked | R |
| 13 Retirement plan | Informational in v1 | I |
| 13 Third-party sick pay | Flag | K |
| 14a Other | Ignored for federal purposes; shown | I |
| 14b Tipped occupation code (new for 2026) | Needed to decide whether tips qualify | covered, rule [OPEN] |
| 15 to 20 State and local | Ignored | I |
| Form W-2c (corrected) | Refuse | R |

### Box 12 codes

| Code | Meaning (from memory) | Class |
|---|---|---|
| TP | Total cash tips reported to the employer (new 2026) | covered |
| TT | Qualified overtime compensation (new 2026) | covered |
| TA | Employer contributions to a Trump account (new 2026) | [OPEN]: look up the 2026 instructions before classifying |
| D, E, F, G, H, S, AA, BB, EE | Retirement plan deferrals and Roth contributions | I (they matter for the saver's credit, which is class C) |
| DD | Cost of employer health coverage | I |
| C | Taxable group-term life insurance (already in box 1) | I |
| P | Moving expense reimbursements (armed forces) | I |
| A, B, M, N | Uncollected Social Security or Medicare tax | R |
| W | Employer contributions to a health savings account | R |
| T | Adoption benefits | R |
| R | Archer MSA contributions | R |
| Q | Nontaxable combat pay | R |
| K | Excise tax on excess parachute payments | R |
| Z | Deferred compensation income under section 409A | R |
| V | Income from exercise of nonstatutory stock options | K, and ask about stock sales |
| J, L, Y, FF, GG, HH, II and any other | Look up | R until classified |

Rule: **an unrecognised code is refused**, never ignored.

## 5. Form 1099-INT

| Box | v1 handling | Class |
|---|---|---|
| 1 Interest income | Used | covered |
| 2 Early withdrawal penalty | Not calculated (it is a deduction) | C; cheap to support later |
| 3 Interest on US savings bonds and Treasury obligations | Added to taxable interest | covered [ASSUMED] |
| 4 Federal income tax withheld | Used | covered |
| 5 Investment expenses | Ignored | I |
| 6 Foreign tax paid | Credit not calculated | C |
| 8 Tax-exempt interest | Shown; not taxed | covered |
| 9 Specified private activity bond interest | Refuse if greater than zero (alternative minimum tax) | R |
| 10 to 13 Market discount, bond premium | Refuse if greater than zero | R |
| 14 to 17 State | Ignored | I |

## 6. Form 1099-DIV

| Box | v1 handling | Class |
|---|---|---|
| 1a Total ordinary dividends | Used | covered |
| 1b Qualified dividends | Used; must not exceed 1a | covered |
| 2a Total capital gain distributions | [OPEN]: support through `/longTermCapitalGainsIncome` after testing, else refuse when greater than zero | R until tested |
| 2b, 2c, 2d Special gain categories | Refuse if greater than zero | R |
| 2e, 2f | Ignored | I |
| 3 Nondividend distributions | Not taxable now; note | I |
| 4 Federal income tax withheld | Used | covered |
| 5 Section 199A dividends | Deduction not calculated | C |
| 6 Investment expenses | Ignored | I |
| 7 Foreign tax paid | Credit not calculated | C |
| 9, 10 Liquidation distributions | Refuse if greater than zero | R |
| 12 Exempt-interest dividends | Added to tax-exempt interest shown | covered [ASSUMED] |
| 13 Specified private activity bond interest dividends | Refuse if greater than zero | R |
| 14 to 16 State | Ignored | I |

## 7. Documents the app recognises only to refuse

1099-B, 1099-DA, 1099-NEC, 1099-MISC, 1099-K, 1099-G, 1099-R, SSA-1099, 1099-SA, 1095-A, W-2G, 1098, 1098-T, 1098-E, Schedule K-1, any form for a year other than 2026, and anything unrecognised. Each gets its own plain sentence.

## 8. Wording the app must always show with a result

- This is an estimate to help you understand and check your federal return. It is not tax advice and not an IRS product.
- What it assumed you do not have (the `assumedZero` list).
- What it did not calculate (every class C item that applied, and penalties).
- That state taxes are not included.
