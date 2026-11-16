# How a US federal return works, for the people and models building this

Plain-language background. It is a map, not an authority: rules marked **[IRS CODE]** were read from the IRS's 2026 rule files today; everything else is general knowledge and must be checked against the 2026 forms and instructions before it becomes a rule in the product.

## 1. The shape of every return

```
  Income (wages, interest, dividends, ...)
−  Adjustments (a short list of special deductions)
=  Adjusted gross income (AGI)
−  Deductions (standard or itemized, plus the new Schedule 1-A deductions)
=  Taxable income
→  Tax (brackets, or the Tax Table for smaller incomes; special rates for qualified dividends)
−  Credits that can only reduce tax to zero (non-refundable)
+  Other taxes
=  Total tax
−  Payments (tax already withheld from pay, estimated payments, refundable credits)
=  Refund (if payments are larger) or amount owed (if tax is larger)
```

Form 1040 is two pages that walk through exactly this. Schedules are attachments that feed single lines.

## 2. The documents a simple filer receives

**Form W-2**, from each employer, by about the end of January (one payroll source gives 2027-02-01 for 2026 forms).

| Box | Plain meaning | Used for |
|---|---|---|
| 1 | Taxable wages (after pre-tax retirement and health deductions) | Income |
| 2 | Federal income tax already taken out of pay | Payments |
| 3, 4 | Wages subject to Social Security tax, and that tax (6.2% up to a yearly wage cap, 184,500 for 2026 **[IRS CODE]**) | Cross-checks |
| 5, 6 | Wages subject to Medicare tax, and that tax (1.45%, plus 0.9% above 200,000 **[IRS CODE]**) | Cross-checks |
| 12 | Up to four coded amounts. New for 2026: **TP** cash tips reported to the employer, **TT** qualified overtime, **TA** employer contributions to a Trump account | Tips and overtime deductions |
| 13 | Three checkboxes (statutory employee, retirement plan, third-party sick pay) | Scope checks |
| 14 | Other; 14b is new for 2026 and holds a tipped-occupation code | Tips qualification |
| 15 to 20 | State and local | Not used (federal only) |

**Form 1099-INT**, from banks: box 1 interest; box 3 interest on US Treasury securities; box 4 federal tax withheld (rare); box 8 tax-exempt interest.

**Form 1099-DIV**, from funds and brokers: box 1a total ordinary dividends; box 1b the part of 1a that is "qualified" and taxed at lower rates; box 2a capital gain distributions; box 4 federal tax withheld; box 5 section 199A dividends; box 7 foreign tax paid.

A key trap: **box 1b is part of box 1a, not in addition to it.** The IRS estimator's rules treat the two as separate amounts and add them, so the adapter must subtract. [VERIFIED by test]

## 3. Filing status

Five choices. It sets the standard deduction and the bracket thresholds.

| Status | Rough meaning |
|---|---|
| Single | Unmarried |
| Married filing jointly | One return for both spouses |
| Married filing separately | Each spouse files alone; several benefits are denied |
| Head of household | Unmarried and paying more than half the cost of a home for a qualifying person |
| Qualifying surviving spouse | For two years after a spouse's death, with a dependent child |

Choosing head of household or surviving spouse has eligibility tests the app must ask about, not assume.

## 4. Deductions

**Standard deduction for 2026 [IRS CODE]:** 16,100 single or married separately; 32,200 joint or surviving spouse; 24,150 head of household. Add 2,050 (single, head of household) or 1,650 (married) for each of: age 65 or older, blind. A person who can be claimed as someone else's dependent gets a smaller amount: the greater of 1,350 or earned income plus 450, capped at the normal figure.

**Itemizing** (mortgage interest, state taxes, gifts, medical) replaces the standard deduction when it is larger. Out of scope for v1.

**New since the 2025 law, on Schedule 1-A, available with the standard deduction [IRS CODE for the numbers]:**

| Deduction | Maximum | Shrinks when income exceeds |
|---|---|---|
| Qualified tips | 25,000 | 150,000 (300,000 joint), by 100 per 1,000 over |
| Qualified overtime (the "half" in time-and-a-half) | 12,500 (25,000 joint) | same |
| Senior deduction, age 65 or older | 6,000 per person | 75,000 (150,000 joint), by 6% of the excess |
| Interest on a loan for a qualifying personal vehicle | see the rule file | see the rule file |

Married filing separately cannot take the tips or overtime deductions (the IRS rule descriptions cite Notice 2025-69). The draft 2026 Form 1040 also has a line (12f) for a charitable deduction for people who do not itemize.

These are deductions from income, not exemptions: tips and overtime are still wages in W-2 box 1; the deduction lowers taxable income afterwards.

