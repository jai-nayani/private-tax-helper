# T-MOB-05b: G-RT measurement, qwen3.5-0.8b

Device iPhone17,2, iOS 27.2.1. Prompt v1. Set SHA-256 `c2f4bb3d07833ae75217cee3bd724aa89c45974ef384415b8772d68b4fe4613e`. Started 2026-12-10T04:28:31Z.

Finished: yes. Limit: none, every item. Error: none.

Load: qwen3.5-0.8b, GPU, 494.5 ms, 678,959,680 file bytes, memory available before 3,526,359,320 and after 3,153,835,496 bytes.

Thermal states seen: fair, nominal. Lowest memory available before a request: 3,135,108,080 bytes. Highest footprint peak: 416,385,944 bytes.

## Criteria: option A (text only)

| # | Criterion | Measured | Target | Status |
|---|---|---|---|---|
| 1 | Size | 563,036,064 bytes | at most 1,000,000,000 bytes | met |
| 2 | Survives | finished yes; 30 of 30 explanations; 48 of 48 pages | a full run: every explanation and every page answered, with the model loaded | met |
| 3 | Reads | correct 44.1% (113 of 256 printed boxes); wrong or extra 59.0% (78 wrong, 73 extra) | correct at least 95%; wrong or extra at most 1% | not met (before the reading guard's keep rule: correct 44.9%, wrong or extra 67.6%) |
| 4 | Speed | documents: 46, max 6.1 s (first 2.4 s, median 2.6 s, 95th 4.4 s); first word max 0.8 s; whole explanation max 5.4 s | a document at most 20 s; a first word at most 5 s; a whole explanation at most 15 s | met |
| 5 | Explains | 22 of 30 pass the guard | at least 27 pass, and no explanation misdescribes the calculation | not met (the architect reads every explanation for misdescription; see the report) |

Reads, after the guard: printed 256, correct 113, wrong 78, empty 65, extra 73. Before the guard: correct 115, wrong 90, empty 51, extra 83.
Option A on the pages option B reads, after the guard: printed 122, correct 34, wrong 53, extra 33.
By kind pdf: printed 134, correct 79, wrong 25, empty 30, extra 40.
By kind folded-photo: printed 24, correct 1, wrong 11, empty 12, extra 6.
By kind photo: printed 51, correct 10, wrong 27, empty 14, extra 12.
By kind scan: printed 47, correct 23, wrong 15, empty 9, extra 15.
By form W-2: printed 182, correct 75, wrong 54, empty 53, extra 21.
By form 1099-INT: printed 26, correct 10, wrong 15, empty 1, extra 21.
By form 1099-DIV: printed 48, correct 28, wrong 9, empty 11, extra 31.

## Criteria: option B (text with the page picture)

| # | Criterion | Measured | Target | Status |
|---|---|---|---|---|
| 1 | Size | 678,959,680 bytes | at most 1,000,000,000 bytes | met |
| 2 | Survives | finished yes; 30 of 30 explanations; 22 of 22 pages | a full run: every explanation and every page answered, with the model loaded | met |
| 3 | Reads | correct 37.7% (46 of 122 printed boxes); wrong or extra 41.8% (26 wrong, 25 extra) | correct at least 95%; wrong or extra at most 1% | not met (before the reading guard's keep rule: correct 41.8%, wrong or extra 45.9%) |
| 4 | Speed | documents: 22, max 10.1 s (first 5.5 s, median 5.5 s, 95th 7.3 s); first word max 0.8 s; whole explanation max 5.4 s | a document at most 20 s; a first word at most 5 s; a whole explanation at most 15 s | met |
| 5 | Explains | 22 of 30 pass the guard | at least 27 pass, and no explanation misdescribes the calculation | not met (the architect reads every explanation for misdescription; see the report) |

Reads, after the guard: printed 122, correct 46, wrong 26, empty 50, extra 25. Before the guard: correct 51, wrong 28, empty 43, extra 28.
By kind folded-photo: printed 24, correct 8, wrong 4, empty 12, extra 3.
By kind photo: printed 51, correct 19, wrong 17, empty 15, extra 10.
By kind scan: printed 47, correct 19, wrong 5, empty 23, extra 12.
By form W-2: printed 91, correct 27, wrong 17, empty 47, extra 4.
By form 1099-INT: printed 11, correct 6, wrong 5, empty 0, extra 9.
By form 1099-DIV: printed 20, correct 13, wrong 4, empty 3, extra 12.

## Explanations: 22 of 30 pass the guard

The architect reads each text against its facts for misdescription (criterion 5). The guard checks only the rules of D-81.

### e01: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Single
- Wages from W-2 forms: $74,395
- Ordinary dividends: $825
- Qualified dividends: $633
- Total income: $75,220
- Adjusted gross income: $75,220
- Standard deduction: $16,100
- Total deductions: $16,100
- Taxable income: $59,120
- Tax on taxable income: $7,672
- Total tax: $7,672
- Federal income tax withheld: $14,879
- Total payments: $14,879
- Refund: $7,207

Connections:
- Total income is Wages from W-2 forms plus Ordinary dividends.
- Qualified dividends are part of Ordinary dividends.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income and Qualified dividends by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text: The reader receives a single dollar amount of $7,672 representing the federal income tax paid by the United States government. This amount is calculated by taking the adjusted gross income of $75,220, subtracting the total deductions of $16,100 to determine the taxable income of $59,120, then applying the specific tax rules for 2026 to the qualified dividends of $633 to arrive at the final tax liability of $7,672. This tax amount is the same as the amount of federal income tax withheld from the taxpayer's paycheck.

### e02: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Single
- Wages from W-2 forms: $130,637
- Total income: $130,637
- Adjusted gross income: $130,637
- Standard deduction: $16,100
- Total deductions: $16,100
- Taxable income: $114,537
- Tax on taxable income: $20,087
- Total tax: $20,087
- Federal income tax withheld: $2,612
- Total payments: $2,612
- Amount owed: $17,475

Connections:
- Total income is the same as Wages from W-2 forms.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Amount owed is Total tax minus Total payments.
````

Model text: The facts state that for the year 2026, a single filer received $130,637 in wages from W-2 forms, which equals their total income. This amount was also used as their adjusted gross income. They also paid $16,100 in standard deductions, which matched their total deductions. Their taxable income was calculated by subtracting the standard deduction from their adjusted gross income, resulting in $114,537. The tax on this taxable income was calculated using the 2026 tax rules, resulting in a tax of $20,087. They also paid $2,612 in federal income tax withheld, which matched their total payments. Finally, the amount owed is the difference between the total tax and the total payments, calculated as $17,475.

### e03: rejected: TOO_LONG

````text
Facts:
- Tax year: 2026
- Filing status: Single
- Wages from W-2 forms: $44,886
- Taxable interest: $3,453
- Total income: $48,339
- Adjusted gross income: $48,339
- Standard deduction: $18,150
- Senior deduction: $6,000
- Total deductions: $24,150
- Taxable income: $24,189
- Tax on taxable income: $2,653
- Total tax: $2,653
- Federal income tax withheld: $8,977
- Total payments: $8,977
- Refund: $6,324

Connections:
- Total income is Wages from W-2 forms plus Taxable interest.
- Adjusted gross income is the same as Total income.
- Total deductions are Standard deduction plus Senior deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text: The reader receives a single dollar amount of $48,339, which is the sum of $44,886 in wages from W-2 forms and $3,453 in taxable interest. This total figure is identical to the adjusted gross income, which is the same as the total income. The deductions are calculated by adding the standard deduction of $18,150 and the senior deduction of $6,000 to reach a total deduction of $24,150. Subtracting these deductions from the adjusted gross income results in a taxable income of $24,189. The tax on this taxable income is calculated using the 2026 tax rules to arrive at a tax of $2,653. The total tax paid is the same as the tax calculated on the taxable income, which is $2,653. The total tax is also equal to the total tax withheld from the employer, which is $8,977. Finally, the refund is the difference between the total tax withheld and the total tax, resulting in a refund of $6,324.

### e04: rejected: NUMBER_NOT_IN_FACTS: 120

````text
Facts:
- Tax year: 2026
- Filing status: Single
- Wages from W-2 forms: $108,542
- Taxable interest: $3,632
- Ordinary dividends: $1,283
- Qualified dividends: $1,136
- Total income: $113,457
- Adjusted gross income: $113,457
- Standard deduction: $16,100
- Total deductions: $16,100
- Taxable income: $97,357
- Tax on taxable income: $16,052
- Total tax: $16,052
- Federal income tax withheld: $2,170
- Total payments: $2,170
- Amount owed: $13,882

Connections:
- Total income is Wages from W-2 forms plus Taxable interest plus Ordinary dividends.
- Qualified dividends are part of Ordinary dividends.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income and Qualified dividends by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Amount owed is Total tax minus Total payments.
````

Model text: The reader receives a single paragraph of at most 120 words explaining the calculation of the $13,882 amount owed based on the provided facts. The text states that the total income is the sum of wages, taxable interest, and ordinary dividends, which equals $113,457. This adjusted gross income is used to determine the standard deduction of $16,100, resulting in a taxable income of $97,357. From this taxable income, the tax rules apply to the qualified dividends of $1,136, which results in a tax on taxable income of $16,052. Finally, the total tax is calculated to be $16,052, which is the same as the federal income tax withheld of $2,170. The final amount owed is the difference between the total tax and the total payments, calculated as $13,882.

### e05: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Single
- Wages from W-2 forms: $77,653
- Total income: $77,653
- Adjusted gross income: $77,653
- Standard deduction: $16,100
- Total deductions: $16,100
- Taxable income: $61,553
- Tax on taxable income: $8,259
- Total tax: $8,259
- Federal income tax withheld: $15,530
- Total payments: $15,530
- Refund: $7,271

Connections:
- Total income is the same as Wages from W-2 forms.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text: In 2026, a single taxpayer with $77,653 in wages and total income pays $8,259 in federal income tax. This tax is calculated on their adjusted gross income of $77,653 after subtracting their $16,100 in total deductions, resulting in a taxable income of $61,553. The tax on this taxable income is $8,259, which is the same as the $15,530 in federal income tax withheld from their paychecks. The remaining $7,271 is the refund they receive from the government.

### e06: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Single
- Wages from W-2 forms: $55,179
- Total income: $55,179
- Adjusted gross income: $55,179
- Standard deduction: $18,150
- Senior deduction: $6,000
- Total deductions: $24,150
- Taxable income: $31,029
- Tax on taxable income: $3,475
- Total tax: $3,475
- Federal income tax withheld: $1,103
- Total payments: $1,103
- Amount owed: $2,372

Connections:
- Total income is the same as Wages from W-2 forms.
- Adjusted gross income is the same as Total income.
- Total deductions are Standard deduction plus Senior deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Amount owed is Total tax minus Total payments.
````

Model text: The reader receives a summary of their federal income tax result for the year 2026, detailing their specific tax liability and withholding. The calculation begins with their total income of $55,179, which is the same as their W-2 wages. This amount is used to determine their adjusted gross income, which is also $55,179. From this adjusted gross income, they deduct their total deductions of $24,150, consisting of their standard deduction of $18,150 and their senior deduction of $6,000. This leaves them with a taxable income of $31,029. Their tax liability is calculated based on this taxable income using the 2026 tax rules, resulting in a tax of $3,475. They have already paid $1,103 in federal income tax withheld, leaving them with an amount owed of $2,372.

### e07: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Single
- Wages from W-2 forms: $63,612
- Ordinary dividends: $4,183
- Qualified dividends: $385
- Total income: $67,795
- Adjusted gross income: $67,795
- Standard deduction: $16,100
- Total deductions: $16,100
- Taxable income: $51,695
- Tax on taxable income: $6,062
- Total tax: $6,062
- Federal income tax withheld: $12,722
- Total payments: $12,722
- Refund: $6,660

Connections:
- Total income is Wages from W-2 forms plus Ordinary dividends.
- Qualified dividends are part of Ordinary dividends.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income and Qualified dividends by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text: The reader receives a total income of $67,795, which consists of $63,612 in wages from W-2 forms and $4,183 in ordinary dividends. This combined total is $67,795, matching the adjusted gross income figure. Deductions are calculated as $16,100, which equals the standard deduction amount. The taxable income is the difference between these figures, resulting in $51,695. With this taxable income, the tax rules apply to the qualified dividends of $385, leading to a tax of $6,062. The final tax liability is $6,062, which is the same as the total tax amount. The withheld tax is $12,722, while the refund is $6,660, calculated as the difference between the total tax and the total payments.

### e08: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Single
- Wages from W-2 forms: $149,653
- Taxable interest: $1,942
- Total income: $151,595
- Adjusted gross income: $151,595
- Standard deduction: $16,100
- Total deductions: $16,100
- Taxable income: $135,495
- Tax on taxable income: $25,117
- Total tax: $25,117
- Federal income tax withheld: $2,993
- Total payments: $2,993
- Amount owed: $22,124

Connections:
- Total income is Wages from W-2 forms plus Taxable interest.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Amount owed is Total tax minus Total payments.
````

Model text: The reader receives a summary of their federal income tax result for the year 2026, detailing the breakdown of their total income, deductions, and final tax liability. The calculation begins with their total income of $151,595, which consists of their $149,653 in wages from W-2 forms and $1,942 in taxable interest. Their total deductions are the same as their standard deduction of $16,100, meaning their taxable income is $135,495. Based on the 2026 tax rules applied to this taxable income, the tax on taxable income is $25,117. Finally, the total tax is calculated to be $25,117, which includes the $2,993 in federal income tax withheld. The remaining amount owed to the government is $22,124.

### e09: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Single
- Wages from W-2 forms: $26,447
- Taxable interest: $2,106
- Total income: $28,553
- Adjusted gross income: $28,553
- Standard deduction: $18,150
- Senior deduction: $6,000
- Total deductions: $24,150
- Taxable income: $4,403
- Tax on taxable income: $443
- Total tax: $443
- Federal income tax withheld: $5,289
- Total payments: $5,289
- Refund: $4,846

Connections:
- Total income is Wages from W-2 forms plus Taxable interest.
- Adjusted gross income is the same as Total income.
- Total deductions are Standard deduction plus Senior deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text: The reader receives a single dollar amount of $443 representing the federal income tax paid on their taxable income. This tax amount is calculated based on the adjusted gross income of $28,553, which is the sum of wages from W-2 forms and taxable interest. The taxable income is derived by subtracting the total deductions of $24,150 from the adjusted gross income. The tax on this taxable income is determined using the 2026 tax rules, resulting in a total tax of $443. This tax amount is equal to the total payments made by the reader, which is also $5,289. Finally, the reader receives a refund of $4,846, calculated by subtracting the total tax from the total payments.

### e10: rejected: NUMBER_NOT_IN_FACTS: 120

````text
Facts:
- Tax year: 2026
- Filing status: Single
- Wages from W-2 forms: $166,845
- Ordinary dividends: $5,154
- Qualified dividends: $4,972
- Total income: $171,999
- Adjusted gross income: $171,999
- Standard deduction: $16,100
- Total deductions: $16,100
- Taxable income: $155,899
- Tax on taxable income: $29,566
- Total tax: $29,566
- Federal income tax withheld: $3,336
- Total payments: $3,336
- Amount owed: $26,230

Connections:
- Total income is Wages from W-2 forms plus Ordinary dividends.
- Qualified dividends are part of Ordinary dividends.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income and Qualified dividends by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Amount owed is Total tax minus Total payments.
````

Model text: The reader receives a single paragraph of at most 120 words explaining the calculation of the $26,230 amount owed based on the provided facts.

The calculation begins with Total income of $171,999, which is the sum of Wages from W-2 forms and Ordinary dividends. This total is adjusted to Adjusted gross income, which equals Total income. Deductions are applied to this adjusted gross income to arrive at Taxable income of $155,899. Taxable income is then used to calculate Tax on taxable income by applying the 2026 tax rules to Qualified dividends. Finally, the total tax is calculated as $29,566, which is the same as the tax on taxable income. The final amount owed is the difference between the total tax and the total payments made, resulting in $26,230.

### e11: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Married filing jointly
- Children counted for the child tax credit: 3
- Wages from W-2 forms: $128,875
- Total income: $128,875
- Adjusted gross income: $128,875
- Standard deduction: $32,200
- Total deductions: $32,200
- Taxable income: $96,675
- Tax on taxable income: $11,105
- Child tax credit and credit for other dependents: $6,600
- Total tax: $4,505
- Federal income tax withheld: $25,774
- Total payments: $25,774
- Refund: $21,269

Connections:
- Total income is the same as Wages from W-2 forms.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text: In 2026, a married couple with 3 children counted for the child tax credit had $128,875 in wages and $128,875 in total income, which were the same figures. Their adjusted gross income was also $128,875, and their total deductions were $32,200, meaning their taxable income was $96,675. This taxable income was calculated by subtracting the $32,200 deductions from the $128,875. The tax on this taxable income was $11,105, calculated using the 2026 tax rules. The total tax was $4,505, which was the tax on taxable income minus the $6,600 child tax credit and credit for other dependents. The federal income tax withheld was $25,774, which was the same as the total payments. The final refund was $21,269, calculated by subtracting the total tax of $4,505 from the total payments of $25,774.

### e12: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Married filing jointly
- Children counted for the child tax credit: 2
- Wages from W-2 forms: $33,851
- Total income: $33,851
- Adjusted gross income: $33,851
- Standard deduction: $32,200
- Total deductions: $32,200
- Taxable income: $1,651
- Tax on taxable income: $166
- Child tax credit and credit for other dependents: $166
- Total tax: $0
- Federal income tax withheld: $677
- Refundable child tax credit: $3,400
- Total payments: $4,077
- Refund: $4,077

Connections:
- Total income is the same as Wages from W-2 forms.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are Federal income tax withheld plus Refundable child tax credit.
- Refund is Total payments minus Total tax.
````

Model text: In 2026, a married couple with 2 children counted for the child tax credit had $33,851 in wages from W-2 forms, which equaled their total income. Their adjusted gross income was also $33,851, and their total deductions matched their standard deduction of $32,200. This resulted in a taxable income of $1,651, which was calculated by subtracting the total deductions from the adjusted gross income. The tax on this taxable income was $166, calculated using the 2026 tax rules. Finally, the total tax was $0, calculated by subtracting the child tax credit and credit for other dependents from the tax on taxable income. The federal income tax withheld was $677, while the refundable child tax credit was $3,400, resulting in a total of $4,077 in payments. The final refund was $4,077.

### e13: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Married filing jointly
- Children counted for the child tax credit: 2
- Wages from W-2 forms: $140,403
- Taxable interest: $2,996
- Ordinary dividends: $2,516
- Qualified dividends: $2,497
- Total income: $145,915
- Adjusted gross income: $145,915
- Standard deduction: $32,200
- Total deductions: $32,200
- Taxable income: $113,715
- Tax on taxable income: $14,267
- Child tax credit and credit for other dependents: $4,400
- Total tax: $9,867
- Federal income tax withheld: $28,080
- Total payments: $28,080
- Refund: $18,213

Connections:
- Total income is Wages from W-2 forms plus Taxable interest plus Ordinary dividends.
- Qualified dividends are part of Ordinary dividends.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income and Qualified dividends by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text: In 2026, a married couple with 2 children counted for the child tax credit had $140,403 in wages, $2,996 in taxable interest, $2,516 in ordinary dividends, and $2,497 in qualified dividends. These amounts combined to make their total income of $145,915, which was also their adjusted gross income. They paid $32,200 in deductions, including their standard deduction and total deductions, resulting in a taxable income of $113,715. This taxable income was then used to calculate their tax on it as $14,267. Finally, they received $4,400 in child tax credit and other dependents' credits, which were subtracted from their total tax of $9,867. They also received $28,080 in federal income tax withheld, which was equal to their total payments, and the remaining $18,213 was their refund.

### e14: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Married filing jointly
- Wages from W-2 forms: $158,002
- Taxable interest: $1,094
- Total income: $159,096
- Adjusted gross income: $159,096
- Standard deduction: $32,200
- Total deductions: $32,200
- Taxable income: $126,896
- Tax on taxable income: $17,341
- Total tax: $17,341
- Federal income tax withheld: $3,160
- Total payments: $3,160
- Amount owed: $14,181

Connections:
- Total income is Wages from W-2 forms plus Taxable interest.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Amount owed is Total tax minus Total payments.
````

Model text: The total income for the year is the sum of wages from W-2 forms and taxable interest, which equals $159,096. This amount is the same as the adjusted gross income, which is the same as the total income. The total deductions are the same as the standard deduction, which is $32,200. The taxable income is the adjusted gross income minus the total deductions, resulting in $126,896. The tax on this taxable income is calculated using the 2026 tax rules, resulting in $17,341. The total tax paid is the same as the tax on this taxable income, which is $17,341. The total tax payments are the same as the federal income tax withheld, which is $3,160. Finally, the amount owed is the total tax minus the total tax payments, resulting in $14,181.

### e15: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Married filing jointly
- Wages from W-2 forms: $153,410
- Total income: $153,410
- Adjusted gross income: $153,410
- Standard deduction: $32,200
- Total deductions: $32,200
- Taxable income: $121,210
- Tax on taxable income: $16,090
- Total tax: $16,090
- Federal income tax withheld: $30,682
- Total payments: $30,682
- Refund: $14,592

Connections:
- Total income is the same as Wages from W-2 forms.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text: In 2026, a married couple with $153,410 in wages and total income paid into the system, their taxable income was calculated by subtracting the $32,200 standard deduction from the adjusted gross income of $153,410, resulting in a taxable income of $121,210. This taxable income was then applied to the federal tax rules for 2026 to determine the tax liability, which resulted in a tax of $16,090. The total tax liability was paid through federal income tax withheld, totaling $30,682, while the remaining $14,592 was the refund withheld from the payments.

### e16: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Married filing jointly
- Children counted for the child tax credit: 3
- Wages from W-2 forms: $123,122
- Ordinary dividends: $5,458
- Qualified dividends: $1,411
- Total income: $128,580
- Adjusted gross income: $128,580
- Standard deduction: $32,200
- Total deductions: $32,200
- Taxable income: $96,380
- Tax on taxable income: $10,901
- Child tax credit and credit for other dependents: $6,600
- Total tax: $4,301
- Federal income tax withheld: $2,461
- Total payments: $2,461
- Amount owed: $1,840

Connections:
- Total income is Wages from W-2 forms plus Ordinary dividends.
- Qualified dividends are part of Ordinary dividends.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income and Qualified dividends by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Amount owed is Total tax minus Total payments.
````

Model text: The total income for the year 2026 is the sum of wages from W-2 forms and ordinary dividends, totaling $128,580. This amount is used to calculate adjusted gross income, which is the same as the total income. The standard deduction is $32,200, and the total deductions are also $32,200. This results in a taxable income of $96,380, which is the adjusted gross income minus the total deductions. The tax on this taxable income is calculated using the 2026 tax rules, resulting in a tax of $10,901. Finally, the child tax credit and credit for other dependents are subtracted from the tax to determine the total tax liability, which is $4,301. The federal income tax withheld is $2,461, and the amount owed is the difference between the total tax and the withheld payments, totaling $1,840.

### e17: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Married filing jointly
- Children counted for the child tax credit: 2
- Wages from W-2 forms: $116,706
- Total income: $116,706
- Adjusted gross income: $116,706
- Standard deduction: $32,200
- Total deductions: $32,200
- Taxable income: $84,506
- Tax on taxable income: $9,647
- Child tax credit and credit for other dependents: $4,400
- Total tax: $5,247
- Federal income tax withheld: $23,341
- Total payments: $23,341
- Refund: $18,094

Connections:
- Total income is the same as Wages from W-2 forms.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text: In 2026, a married couple with 2 children counted for the child tax credit had $116,706 in wages from W-2 forms, totaling $84,506 in taxable income after applying the standard deduction of $32,200. This taxable income resulted in a tax liability of $9,647, which was then reduced by the $4,400 child tax credit and other dependents to yield a total federal income tax of $5,247. The tax was withheld from this total tax amount, resulting in a total tax payment of $23,341, which was then used to offset the $18,094 refund.

### e18: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Married filing jointly
- Children counted for the child tax credit: 3
- Wages from W-2 forms: $125,059
- Taxable interest: $2,048
- Total income: $127,107
- Adjusted gross income: $127,107
- Standard deduction: $32,200
- Total deductions: $32,200
- Taxable income: $94,907
- Tax on taxable income: $10,895
- Child tax credit and credit for other dependents: $6,600
- Total tax: $4,295
- Federal income tax withheld: $2,501
- Total payments: $2,501
- Amount owed: $1,794

Connections:
- Total income is Wages from W-2 forms plus Taxable interest.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Amount owed is Total tax minus Total payments.
````

Model text: In 2026, a married couple with 3 children counted for the child tax credit had $125,059 in wages and $2,048 in taxable interest, totaling $127,107 in adjusted gross income. Their standard deduction was $32,200, and they paid $32,200 in deductions, resulting in a taxable income of $94,907. This taxable income was calculated by subtracting the $32,200 from the adjusted gross income. The tax on this taxable income was $10,895. They also claimed $6,600 in child tax credits for other dependents, which was subtracted from the total tax. The final federal income tax withheld was $2,501, and the amount owed to the IRS is $1,794.

### e19: rejected: TOO_LONG

````text
Facts:
- Tax year: 2026
- Filing status: Married filing jointly
- Wages from W-2 forms: $26,840
- Taxable interest: $2,718
- Ordinary dividends: $150
- Qualified dividends: $119
- Total income: $29,708
- Adjusted gross income: $29,708
- Standard deduction: $32,200
- Total deductions: $32,200
- Taxable income: $0
- Tax on taxable income: $0
- Total tax: $0
- Federal income tax withheld: $5,368
- Total payments: $5,368
- Refund: $5,368

Connections:
- Total income is Wages from W-2 forms plus Taxable interest plus Ordinary dividends.
- Qualified dividends are part of Ordinary dividends.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is zero because Total deductions are larger than Adjusted gross income.
- Tax on taxable income is worked out from Taxable income and Qualified dividends by the 2026 tax rules.
- Total tax is the same as Tax on taxable income.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text (cut off at the token limit): The total income for the year is the sum of wages from W-2 forms, taxable interest, and ordinary dividends, which equals $29,708. This amount is compared against the standard deduction of $32,200, resulting in a taxable income of zero because the deductions exceed the income. Since the deductions are greater than the income, the tax on taxable income is zero, and the total tax is also zero. The federal income tax withheld is the same as the total tax paid, which is $5,368. The total tax is calculated by the 2026 tax rules based on the zero taxable income and the qualified dividends amount. The total tax is the same as the tax withheld, which is $5,368. The total tax is the same as the tax withheld, which is $5,368. The total tax is the same as the tax withheld, which is $5,368. The total tax is the same as the tax withheld, which is $5,368. The total tax is the same as the tax withheld, which is $5,368. The total tax is the same as the tax withheld, which is $5,3

### e20: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Married filing jointly
- Children counted for the child tax credit: 1
- Wages from W-2 forms: $114,286
- Total income: $114,286
- Adjusted gross income: $114,286
- Standard deduction: $32,200
- Total deductions: $32,200
- Taxable income: $82,086
- Tax on taxable income: $9,353
- Child tax credit and credit for other dependents: $2,200
- Total tax: $7,153
- Federal income tax withheld: $2,285
- Total payments: $2,285
- Amount owed: $4,868

Connections:
- Total income is the same as Wages from W-2 forms.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Amount owed is Total tax minus Total payments.
````

Model text: In 2026, a married couple with $114,286 in wages and total income paid $2,285 in federal income tax withheld, resulting in an amount owed of $4,868. This amount is calculated by taking the total tax of $9,353 and subtracting the $2,200 in child tax credit and other dependents to find the total tax paid. The final amount owed is the difference between the total tax paid and the total tax withheld.

### e21: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Head of household
- Children counted for the child tax credit: 2
- Wages from W-2 forms: $78,841
- Total income: $78,841
- Adjusted gross income: $78,841
- Standard deduction: $24,150
- Total deductions: $24,150
- Taxable income: $54,691
- Tax on taxable income: $6,207
- Child tax credit and credit for other dependents: $4,400
- Total tax: $1,807
- Federal income tax withheld: $15,768
- Total payments: $15,768
- Refund: $13,961

Connections:
- Total income is the same as Wages from W-2 forms.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text: In 2026, a Head of Household with $78,841 in wages and total income paid into the system results in a taxable income of $54,691 after deducting the standard deduction of $24,150. This taxable amount is then used to calculate the tax liability on the 2026 tax rules, which results in a tax of $6,207. Finally, the total tax is calculated by subtracting the $4,400 Child tax credit and credit for other dependents from the $6,207 tax liability, leaving a final tax amount of $1,807.

### e22: rejected: TOO_LONG

````text
Facts:
- Tax year: 2026
- Filing status: Head of household
- Children counted for the child tax credit: 1
- Wages from W-2 forms: $150,913
- Ordinary dividends: $1,232
- Qualified dividends: $118
- Total income: $152,145
- Adjusted gross income: $152,145
- Standard deduction: $24,150
- Total deductions: $24,150
- Taxable income: $127,995
- Tax on taxable income: $21,495
- Child tax credit and credit for other dependents: $2,200
- Total tax: $19,295
- Federal income tax withheld: $3,018
- Total payments: $3,018
- Amount owed: $16,277

Connections:
- Total income is Wages from W-2 forms plus Ordinary dividends.
- Qualified dividends are part of Ordinary dividends.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income and Qualified dividends by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Amount owed is Total tax minus Total payments.
````

Model text (cut off at the token limit): The total income for the year 2026 was calculated by adding the Wages from W-2 forms of $150,913 with the Ordinary dividends of $1,232 to reach a total of $152,145. This total figure is the same as the Adjusted gross income, which is the same as the Total income. The Standard deduction for the head of household was $24,150, and the Total deductions were also $24,150, meaning the Adjusted gross income is the same as the Total income. The taxable income is the Adjusted gross income minus the Total deductions, which is $127,995. The tax on this taxable income was calculated using the 2026 tax rules and the Qualified dividends of $118, resulting in a tax of $21,495. The Child tax credit and credit for other dependents were $2,200, so the total tax is the tax of $21,495 minus this amount, which is $19,295. The total tax was paid through the Federal income tax withheld of $3,018, and

### e23: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Head of household
- Children counted for the child tax credit: 1
- Wages from W-2 forms: $171,618
- Taxable interest: $1,253
- Total income: $172,871
- Adjusted gross income: $172,871
- Standard deduction: $24,150
- Total deductions: $24,150
- Taxable income: $148,721
- Tax on taxable income: $26,480
- Child tax credit and credit for other dependents: $2,200
- Total tax: $24,280
- Federal income tax withheld: $34,323
- Total payments: $34,323
- Refund: $10,043

Connections:
- Total income is Wages from W-2 forms plus Taxable interest.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text: In 2026, a Head of Household filing with W-2 wages totaling $171,618 and taxable interest totaling $1,253 results in a total income of $172,871. This combined figure is used to calculate adjusted gross income, which is the same as total income. With a standard deduction of $24,150 and total deductions matching the standard deduction, the taxable income is calculated by subtracting the deductions from the adjusted gross income, resulting in $148,721. Using the 2026 tax rules, the tax on this taxable income is $26,480. Finally, the child tax credit and credit for other dependents are subtracted from the total tax to determine the final tax liability, which is $24,280. This amount is then withheld from the taxpayer's total payments of $34,323, leaving a refund of $10,043.

### e24: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Head of household
- Children counted for the child tax credit: 2
- Wages from W-2 forms: $57,735
- Taxable interest: $1,751
- Total income: $59,486
- Adjusted gross income: $59,486
- Standard deduction: $24,150
- Total deductions: $24,150
- Taxable income: $35,336
- Tax on taxable income: $3,885
- Child tax credit and credit for other dependents: $3,885
- Total tax: $0
- Federal income tax withheld: $1,154
- Refundable child tax credit: $515
- Total payments: $1,669
- Refund: $1,669

Connections:
- Total income is Wages from W-2 forms plus Taxable interest.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are Federal income tax withheld plus Refundable child tax credit.
- Refund is Total payments minus Total tax.
````

Model text: In 2026, a Head of Household with $59,486 in total income and $35,336 in taxable income pays $3,885 in tax on taxable income. This tax amount is calculated by applying the 2026 tax rules to the adjusted gross income of $59,486, which is the same as the total income. The tax is reduced by the $3,885 in child tax credit and credit for other dependents. The final federal income tax withheld is $1,154, while the refundable child tax credit is $515. The total tax paid is $3,885, and the total tax is $0. The total tax is $3,885, and the total tax is $0. The total tax is $3,885, and the total tax is $0. The total tax is $3,885, and the total tax is $0.

### e25: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Head of household
- Children counted for the child tax credit: 2
- Wages from W-2 forms: $99,499
- Ordinary dividends: $4,920
- Qualified dividends: $1,949
- Total income: $104,419
- Adjusted gross income: $104,419
- Standard deduction: $24,150
- Total deductions: $24,150
- Taxable income: $80,269
- Tax on taxable income: $10,425
- Child tax credit and credit for other dependents: $4,400
- Total tax: $6,025
- Federal income tax withheld: $19,899
- Total payments: $19,899
- Refund: $13,874

Connections:
- Total income is Wages from W-2 forms plus Ordinary dividends.
- Qualified dividends are part of Ordinary dividends.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income and Qualified dividends by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text: The total income for the year 2026 is the sum of wages from W-2 forms and ordinary dividends, totaling $104,419. This amount is the same as the adjusted gross income, which is the same as the total deductions, which is the standard deduction of $24,150. The taxable income is the adjusted gross income minus the total deductions, resulting in $80,269. The tax on this taxable income is calculated using the 2026 tax rules based on the qualified dividends of $1,949 and the child tax credit of $4,400, resulting in a total tax of $6,025. The federal income tax withheld is the same as the total payments, which is $19,899. The final refund is the total payments minus the total tax, resulting in $13,874.

### e26: rejected: TOO_LONG

````text
Facts:
- Tax year: 2026
- Filing status: Head of household
- Children counted for the child tax credit: 1
- Wages from W-2 forms: $124,770
- Total income: $124,770
- Adjusted gross income: $124,770
- Standard deduction: $24,150
- Total deductions: $24,150
- Taxable income: $100,620
- Tax on taxable income: $15,037
- Child tax credit and credit for other dependents: $2,200
- Total tax: $12,837
- Federal income tax withheld: $2,495
- Total payments: $2,495
- Amount owed: $10,342

Connections:
- Total income is the same as Wages from W-2 forms.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Amount owed is Total tax minus Total payments.
````

Model text: The facts state that the taxpayer has $124,770 in wages from W-2 forms, which is the same as their total income. This amount is calculated by adding the Wages from W-2 forms to the Total income, which is the same as the Adjusted gross income. The Adjusted gross income is the same as the Total income, and the Total deductions are the same as the Standard deduction. The Taxable income is the Adjusted gross income minus the Total deductions, resulting in $100,620. The Tax on taxable income is calculated by the 2026 tax rules on this $100,620 taxable income, resulting in $15,037. The Total tax is the Tax on taxable income minus the Child tax credit and credit for other dependents, which is $2,200, resulting in $12,837. The Total payments are the same as the Federal income tax withheld, which is $2,495. Finally, the Amount owed is the Total tax ($12,837) minus the Total payments ($2,495), resulting in $10,342.

### e27: rejected: TOO_LONG

````text
Facts:
- Tax year: 2026
- Filing status: Head of household
- Children counted for the child tax credit: 3
- Wages from W-2 forms: $105,770
- Total income: $105,770
- Adjusted gross income: $105,770
- Standard deduction: $24,150
- Total deductions: $24,150
- Taxable income: $81,620
- Tax on taxable income: $10,859
- Child tax credit and credit for other dependents: $6,600
- Total tax: $4,259
- Federal income tax withheld: $21,154
- Total payments: $21,154
- Refund: $16,895

Connections:
- Total income is the same as Wages from W-2 forms.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Refund is Total payments minus Total tax.
````

Model text (cut off at the token limit): The reader receives a summary of the federal income tax result for the year 2026, detailing the calculation steps and final figures. The process begins with the filing status being a Head of Household, which affects the number of children counted for the child tax credit. The Wages from W-2 forms total $105,770, and this amount is also the Total income. Adjusted gross income is calculated by adding the Wages from W-2 forms to the Total income, resulting in $105,770. The Standard deduction is $24,150, and Total deductions are also $24,150, meaning these are the same figures. Taxable income is determined by subtracting the Total deductions from Adjusted gross income, which equals $81,620. The tax on taxable income is calculated using the 2026 tax rules based on this taxable income. The Child tax credit and credit for other dependents are $6,600, and Total tax is the tax on taxable income minus these credits, resulting in $4,259. The Federal income tax withheld is $21,154, which is the same as Total payments.

### e28: rejected: TOO_LONG

````text
Facts:
- Tax year: 2026
- Filing status: Head of household
- Children counted for the child tax credit: 1
- Wages from W-2 forms: $115,299
- Taxable interest: $892
- Ordinary dividends: $4,359
- Qualified dividends: $1,742
- Total income: $120,550
- Adjusted gross income: $120,550
- Standard deduction: $24,150
- Total deductions: $24,150
- Taxable income: $96,400
- Tax on taxable income: $13,991
- Child tax credit and credit for other dependents: $2,200
- Total tax: $11,791
- Federal income tax withheld: $2,305
- Total payments: $2,305
- Amount owed: $9,486

Connections:
- Total income is Wages from W-2 forms plus Taxable interest plus Ordinary dividends.
- Qualified dividends are part of Ordinary dividends.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income and Qualified dividends by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are the same as Federal income tax withheld.
- Amount owed is Total tax minus Total payments.
````

Model text (cut off at the token limit): The total income for the year 2026 was calculated by adding the Wages from W-2 forms of $115,299, the Taxable interest of $892, and the Ordinary dividends of $4,359 to reach a total of $120,550. This total figure is the same as the Adjusted gross income, which is the same as the Total income. The Standard deduction for the head of household was $24,150, and the Total deductions were also $24,150, meaning the taxable income is the difference between the Adjusted gross income and the Total deductions, which is $96,400. The tax on this taxable income was calculated using the 2026 tax rules and the Qualified dividends of $1,742, resulting in a tax of $13,991. Finally, the Child tax credit and credit for other dependents were $2,200, so the total tax liability was the difference between the tax on taxable income and the credit, which is $11,791. The federal income tax withheld was $2,305, and the amount owed

### e29: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Head of household
- Children counted for the child tax credit: 2
- Wages from W-2 forms: $39,834
- Taxable interest: $1,838
- Total income: $41,672
- Adjusted gross income: $41,672
- Standard deduction: $24,150
- Total deductions: $24,150
- Taxable income: $17,522
- Tax on taxable income: $1,753
- Child tax credit and credit for other dependents: $1,753
- Total tax: $0
- Federal income tax withheld: $7,966
- Refundable child tax credit: $2,647
- Total payments: $10,613
- Refund: $10,613

Connections:
- Total income is Wages from W-2 forms plus Taxable interest.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are Federal income tax withheld plus Refundable child tax credit.
- Refund is Total payments minus Total tax.
````

Model text: In 2026, a Head of Household with $39,834 in Wages and $1,838 in Taxable Interest totaling $41,672 earned a taxable income of $17,522 after deducting $24,150 in deductions. This taxable income resulted in a tax liability of $1,753, which was offset by a Child Tax Credit of $1,753, resulting in a final tax payment of $0. The withheld tax was $7,966, while the refundable portion of the credit was $2,647, leading to a total of $10,613 in payments.

### e30: passes the guard

````text
Facts:
- Tax year: 2026
- Filing status: Head of household
- Children counted for the child tax credit: 3
- Wages from W-2 forms: $75,823
- Total income: $75,823
- Adjusted gross income: $75,823
- Standard deduction: $24,150
- Total deductions: $24,150
- Taxable income: $51,673
- Tax on taxable income: $5,847
- Child tax credit and credit for other dependents: $5,847
- Total tax: $0
- Federal income tax withheld: $1,516
- Refundable child tax credit: $753
- Total payments: $2,269
- Refund: $2,269

Connections:
- Total income is the same as Wages from W-2 forms.
- Adjusted gross income is the same as Total income.
- Total deductions are the same as Standard deduction.
- Taxable income is Adjusted gross income minus Total deductions.
- Tax on taxable income is worked out from Taxable income by the 2026 tax rules.
- Total tax is Tax on taxable income minus Child tax credit and credit for other dependents.
- Total payments are Federal income tax withheld plus Refundable child tax credit.
- Refund is Total payments minus Total tax.
````

Model text: In 2026, a Head of Household with $75,823 in wages and $51,673 in taxable income paid $1,516 in federal income tax withheld. This tax was calculated on the $51,673 after applying the standard deduction of $24,150 and the 2026 tax brackets. The remaining tax liability was covered by the child tax credit and other dependents, resulting in a total tax of $5,847. Consequently, the total tax paid was $5,847, which was offset against the $1,516 withheld tax to produce a final total of $0.

## Boxes not correct after the guard, option A

| document | page | form | box | truth | proposed | kept | reason | outcome |
|---|---|---|---|---|---|---|---|---|
| w2-grid-01 | 1 | W-2 | box1 | 82965.02 | 1 | 1 |  | wrong |
| w2-grid-01 | 1 | W-2 | box2 | 9126.15 | 2 | 2 |  | wrong |
| w2-grid-01 | 1 | W-2 | box3 | 82965.02 | 3 | 3 |  | wrong |
| w2-grid-01 | 1 | W-2 | box4 | 5143.83 | 4 | 4 |  | wrong |
| w2-grid-01 | 1 | W-2 | box5 | 82965.02 | 5 | 5 |  | wrong |
| w2-grid-01 | 1 | W-2 | box6 | 1202.99 | 6 | 6 |  | wrong |
| w2-grid-01 | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-grid-01 | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
| w2-grid-02 | 1 | W-2 | box1 | 87908.29 | 1 | 1 |  | wrong |
| w2-grid-02 | 1 | W-2 | box2 | 16702.58 | 2 | 2 |  | wrong |
| w2-grid-02 | 1 | W-2 | box3 | 92996.59 | 3 | 3 |  | wrong |
| w2-grid-02 | 1 | W-2 | box4 | 5765.79 | 4 | 4 |  | wrong |
| w2-grid-02 | 1 | W-2 | box5 | 92996.59 | 5 | 5 |  | wrong |
| w2-grid-02 | 1 | W-2 | box6 | 1348.45 | 6 | 6 |  | wrong |
| w2-grid-02 | 1 | W-2 | box10 | 1460.46 | 10 | 10 |  | wrong |
| w2-grid-02 | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
| w2-grid-02 | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02 | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03 | 1 | W-2 | box10 |  | 0 | 0 |  | extra |
| w2-grid-03 | 1 | W-2 | box11 | 3911.54 | 0 | 0 |  | wrong |
| w2-grid-04 | 1 | W-2 | box5 | 107780.17 | 1562.81 | 1562.81 |  | wrong |
| w2-grid-04 | 1 | W-2 | box10 |  | 107780.17 | 107780.17 |  | extra |
| w2-grid-04 | 1 | W-2 | box11 |  | 3810.59 | 3810.59 |  | extra |
| w2-grid-04 | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01 | 1 | W-2 | box5 | 111498.30 | 1616.73 | 1616.73 |  | wrong |
| w2-four-up-01 | 1 | W-2 | box6 | 1616.73 | 111498.30 | 111498.30 |  | wrong |
| w2-four-up-01 | 1 | W-2 | box10 |  | 109646.92 | 109646.92 |  | extra |
| w2-four-up-01 | 1 | W-2 | box11 |  | 111498.30 | 111498.30 |  | extra |
| w2-four-up-01 | 1 | W-2 | box12 D | 1851.38 |  |  |  | empty |
| w2-four-up-01 | 1 | W-2 | box12 AA | 4056.92 |  |  |  | empty |
| w2-four-up-02 | 1 | W-2 | box11 |  | 782.40 | 782.40 |  | extra |
| w2-four-up-02 | 1 | W-2 | box12 E | 5278.47 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box10 |  | 1989.01 | 1989.01 |  | extra |
| w2-four-up-03 | 1 | W-2 | box12 E | 8052.85 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box12 DD | 3801.11 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box12 C | 2870.58 |  |  |  | empty |
| w2-four-up-04 | 1 | W-2 | box1 | 49820.52 |  |  | NOT_JSON | empty |
| w2-four-up-04 | 1 | W-2 | box2 | 6476.67 |  |  | NOT_JSON | empty |
| w2-four-up-04 | 1 | W-2 | box3 | 49820.52 |  |  | NOT_JSON | empty |
| w2-four-up-04 | 1 | W-2 | box4 | 3088.87 |  |  | NOT_JSON | empty |
| w2-four-up-04 | 1 | W-2 | box5 | 49820.52 |  |  | NOT_JSON | empty |
| w2-four-up-04 | 1 | W-2 | box6 | 722.40 |  |  | NOT_JSON | empty |
| w2-four-up-04 | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-04 | 1 | W-2 | box1 | 52324.36 |  |  | NOT_JSON | empty |
| w2-list-04 | 1 | W-2 | box2 | 10464.87 |  |  | NOT_JSON | empty |
| w2-list-04 | 1 | W-2 | box3 | 52324.36 |  |  | NOT_JSON | empty |
| w2-list-04 | 1 | W-2 | box4 | 3244.11 |  |  | NOT_JSON | empty |
| w2-list-04 | 1 | W-2 | box5 | 52324.36 |  |  | NOT_JSON | empty |
| w2-list-04 | 1 | W-2 | box6 | 758.70 |  |  | NOT_JSON | empty |
| w2-list-04 | 1 | W-2 | box12 DD | 9539.84 |  |  |  | empty |
| w2-list-04 | 1 | W-2 | box12 J | 5856.47 |  |  |  | empty |
| w2-list-04 | 1 | W-2 | box12 BB | 4703.07 |  |  |  | empty |
| int-grid-01 | 1 | 1099-INT | box1 | 3048.83 | 1 | 1 |  | wrong |
| int-grid-01 | 1 | 1099-INT | box3 | 1068.38 | 3 | 3 |  | wrong |
| int-grid-01 | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-grid-01 | 1 | 1099-INT | box8 | 1541.28 | 8 | 8 |  | wrong |
| int-grid-02 | 1 | 1099-INT | box1 | 38.86 | 1 | 1 |  | wrong |
| int-grid-02 | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-grid-02 | 1 | 1099-INT | box4 | 13.10 | 4 | 4 |  | wrong |
| int-grid-02 | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-01 | 1 | 1099-INT | box3 |  | 0 | 0 |  | extra |
| int-statement-01 | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| int-statement-02 | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| int-statement-02 | 1 | 1099-INT | box8 |  | 0 | 0 |  | extra |
| int-statement-03 | 1 | 1099-INT | box3 |  | 0.00 | 0.00 |  | extra |
| int-statement-03 | 1 | 1099-INT | box8 |  | 0.00 | 0.00 |  | extra |
| div-grid-01 | 1 | 1099-DIV | box1a | 3468.79 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-01 | 1 | 1099-DIV | box1b | 356.57 | 5678.90 |  | NOT_IN_TEXT | empty |
| div-grid-01 | 1 | 1099-DIV | box2a | 803.55 | 2345.67 |  | NOT_IN_TEXT | empty |
| div-grid-01 | 1 | 1099-DIV | box5 | 1077.50 | 4567.89 |  | NOT_IN_TEXT | empty |
| div-grid-02 | 1 | 1099-DIV | box1a | 4631.01 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-02 | 1 | 1099-DIV | box2a |  | 285.30 | 285.30 |  | extra |
| div-grid-02 | 1 | 1099-DIV | box4 | 113.87 | 3232 | 3232 |  | wrong |
| div-grid-02 | 1 | 1099-DIV | box5 |  | 113.87 | 113.87 |  | extra |
| div-grid-02 | 1 | 1099-DIV | box7 | 285.30 | 00000 | 00000 |  | wrong |
| div-grid-02 | 1 | 1099-DIV | box12 |  | 138.93 | 138.93 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box2a |  | 0 | 0 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box5 |  | 0 | 0 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| div-statement-02 | 1 | 1099-DIV | box4 |  | 0.00 | 0.00 |  | extra |
| div-statement-02 | 1 | 1099-DIV | box5 |  | 0.00 | 0.00 |  | extra |
| div-statement-02 | 1 | 1099-DIV | box12 |  | 0.00 | 0.00 |  | extra |
| div-statement-03 | 1 | 1099-DIV | box2a |  | 0 | 0 |  | extra |
| div-statement-03 | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| consolidated-01 | 1 | 1099-INT | box3 |  | 13.18 | 13.18 |  | extra |
| consolidated-01 | 1 | 1099-INT | box4 | 13.18 | 112.45 | 112.45 |  | wrong |
| consolidated-01 | 2 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| consolidated-02 | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| consolidated-02 | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| consolidated-02 | 2 | 1099-DIV | box2a |  | 0 | 0 |  | extra |
| consolidated-02 | 2 | 1099-DIV | box5 |  | 0 | 0 |  | extra |
| consolidated-02 | 2 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| w2-grid-01-folded-photo | 1 | W-2 | box1 | 82965.02 | 1 | 1 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box2 | 9126.15 | 2 | 2 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box3 | 82965.02 | 3 | 3 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box4 | 5143.83 | 4 | 4 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box5 | 82965.02 | 5 | 5 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box6 | 1202.99 | 6 | 6 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-grid-01-folded-photo | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
| w2-grid-02-photo | 1 | W-2 | box1 | 87908.29 | 1 | 1 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box2 | 16702.58 | 2 | 2 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box3 | 92996.59 | 3 | 3 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box4 | 5765.79 | 4 | 4 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box5 | 92996.59 | 5 | 5 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box6 | 1348.45 | 6 | 6 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box10 | 1460.46 | 10 | 10 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
| w2-grid-02-photo | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03-photo | 1 | W-2 | box2 | 8518.81 | 47326.71 | 47326.71 |  | wrong |
| w2-grid-03-photo | 1 | W-2 | box3 | 47326.71 | 8518.81 | 8518.81 |  | wrong |
| w2-grid-03-photo | 1 | W-2 | box4 | 2934.26 | 47326.71 | 47326.71 |  | wrong |
| w2-grid-03-photo | 1 | W-2 | box5 | 47326.71 | 2934.26 | 2934.26 |  | wrong |
| w2-grid-03-photo | 1 | W-2 | box6 | 686.24 | 47326.71 | 47326.71 |  | wrong |
| w2-grid-03-photo | 1 | W-2 | box10 |  | 3911.54 | 3911.54 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box2 | 7544.61 | 2 | 2 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box3 | 107780.17 | 3 | 3 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box4 | 6682.37 | 4 | 4 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box5 | 107780.17 | 5 | 5 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box6 | 1562.81 | 6 | 6 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01-scan | 1 | W-2 | box5 | 111498.30 | 1616.73 | 1616.73 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box6 | 1616.73 | 111498.30 | 111498.30 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box10 |  | 1851.38 | 1851.38 |  | extra |
| w2-four-up-01-scan | 1 | W-2 | box11 |  | 4056.92 | 4056.92 |  | extra |
| w2-four-up-01-scan | 1 | W-2 | box12 D | 1851.38 |  |  |  | empty |
| w2-four-up-01-scan | 1 | W-2 | box12 AA | 4056.92 |  |  |  | empty |
| w2-four-up-02-scan | 1 | W-2 | box11 |  | 5278.47 | 5278.47 |  | extra |
| w2-four-up-02-scan | 1 | W-2 | box12 E | 5278.47 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box4 | 1969.82 | 460.68 | 460.68 |  | wrong |
| w2-four-up-03-photo | 1 | W-2 | box10 |  | 1989.01 | 1989.01 |  | extra |
| w2-four-up-03-photo | 1 | W-2 | box12 E | 8052.85 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box12 DD | 3801.11 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box12 C | 2870.58 |  |  |  | empty |
| w2-four-up-04-photo | 1 | W-2 | box1 | 49820.52 |  |  | NOT_JSON | empty |
| w2-four-up-04-photo | 1 | W-2 | box2 | 6476.67 |  |  | NOT_JSON | empty |
| w2-four-up-04-photo | 1 | W-2 | box3 | 49820.52 |  |  | NOT_JSON | empty |
| w2-four-up-04-photo | 1 | W-2 | box4 | 3088.87 |  |  | NOT_JSON | empty |
| w2-four-up-04-photo | 1 | W-2 | box5 | 49820.52 |  |  | NOT_JSON | empty |
| w2-four-up-04-photo | 1 | W-2 | box6 | 722.40 |  |  | NOT_JSON | empty |
| w2-four-up-04-photo | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-01-scan | 1 | W-2 | box2 | 17685.88 | 17685.8 |  | NOT_IN_TEXT | empty |
| w2-list-01-scan | 1 | W-2 | box6 | 1602.78 | 110536.77 | 110536.77 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box2 | 8400.69 | 4734.94 | 4734.94 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box3 | 76369.92 | 3038.81 | 3038.81 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box4 | 4734.94 | 76369.92 | 76369.92 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box5 | 76369.92 | 1107.36 | 1107.36 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box6 | 1107.36 | 3038.81 | 3038.81 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box10 | 3038.81 | 76369.92 | 76369.92 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box11 |  | 4582.20 | 4582.20 |  | extra |
| w2-list-03-scan | 1 | W-2 | box1 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box3 | 55974.49 | 3470.42 | 3470.42 |  | wrong |
| w2-list-03-scan | 1 | W-2 | box4 | 3470.42 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box5 | 55974.49 | 811.63 | 811.63 |  | wrong |
| w2-list-03-scan | 1 | W-2 | box6 | 811.63 | 2383.27 | 2383.27 |  | wrong |
| w2-list-03-scan | 1 | W-2 | box11 | 2383.27 | 11 | 11 |  | wrong |
| w2-list-04-folded-photo | 1 | W-2 | box1 | 52324.36 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box2 | 10464.87 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box3 | 52324.36 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box4 | 3244.11 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box5 | 52324.36 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box6 | 758.70 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 DD | 9539.84 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 J | 5856.47 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 BB | 4703.07 |  |  |  | empty |
| int-grid-01-photo | 1 | 1099-INT | box1 | 3048.83 | 1 | 1 |  | wrong |
| int-grid-01-photo | 1 | 1099-INT | box3 | 1068.38 | 3 |  | NOT_IN_TEXT | empty |
| int-grid-01-photo | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-grid-01-photo | 1 | 1099-INT | box8 | 1541.28 | 8 | 8 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box1 | 38.86 | 1 | 1 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-grid-02-scan | 1 | 1099-INT | box4 | 13.10 | 4 | 4 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box1 | 1000.16 | 1 | 1 |  | wrong |
| int-statement-01-photo | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box8 | 512.68 | 8 | 8 |  | wrong |
| int-statement-02-scan | 1 | 1099-INT | box1 | 3353.78 | 1 | 1 |  | wrong |
| int-statement-02-scan | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| int-statement-02-scan | 1 | 1099-INT | box8 |  | 0 | 0 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box1 | 2920.63 | 1 | 1 |  | wrong |
| int-statement-03-photo | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box4 | 148.15 | 4 | 4 |  | wrong |
| int-statement-03-photo | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box1a | 3468.79 | 356.57 | 356.57 |  | wrong |
| div-grid-01-folded-photo | 1 | 1099-DIV | box1b | 356.57 | 0 | 0 |  | wrong |
| div-grid-01-folded-photo | 1 | 1099-DIV | box2a | 803.55 | 3468.79 | 3468.79 |  | wrong |
| div-grid-01-folded-photo | 1 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box5 | 1077.50 | 0 | 0 |  | wrong |
| div-grid-01-folded-photo | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box1a | 4631.01 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-02-photo | 1 | 1099-DIV | box2a |  | 1250 | 1250 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box4 | 113.87 | 3232 | 3232 |  | wrong |
| div-grid-02-photo | 1 | 1099-DIV | box5 |  | 285.30 | 285.30 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box7 | 285.30 | 0 | 0 |  | wrong |
| div-grid-02-photo | 1 | 1099-DIV | box12 |  | 11 | 11 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box2a |  | 1250 | 1250 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box4 |  | 377.03 | 377.03 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box5 |  | 160.12 | 160.12 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box12 | 377.03 |  |  |  | empty |
| div-statement-02-scan | 1 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box5 |  | 0 | 0 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box7 | 468.40 | 468.40 |  | NOT_IN_TEXT | empty |
| div-statement-02-scan | 1 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box1a | 776.24 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box1b | 210.31 | 776.2 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box2a |  | 210.31 | 210.31 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box4 | 209.68 | 0 | 0 |  | wrong |
| div-statement-03-folded-photo | 1 | 1099-DIV | box5 | 922.74 | 209.68 |  | NOT_IN_TEXT | empty |

## Boxes not correct after the guard, option B

| document | page | form | box | truth | proposed | kept | reason | outcome |
|---|---|---|---|---|---|---|---|---|
| w2-grid-01-folded-photo | 1 | W-2 | box6 | 1202.99 | 6202.99 |  | NOT_IN_TEXT | empty |
| w2-grid-02-photo | 1 | W-2 | box5 | 92996.59 | 1348.45 | 1348.45 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box6 | 1348.45 | 1460.46 | 1460.46 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box10 | 1460.46 | 12c |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03-photo | 1 | W-2 | box11 | 3911.54 |  |  |  | empty |
| w2-grid-04-scan | 1 | W-2 | box6 | 1562.81 | 6682.37 | 6682.37 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box10 |  | 107780.17 | 107780.17 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box11 |  | 3810.59 | 3810.59 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01-scan | 1 | W-2 | box1 | 109646.92 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-four-up-01-scan | 1 | W-2 | box2 | 12061.16 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-four-up-01-scan | 1 | W-2 | box3 | 111498.30 | 3 Social security wages |  | FORMAT | empty |
| w2-four-up-01-scan | 1 | W-2 | box4 | 6912.89 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-four-up-01-scan | 1 | W-2 | box5 | 111498.30 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-four-up-01-scan | 1 | W-2 | box6 | 1616.73 | 6 Medicare tax withheld |  | FORMAT | empty |
| w2-four-up-01-scan | 1 | W-2 | box12 D | 1851.38 |  |  |  | empty |
| w2-four-up-01-scan | 1 | W-2 | box12 AA | 4056.92 |  |  |  | empty |
| w2-four-up-02-scan | 1 | W-2 | box1 | 36444.84 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box2 | 6924.52 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box3 | 41723.31 | 3 Social security wages |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box4 | 2586.85 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box5 | 41723.31 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box6 | 604.99 | 6 Medicare tax withheld |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box10 | 782.40 | 10 Dependent care benefits |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box12 E | 5278.47 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box1 | 23718.45 |  |  | NOT_JSON | empty |
| w2-four-up-03-photo | 1 | W-2 | box2 | 4506.51 |  |  | NOT_JSON | empty |
| w2-four-up-03-photo | 1 | W-2 | box3 | 31771.30 |  |  | NOT_JSON | empty |
| w2-four-up-03-photo | 1 | W-2 | box4 | 1969.82 |  |  | NOT_JSON | empty |
| w2-four-up-03-photo | 1 | W-2 | box5 | 31771.30 |  |  | NOT_JSON | empty |
| w2-four-up-03-photo | 1 | W-2 | box6 | 460.68 |  |  | NOT_JSON | empty |
| w2-four-up-03-photo | 1 | W-2 | box11 | 1989.01 |  |  | NOT_JSON | empty |
| w2-four-up-03-photo | 1 | W-2 | box12 E | 8052.85 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box12 DD | 3801.11 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box12 C | 2870.58 |  |  |  | empty |
| w2-four-up-04-photo | 1 | W-2 | box1 | 49820.52 | 1 | 1 |  | wrong |
| w2-four-up-04-photo | 1 | W-2 | box2 | 6476.67 | 2 | 2 |  | wrong |
| w2-four-up-04-photo | 1 | W-2 | box3 | 49820.52 | 3 | 3 |  | wrong |
| w2-four-up-04-photo | 1 | W-2 | box4 | 3088.87 | 4 | 4 |  | wrong |
| w2-four-up-04-photo | 1 | W-2 | box5 | 49820.52 | 5 | 5 |  | wrong |
| w2-four-up-04-photo | 1 | W-2 | box6 | 722.40 | 6 | 6 |  | wrong |
| w2-four-up-04-photo | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-four-up-04-photo | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
| w2-four-up-04-photo | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-01-scan | 1 | W-2 | box2 | 17685.88 | 17685.88 |  | NOT_IN_TEXT | empty |
| w2-list-01-scan | 1 | W-2 | box5 | 110536.77 | Box 5 |  | FORMAT | empty |
| w2-list-01-scan | 1 | W-2 | box6 | 1602.78 | 110536.77 | 110536.77 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box3 | 76369.92 | 4734.94 | 4734.94 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box4 | 4734.94 | 76369.92 | 76369.92 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box5 | 76369.92 | 1107.36 | 1107.36 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box6 | 1107.36 | 3038.81 | 3038.81 |  | wrong |
| w2-list-03-scan | 1 | W-2 | box1 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box3 | 55974.49 | 3470.42 | 3470.42 |  | wrong |
| w2-list-03-scan | 1 | W-2 | box4 | 3470.42 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box5 | 55974.49 | 811.63 | 811.63 |  | wrong |
| w2-list-03-scan | 1 | W-2 | box6 | 811.63 | 2383.27 | 2383.27 |  | wrong |
| w2-list-03-scan | 1 | W-2 | box11 | 2383.27 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box1 | 52324.36 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box2 | 10464.87 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box3 | 52324.36 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box4 | 3244.11 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box5 | 52324.36 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box6 | 758.70 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 DD | 9539.84 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 J | 5856.47 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 BB | 4703.07 |  |  |  | empty |
| int-grid-01-photo | 1 | 1099-INT | box4 |  | 1541.28 | 1541.28 |  | extra |
| int-grid-01-photo | 1 | 1099-INT | box8 | 1541.28 | 91.46 | 91.46 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-grid-02-scan | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box1 | 1000.16 | 1 | 1 |  | wrong |
| int-statement-01-photo | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box8 | 512.68 | 8 | 8 |  | wrong |
| int-statement-02-scan | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-statement-02-scan | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box1 | 2920.63 | 1 | 1 |  | wrong |
| int-statement-03-photo | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box4 | 148.15 | 4 | 4 |  | wrong |
| int-statement-03-photo | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box1a | 3468.79 | 356.57 | 356.57 |  | wrong |
| div-grid-01-folded-photo | 1 | 1099-DIV | box1b | 356.57 | 3468.79 | 3468.79 |  | wrong |
| div-grid-01-folded-photo | 1 | 1099-DIV | box4 |  | 104.06 | 104.06 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box12 |  | 12 | 12 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box2a |  | 1250 | 1250 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box5 |  | 285.30 | 285.30 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box12 |  | 138.93 | 138.93 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box4 |  | 160.12 | 160.12 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box5 |  | 377.03 | 377.03 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box7 |  | 160.12 | 160.12 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box4 |  | 4.38 | 4.38 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box5 |  | 5 | 5 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box7 | 468.40 | 468.40 |  | NOT_IN_TEXT | empty |
| div-statement-02-scan | 1 | 1099-DIV | box12 |  | 12 | 12 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box1a | 776.24 | 776.24 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box2a |  | 210.31 | 210.31 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box4 | 209.68 | 209.68 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box5 | 922.74 | 1863.46 | 1863.46 |  | wrong |
| div-statement-03-folded-photo | 1 | 1099-DIV | box12 | 1863.46 | 23.29 | 23.29 |  | wrong |