## 5. From taxable income to tax

**Brackets are marginal.** Only the dollars inside a band are taxed at that band's rate. 2026 thresholds **[IRS CODE]**:

| Rate | Single | Married jointly | Head of household | Married separately |
|---|---|---|---|---|
| 10% up to | 12,400 | 24,800 | 17,700 | 12,400 |
| 12% up to | 50,400 | 100,800 | 67,450 | 50,400 |
| 22% up to | 105,700 | 211,400 | 105,700 | 105,700 |
| 24% up to | 201,775 | 403,550 | 201,750 | 201,775 |
| 32% up to | 256,225 | 512,450 | 256,200 | 256,225 |
| 35% up to | 640,600 | 768,700 | 640,600 | 384,350 |
| 37% above | | | | |

**The Tax Table.** If taxable income is under 100,000, the form instructions make you look the tax up in a table that groups incomes into 50-dollar bands and taxes the middle of the band. So 43,900 is taxed as 43,925. This is why a formula-based calculator can be a few dollars off a real return. The IRS rules implement it (`/roundedTaxableIncome`). [VERIFIED]

**Qualified dividends and long-term gains** are taxed at 0%, 15% or 20% through a worksheet, depending on total taxable income. The IRS rules implement the worksheet. One case verified (all in the 0% band).

## 6. Credits

- **Non-refundable** credits reduce tax but not below zero.
- **Refundable** credits are paid out even if tax is zero; on the form they sit with payments.

| Credit | 2026 amounts [IRS CODE] | Notes |
|---|---|---|
| Child Tax Credit | 2,200 per qualifying child | Starts shrinking at 200,000 of income (400,000 joint) |
| Additional Child Tax Credit (the refundable part) | up to 1,700 per child | Based on earned income above 2,500 |
| Credit for other dependents | 500 | Non-refundable |
| Earned income credit | Depends on earnings and number of children; unavailable above an investment-income limit of 12,200 | Refundable. Not in v1. |

Who counts as a qualifying child or dependent is decided by tests on age, relationship, where they lived, who supported them and their identification number. **The IRS estimator does not decide this; it asks the user for counts.**

## 7. Payments, refund, amount owed

Payments = federal tax withheld (W-2 box 2, 1099 box 4) + estimated payments + refundable credits. If payments exceed total tax the difference is the refund; otherwise it is the amount owed. A large refund means too much was withheld during the year, not a gift.

## 8. One worked example (verified, case C)

Married couple filing jointly, wages of 60,000 and 40,000, two qualifying children, no other income.

| Step | Amount |
|---|---|
| Total income and AGI | 100,000 |
| Standard deduction | 32,200 |
| Taxable income | 67,800 |
| Tax Table band midpoint | 67,825 |
| Tax: 10% of 24,800 = 2,480, plus 12% of (67,825 − 24,800) = 5,163 | 7,643 |
| Child Tax Credit, 2 × 2,200 | 4,400 |
| Total tax | 3,243 |
| If their W-2s show 5,000 withheld in total | refund 1,757 |

The IRS engine returns 3,243. PolicyEngine returns 3,240 because it does not use the table.

## 9. What is new for tax year 2026 (as far as was seen)

- Higher standard deduction; inflation-adjusted brackets (Rev. Proc. 2025-32).
- Tips and overtime deductions now reported through W-2 box 12 codes TP and TT and box 14b, feeding Schedule 1-A.
- Senior deduction; vehicle-loan interest deduction; charitable deduction for non-itemizers (line 12f on the draft form).
- Child Tax Credit of 2,200.
- Trump accounts (W-2 code TA).
- Form 1040 line numbering changed (11a/11b, 12a to 12f, 13a/13b, 24a to 24c, 25a to 25d, 32a to 32c) and a new Schedule 3-A appears on the draft list.

## 10. Words

| Term | Meaning |
|---|---|
| AGI | Adjusted gross income: income minus adjustments |
| MAGI | Modified AGI: AGI with a few items added back; each rule defines its own |
| Withholding | Tax taken from pay during the year and sent to the IRS |
| Phase-out | A benefit that shrinks as income rises |
| Refundable | Paid even when tax is zero |
| Schedule | An attachment to Form 1040 |
| Fact | In the IRS rules: one named value, either an input or a formula |
| Fact Graph | The IRS engine that evaluates facts |
| TWE | The IRS Tax Withholding Estimator, where the 2026 rules come from |
| OB3 / OBBBA | The 2025 tax law the IRS code calls "OB3" |
| UAT | The IRS's user-acceptance test spreadsheet of 86 scenarios |
| ATS | The IRS test system for e-file software makers |
| MeF | The IRS electronic filing system |
