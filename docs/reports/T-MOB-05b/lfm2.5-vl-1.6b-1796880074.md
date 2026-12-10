# T-MOB-05b: G-RT measurement, lfm2.5-vl-1.6b

Device iPhone17,2, iOS 27.2.1. Prompt v3. Set SHA-256 `7e391403a524af03cc04cf564d5d881f0ddb9bb9efd19f11108062709ce37432`. Started 2026-12-10T05:21:14Z.

Finished: yes. Limit: none, every item. Error: none.

Load: lfm2.5-vl-1.6b, GPU, 981.5 ms, 1,314,006,144 file bytes, memory available before 3,525,851,392 and after 2,814,702,648 bytes.

Thermal states seen: fair, nominal, serious. Lowest memory available before a request: 2,758,275,552 bytes. Highest footprint peak: 792,727,120 bytes.

## Criteria: option A (text only)

| # | Criterion | Measured | Target | Status |
|---|---|---|---|---|
| 1 | Size | 730,896,256 bytes | at most 1,000,000,000 bytes | met |
| 2 | Survives | finished yes; 30 of 30 explanations; 48 of 48 pages | a full run: every explanation and every page answered, with the model loaded | met |
| 3 | Reads | correct 39.8% (102 of 256 printed boxes); wrong or extra 54.3% (68 wrong, 71 extra) | correct at least 95%; wrong or extra at most 1% | not met (before the reading guard's keep rule: correct 40.2%, wrong or extra 70.7%) |
| 4 | Speed | documents: 46, max 6.7 s (first 3.8 s, median 3.5 s, 95th 5.8 s); first word max 1.1 s; whole explanation max 5.9 s | a document at most 20 s; a first word at most 5 s; a whole explanation at most 15 s | met |
| 5 | Explains | 27 of 30 pass the guard | at least 27 pass, and no explanation misdescribes the calculation | met (the architect reads every explanation for misdescription; see the report) |

Reads, after the guard: printed 256, correct 102, wrong 68, empty 86, extra 71. Before the guard: correct 103, wrong 103, empty 50, extra 78.
Option A on the pages option B reads, after the guard: printed 122, correct 36, wrong 32, extra 32.
By kind pdf: printed 134, correct 66, wrong 36, empty 32, extra 39.
By kind folded-photo: printed 24, correct 10, wrong 3, empty 11, extra 6.
By kind photo: printed 51, correct 12, wrong 19, empty 20, extra 10.
By kind scan: printed 47, correct 14, wrong 10, empty 23, extra 16.
By form W-2: printed 182, correct 61, wrong 47, empty 74, extra 23.
By form 1099-INT: printed 26, correct 10, wrong 13, empty 3, extra 22.
By form 1099-DIV: printed 48, correct 31, wrong 8, empty 9, extra 26.

## Criteria: option B (text with the page picture)

| # | Criterion | Measured | Target | Status |
|---|---|---|---|---|
| 1 | Size | 1,314,006,144 bytes | at most 1,000,000,000 bytes | not met |
| 2 | Survives | finished yes; 30 of 30 explanations; 22 of 22 pages | a full run: every explanation and every page answered, with the model loaded | met |
| 3 | Reads | correct 44.3% (54 of 122 printed boxes); wrong or extra 22.1% (11 wrong, 16 extra) | correct at least 95%; wrong or extra at most 1% | not met (before the reading guard's keep rule: correct 50.0%, wrong or extra 26.2%) |
| 4 | Speed | documents: 22, max 23.8 s (first 18.4 s, median 19.0 s, 95th 23.2 s); first word max 1.1 s; whole explanation max 5.9 s | a document at most 20 s; a first word at most 5 s; a whole explanation at most 15 s | not met |
| 5 | Explains | 27 of 30 pass the guard | at least 27 pass, and no explanation misdescribes the calculation | met (the architect reads every explanation for misdescription; see the report) |

Reads, after the guard: printed 122, correct 54, wrong 11, empty 57, extra 16. Before the guard: correct 61, wrong 13, empty 48, extra 19.
By kind folded-photo: printed 24, correct 11, wrong 5, empty 8, extra 3.
By kind photo: printed 51, correct 16, wrong 3, empty 32, extra 4.
By kind scan: printed 47, correct 27, wrong 3, empty 17, extra 9.
By form W-2: printed 91, correct 36, wrong 10, empty 45, extra 8.
By form 1099-INT: printed 11, correct 7, wrong 1, empty 3, extra 5.
By form 1099-DIV: printed 20, correct 11, wrong 0, empty 9, extra 3.

## Explanations: 27 of 30 pass the guard

The architect reads each text against its facts for misdescription (criterion 5). The guard checks only the rules of D-81.

### e01: passes the guard

````text
Tax year: 2026
Filing status: Single

Steps:
- Total income is $75,220: wages from W-2 forms of $74,395 plus ordinary dividends of $825.
- Of the ordinary dividends, $633 are qualified dividends.
- Adjusted gross income is $75,220, the same as total income.
- Total deductions are $16,100, which is the standard deduction.
- Taxable income is $59,120: adjusted gross income minus total deductions.
- Tax on taxable income is $7,672, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $7,672, the same as tax on taxable income.
- Total payments are $14,879, which is federal income tax withheld.
- The refund is $7,207: total payments minus total tax.
````

Model text: For the 2026 tax year, the person had $75,220 in income, including $74,395 from wages and $825 from dividends. They paid $7,672 in taxes, resulting in a refund of $7,207.

### e02: passes the guard

````text
Tax year: 2026
Filing status: Single

Steps:
- Total income is $130,637, which is wages from W-2 forms.
- Adjusted gross income is $130,637, the same as total income.
- Total deductions are $16,100, which is the standard deduction.
- Taxable income is $114,537: adjusted gross income minus total deductions.
- Tax on taxable income is $20,087, worked out from taxable income by the 2026 tax rules.
- Total tax is $20,087, the same as tax on taxable income.
- Total payments are $2,612, which is federal income tax withheld.
- The amount owed is $17,475: total tax minus total payments.
````

Model text: For the 2026 tax year, the person with a single filing status earned $130,637 in wages from W-2 forms. They had $16,100 in total deductions, which included the standard deduction. This left them with $114,537 in taxable income. The tax on this income was calculated at $20,087 using the 2026 tax rules. The total tax paid was $20,087, which is the same as the tax on taxable income. The person also made $2,612 in federal income tax withholding. The amount owed to the government was $17,475, which is the difference between the total tax paid and the tax withheld.

### e03: passes the guard

````text
Tax year: 2026
Filing status: Single

Steps:
- Total income is $48,339: wages from W-2 forms of $44,886 plus taxable interest of $3,453.
- Adjusted gross income is $48,339, the same as total income.
- Total deductions are $24,150: the standard deduction of $18,150 plus the senior deduction of $6,000.
- Taxable income is $24,189: adjusted gross income minus total deductions.
- Tax on taxable income is $2,653, worked out from taxable income by the 2026 tax rules.
- Total tax is $2,653, the same as tax on taxable income.
- Total payments are $8,977, which is federal income tax withheld.
- The refund is $6,324: total payments minus total tax.
````

Model text: For the 2026 tax year, the person filed as single and had total income of $48,339, which included wages from W-2 forms of $44,886 and taxable interest of $3,453. The adjusted gross income was the same as the total income, at $48,339. The total deductions were $24,150, which included the standard deduction of $18,150 and a senior deduction of $6,000. This left a taxable income of $24,189. The tax on this income was $2,653, calculated from the taxable income. The total tax paid was $2,653, the same as the tax on the income. The person received a refund of $6,324, which was the difference between the total payments (federal income tax withheld) and the total tax.

### e04: passes the guard

````text
Tax year: 2026
Filing status: Single

Steps:
- Total income is $113,457: wages from W-2 forms of $108,542 plus taxable interest of $3,632 plus ordinary dividends of $1,283.
- Of the ordinary dividends, $1,136 are qualified dividends.
- Adjusted gross income is $113,457, the same as total income.
- Total deductions are $16,100, which is the standard deduction.
- Taxable income is $97,357: adjusted gross income minus total deductions.
- Tax on taxable income is $16,052, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $16,052, the same as tax on taxable income.
- Total payments are $2,170, which is federal income tax withheld.
- The amount owed is $13,882: total tax minus total payments.
````

Model text: For the 2026 tax year, the person had $113,457 in total income, including wages, interest, and dividends. They paid $16,052 in federal income tax, leaving them with $13,882 to pay.

### e05: passes the guard

````text
Tax year: 2026
Filing status: Single

Steps:
- Total income is $77,653, which is wages from W-2 forms.
- Adjusted gross income is $77,653, the same as total income.
- Total deductions are $16,100, which is the standard deduction.
- Taxable income is $61,553: adjusted gross income minus total deductions.
- Tax on taxable income is $8,259, worked out from taxable income by the 2026 tax rules.
- Total tax is $8,259, the same as tax on taxable income.
- Total payments are $15,530, which is federal income tax withheld.
- The refund is $7,271: total payments minus total tax.
````

Model text: For the 2026 tax year, the person filed as single and had $77,653 in income from W-2 forms. They paid $8,259 in federal income tax, which was the same as their taxable income. They used the standard deduction of $16,100, leaving $61,553 of income to be taxed. The tax on this income was $8,259, the same as the taxable income. They paid $15,530 in federal income tax withholding, and received a refund of $7,271, which is the difference between the payments and the tax.

### e06: passes the guard

````text
Tax year: 2026
Filing status: Single

Steps:
- Total income is $55,179, which is wages from W-2 forms.
- Adjusted gross income is $55,179, the same as total income.
- Total deductions are $24,150: the standard deduction of $18,150 plus the senior deduction of $6,000.
- Taxable income is $31,029: adjusted gross income minus total deductions.
- Tax on taxable income is $3,475, worked out from taxable income by the 2026 tax rules.
- Total tax is $3,475, the same as tax on taxable income.
- Total payments are $1,103, which is federal income tax withheld.
- The amount owed is $2,372: total tax minus total payments.
````

Model text: For the 2026 tax year, the person filed as single and earned $55,179 in wages from W-2 forms. They had $24,150 in total deductions, including a standard deduction of $18,150 and a senior deduction of $6,000. This left them with $31,029 in taxable income. Using the 2026 tax rules, they paid $3,475 in federal income tax, which is the same as the tax on their taxable income. They paid $1,103 in federal income tax withholding, and the amount owed is $2,372.

### e07: passes the guard

````text
Tax year: 2026
Filing status: Single

Steps:
- Total income is $67,795: wages from W-2 forms of $63,612 plus ordinary dividends of $4,183.
- Of the ordinary dividends, $385 are qualified dividends.
- Adjusted gross income is $67,795, the same as total income.
- Total deductions are $16,100, which is the standard deduction.
- Taxable income is $51,695: adjusted gross income minus total deductions.
- Tax on taxable income is $6,062, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $6,062, the same as tax on taxable income.
- Total payments are $12,722, which is federal income tax withheld.
- The refund is $6,660: total payments minus total tax.
````

Model text: For the 2026 tax year, the person had $67,795 in income, including $63,612 from wages and $4,183 from dividends. They paid $6,062 in taxes, resulting in a refund of $6,660.

### e08: passes the guard

````text
Tax year: 2026
Filing status: Single

Steps:
- Total income is $151,595: wages from W-2 forms of $149,653 plus taxable interest of $1,942.
- Adjusted gross income is $151,595, the same as total income.
- Total deductions are $16,100, which is the standard deduction.
- Taxable income is $135,495: adjusted gross income minus total deductions.
- Tax on taxable income is $25,117, worked out from taxable income by the 2026 tax rules.
- Total tax is $25,117, the same as tax on taxable income.
- Total payments are $2,993, which is federal income tax withheld.
- The amount owed is $22,124: total tax minus total payments.
````

Model text: For the 2026 tax year, the person filed as single and had total income of $151,595, which included wages from W-2 forms of $149,653 and taxable interest of $1,942. The adjusted gross income was the same as the total income, at $151,595. The total deductions were $16,100, which was the standard deduction. The taxable income was $135,495, calculated by subtracting the total deductions from the adjusted gross income. The tax on the taxable income was $25,117, determined by multiplying the taxable income by the 2026 tax rules. The total tax paid was $25,117, the same as the tax on the taxable income. The total payments made were $2,993, which was federal income tax withheld. The amount owed was $22,124, calculated by subtracting the total payments from the total tax.

### e09: passes the guard

````text
Tax year: 2026
Filing status: Single

Steps:
- Total income is $28,553: wages from W-2 forms of $26,447 plus taxable interest of $2,106.
- Adjusted gross income is $28,553, the same as total income.
- Total deductions are $24,150: the standard deduction of $18,150 plus the senior deduction of $6,000.
- Taxable income is $4,403: adjusted gross income minus total deductions.
- Tax on taxable income is $443, worked out from taxable income by the 2026 tax rules.
- Total tax is $443, the same as tax on taxable income.
- Total payments are $5,289, which is federal income tax withheld.
- The refund is $4,846: total payments minus total tax.
````

Model text: For the 2026 tax year, the person filed as single and had total income of $28,553, which included wages from W-2 forms of $26,447 and taxable interest of $2,106. The adjusted gross income was the same as the total income, at $28,553. The total deductions were $24,150, which included the standard deduction of $18,150 and a senior deduction of $6,000. This left a taxable income of $4,403. The tax on this income was $443, calculated from the taxable income. The total tax paid was $443, the same as the tax on the income. The person paid $5,289 in federal income tax withholding. They received a refund of $4,846, which was the difference between the total payments and the total tax.

### e10: passes the guard

````text
Tax year: 2026
Filing status: Single

Steps:
- Total income is $171,999: wages from W-2 forms of $166,845 plus ordinary dividends of $5,154.
- Of the ordinary dividends, $4,972 are qualified dividends.
- Adjusted gross income is $171,999, the same as total income.
- Total deductions are $16,100, which is the standard deduction.
- Taxable income is $155,899: adjusted gross income minus total deductions.
- Tax on taxable income is $29,566, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $29,566, the same as tax on taxable income.
- Total payments are $3,336, which is federal income tax withheld.
- The amount owed is $26,230: total tax minus total payments.
````

Model text: For the 2026 tax year, the person had $171,999 in income from their job and some dividends. They paid $29,566 in taxes, which is the same as the amount they paid in the previous year. They had to pay $3,336 in taxes, and they owed $26,230.

### e11: passes the guard

````text
Tax year: 2026
Filing status: Married filing jointly
Children counted for the child tax credit: 3

Steps:
- Total income is $128,875, which is wages from W-2 forms.
- Adjusted gross income is $128,875, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $96,675: adjusted gross income minus total deductions.
- Tax on taxable income is $11,105, worked out from taxable income by the 2026 tax rules.
- Total tax is $4,505: tax on taxable income of $11,105 minus the child tax credit and credit for other dependents of $6,600.
- Total payments are $25,774, which is federal income tax withheld.
- The refund is $21,269: total payments minus total tax.
````

Model text: For the 2026 tax year, a married couple with three children filed their taxes. Their total income came from W-2 forms and was $128,875. They had a standard deduction of $32,200, so their taxable income was $96,675. They paid $11,105 in taxes based on the 2026 rules, and received a refund of $21,269, which is the difference between what they paid and what they owed.

### e12: passes the guard

````text
Tax year: 2026
Filing status: Married filing jointly
Children counted for the child tax credit: 2

Steps:
- Total income is $33,851, which is wages from W-2 forms.
- Adjusted gross income is $33,851, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $1,651: adjusted gross income minus total deductions.
- Tax on taxable income is $166, worked out from taxable income by the 2026 tax rules.
- Total tax is $0: tax on taxable income of $166 minus the child tax credit and credit for other dependents of $166.
- Total payments are $4,077: federal income tax withheld of $677 plus the refundable child tax credit of $3,400.
- The refund is $4,077: total payments minus total tax.
````

Model text: For the 2026 tax year, a married couple with two children filed their taxes. Their total income came from W-2 forms and was $33,851. They had a standard deduction of $32,200, so their taxable income was $1,651. They paid $166 in taxes using the 2026 rules, and after using the child tax credit and credit for other dependents, they got a refund of $4,077. They paid $677 in federal income tax withholding and received a refund of $3,400, so their total payments were $4,077.

### e13: passes the guard

````text
Tax year: 2026
Filing status: Married filing jointly
Children counted for the child tax credit: 2

Steps:
- Total income is $145,915: wages from W-2 forms of $140,403 plus taxable interest of $2,996 plus ordinary dividends of $2,516.
- Of the ordinary dividends, $2,497 are qualified dividends.
- Adjusted gross income is $145,915, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $113,715: adjusted gross income minus total deductions.
- Tax on taxable income is $14,267, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $9,867: tax on taxable income of $14,267 minus the child tax credit and credit for other dependents of $4,400.
- Total payments are $28,080, which is federal income tax withheld.
- The refund is $18,213: total payments minus total tax.
````

Model text: The person's total income for 2026 was $145,915, which included wages from their job and some interest and dividends. They claimed a child tax credit for two children, which reduced their taxable income. Their adjusted gross income was the same as their total income, and they had $32,200 in total deductions, which is the standard deduction. After subtracting the tax on their income and the child tax credit, they owed $14,267 in taxes. They paid $28,080 in federal income tax, and received a refund of $18,213.

### e14: passes the guard

````text
Tax year: 2026
Filing status: Married filing jointly

Steps:
- Total income is $159,096: wages from W-2 forms of $158,002 plus taxable interest of $1,094.
- Adjusted gross income is $159,096, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $126,896: adjusted gross income minus total deductions.
- Tax on taxable income is $17,341, worked out from taxable income by the 2026 tax rules.
- Total tax is $17,341, the same as tax on taxable income.
- Total payments are $3,160, which is federal income tax withheld.
- The amount owed is $14,181: total tax minus total payments.
````

Model text: Your total income for 2026 is $159,096, which includes wages from your job and some taxable interest. After subtracting your standard deduction of $32,200, your taxable income is $126,896. The tax on this amount is $17,341, calculated using the 2026 tax rules. You paid $3,160 in federal income tax, and the amount you owe is $14,181, which is the difference between what you paid and what you were taxed on.

### e15: passes the guard

````text
Tax year: 2026
Filing status: Married filing jointly

Steps:
- Total income is $153,410, which is wages from W-2 forms.
- Adjusted gross income is $153,410, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $121,210: adjusted gross income minus total deductions.
- Tax on taxable income is $16,090, worked out from taxable income by the 2026 tax rules.
- Total tax is $16,090, the same as tax on taxable income.
- Total payments are $30,682, which is federal income tax withheld.
- The refund is $14,592: total payments minus total tax.
````

Model text: For the 2026 tax year, a married couple with $153,410 in wages paid on their taxes had $32,200 in standard deductions, leaving $121,210 of taxable income. The tax on this income was $16,090, and the total tax paid was also $16,090. The couple received a refund of $14,592, which was the difference between what they paid in taxes and what they received back.

### e16: passes the guard

````text
Tax year: 2026
Filing status: Married filing jointly
Children counted for the child tax credit: 3

Steps:
- Total income is $128,580: wages from W-2 forms of $123,122 plus ordinary dividends of $5,458.
- Of the ordinary dividends, $1,411 are qualified dividends.
- Adjusted gross income is $128,580, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $96,380: adjusted gross income minus total deductions.
- Tax on taxable income is $10,901, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $4,301: tax on taxable income of $10,901 minus the child tax credit and credit for other dependents of $6,600.
- Total payments are $2,461, which is federal income tax withheld.
- The amount owed is $1,840: total tax minus total payments.
````

Model text: In 2026, the person filed as married filing jointly with $128,580 in income, including $123,122 in wages and $5,458 in ordinary dividends. They claimed $1,411 in qualified dividends, bringing their adjusted gross income to $128,580. After subtracting $32,200 in total deductions, their taxable income was $96,380. The tax on this income, calculated using the 2026 rules, was $10,901. After applying a $6,600 child tax credit, the total tax came to $4,301. The person paid $2,461 in federal income tax, leaving them with an owed amount of $1,840.

### e17: passes the guard

````text
Tax year: 2026
Filing status: Married filing jointly
Children counted for the child tax credit: 2

Steps:
- Total income is $116,706, which is wages from W-2 forms.
- Adjusted gross income is $116,706, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $84,506: adjusted gross income minus total deductions.
- Tax on taxable income is $9,647, worked out from taxable income by the 2026 tax rules.
- Total tax is $5,247: tax on taxable income of $9,647 minus the child tax credit and credit for other dependents of $4,400.
- Total payments are $23,341, which is federal income tax withheld.
- The refund is $18,094: total payments minus total tax.
````

Model text: For the 2026 tax year, a married couple with two children filed their taxes and received a refund of $18,094. Their total income was $116,706, which came from their wages. They had a standard deduction of $32,200, so their taxable income was $84,506. They paid $9,647 in taxes, which was based on their taxable income. They also received a child tax credit of $4,400, which reduced their tax bill. After paying $9,647 in taxes and receiving a $4,400 credit, they were refunded $18,094.

### e18: passes the guard

````text
Tax year: 2026
Filing status: Married filing jointly
Children counted for the child tax credit: 3

Steps:
- Total income is $127,107: wages from W-2 forms of $125,059 plus taxable interest of $2,048.
- Adjusted gross income is $127,107, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $94,907: adjusted gross income minus total deductions.
- Tax on taxable income is $10,895, worked out from taxable income by the 2026 tax rules.
- Total tax is $4,295: tax on taxable income of $10,895 minus the child tax credit and credit for other dependents of $6,600.
- Total payments are $2,501, which is federal income tax withheld.
- The amount owed is $1,794: total tax minus total payments.
````

Model text: In 2026, the person filed as married filing jointly with a total income of $127,107, which included wages from W-2 forms of $125,059 and taxable interest of $2,048. The adjusted gross income was the same as the total income, $127,107. Total deductions were $32,200, which was the standard deduction. Taxable income was $94,907, calculated by subtracting the deductions from the adjusted gross income. The tax on taxable income was $10,895, determined by subtracting the tax credit and credit for other dependents from the taxable income. The total tax was $4,295, calculated by subtracting the tax credit and credit for other dependents from the tax on taxable income. The amount owed was $1,794, calculated by subtracting the total tax from the total payments.

### e19: passes the guard

````text
Tax year: 2026
Filing status: Married filing jointly

Steps:
- Total income is $29,708: wages from W-2 forms of $26,840 plus taxable interest of $2,718 plus ordinary dividends of $150.
- Of the ordinary dividends, $119 are qualified dividends.
- Adjusted gross income is $29,708, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $0, because total deductions are larger than adjusted gross income.
- Tax on taxable income is $0, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $0, the same as tax on taxable income.
- Total payments are $5,368, which is federal income tax withheld.
- The refund is $5,368: total payments minus total tax.
````

Model text: In 2026, your total income was $29,708, which came from your wages and some taxable interest and dividends. You paid $32,200 in total deductions, which is the standard deduction, so your taxable income was $0. Since the tax on taxable income is $0, you did not owe any taxes. You received a refund of $5,368, which is the same as the total payments you made.

### e20: passes the guard

````text
Tax year: 2026
Filing status: Married filing jointly
Children counted for the child tax credit: 1

Steps:
- Total income is $114,286, which is wages from W-2 forms.
- Adjusted gross income is $114,286, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $82,086: adjusted gross income minus total deductions.
- Tax on taxable income is $9,353, worked out from taxable income by the 2026 tax rules.
- Total tax is $7,153: tax on taxable income of $9,353 minus the child tax credit and credit for other dependents of $2,200.
- Total payments are $2,285, which is federal income tax withheld.
- The amount owed is $4,868: total tax minus total payments.
````

Model text: For the 2026 tax year, a married couple with one child filed their taxes and received a child tax credit worth $2,200. Their total income was $114,286, and they paid $9,353 in taxes, resulting in a total payment of $2,285. The amount owed was $4,868.

### e21: passes the guard

````text
Tax year: 2026
Filing status: Head of household
Children counted for the child tax credit: 2

Steps:
- Total income is $78,841, which is wages from W-2 forms.
- Adjusted gross income is $78,841, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $54,691: adjusted gross income minus total deductions.
- Tax on taxable income is $6,207, worked out from taxable income by the 2026 tax rules.
- Total tax is $1,807: tax on taxable income of $6,207 minus the child tax credit and credit for other dependents of $4,400.
- Total payments are $15,768, which is federal income tax withheld.
- The refund is $13,961: total payments minus total tax.
````

Model text: For the 2026 tax year, the person filed as head of household with two children counted for the child tax credit. Their total income was $78,841, the same as their wages from W-2 forms. They had a standard deduction of $24,150, so their taxable income was $54,691. The tax on their income was $6,207, calculated from their taxable income. They received a child tax credit of $4,400 and a credit for other dependents of $4,400, so the total tax was $1,807. They paid $15,768 in federal income tax withholding. They received a refund of $13,961, which is the difference between what they paid in taxes and what they were owed.

### e22: rejected: TOO_LONG

````text
Tax year: 2026
Filing status: Head of household
Children counted for the child tax credit: 1

Steps:
- Total income is $152,145: wages from W-2 forms of $150,913 plus ordinary dividends of $1,232.
- Of the ordinary dividends, $118 are qualified dividends.
- Adjusted gross income is $152,145, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $127,995: adjusted gross income minus total deductions.
- Tax on taxable income is $21,495, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $19,295: tax on taxable income of $21,495 minus the child tax credit and credit for other dependents of $2,200.
- Total payments are $3,018, which is federal income tax withheld.
- The amount owed is $16,277: total tax minus total payments.
````

Model text: The tax year is 2026. The person filing is the head of the household. They have one child, and they counted one child for the child tax credit. Their total income is $152,145, which includes wages from W-2 forms of $150,913 and ordinary dividends of $1,232. Out of the ordinary dividends, $118 are qualified dividends. The adjusted gross income is the same as the total income, $152,145. The total deductions are $24,150, which is the standard deduction. The taxable income is $127,995, which is the adjusted gross income minus the total deductions. The tax on taxable income is $21,495, calculated from the taxable income and qualified dividends according to the 2026 tax rules. The total tax is $19,295, which is the tax on taxable income of $21,495 minus the child tax credit and credit for other dependents of $2,200. The total payments are $3,018, which is federal income tax withheld. The amount owed is $16,277, which is the total tax minus the total payments.

### e23: passes the guard

````text
Tax year: 2026
Filing status: Head of household
Children counted for the child tax credit: 1

Steps:
- Total income is $172,871: wages from W-2 forms of $171,618 plus taxable interest of $1,253.
- Adjusted gross income is $172,871, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $148,721: adjusted gross income minus total deductions.
- Tax on taxable income is $26,480, worked out from taxable income by the 2026 tax rules.
- Total tax is $24,280: tax on taxable income of $26,480 minus the child tax credit and credit for other dependents of $2,200.
- Total payments are $34,323, which is federal income tax withheld.
- The refund is $10,043: total payments minus total tax.
````

Model text: For the 2026 tax year, the person filed as head of household with one child counted for the child tax credit. Their total income was $172,871, which included wages from W-2 forms of $171,618 and taxable interest of $1,253. The adjusted gross income was the same as the total income, $172,871. Total deductions were $24,150, which was the standard deduction. Taxable income was $148,721, calculated by subtracting the deductions from the adjusted gross income. The tax on taxable income was $26,480, determined by subtracting the child tax credit and credit for other dependents of $2,200 from the taxable income. The total tax paid was $24,280, calculated by subtracting the tax from the total payments. The refund received was $10,043, calculated by subtracting the total tax from the total payments.

### e24: passes the guard

````text
Tax year: 2026
Filing status: Head of household
Children counted for the child tax credit: 2

Steps:
- Total income is $59,486: wages from W-2 forms of $57,735 plus taxable interest of $1,751.
- Adjusted gross income is $59,486, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $35,336: adjusted gross income minus total deductions.
- Tax on taxable income is $3,885, worked out from taxable income by the 2026 tax rules.
- Total tax is $0: tax on taxable income of $3,885 minus the child tax credit and credit for other dependents of $3,885.
- Total payments are $1,669: federal income tax withheld of $1,154 plus the refundable child tax credit of $515.
- The refund is $1,669: total payments minus total tax.
````

Model text: For the 2026 tax year, the person filed as head of household with two children counted for the child tax credit. Their total income was $59,486, which included wages from W-2 forms of $57,735 and taxable interest of $1,751. The adjusted gross income was the same as the total income, $59,486. Total deductions were $24,150, which was the standard deduction. Taxable income was $35,336, calculated by subtracting the deductions from the adjusted gross income. The tax on taxable income was $3,885, determined by subtracting the tax credit and credit for other dependents from the taxable income. The total tax was $0, calculated by subtracting the tax from the tax on taxable income. The person paid $1,669 in federal income tax, which included $1,154 in withheld taxes and a refund of $515 from the refundable child tax credit.

### e25: rejected: TOO_LONG

````text
Tax year: 2026
Filing status: Head of household
Children counted for the child tax credit: 2

Steps:
- Total income is $104,419: wages from W-2 forms of $99,499 plus ordinary dividends of $4,920.
- Of the ordinary dividends, $1,949 are qualified dividends.
- Adjusted gross income is $104,419, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $80,269: adjusted gross income minus total deductions.
- Tax on taxable income is $10,425, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $6,025: tax on taxable income of $10,425 minus the child tax credit and credit for other dependents of $4,400.
- Total payments are $19,899, which is federal income tax withheld.
- The refund is $13,874: total payments minus total tax.
````

Model text: The tax year is 2026. The person filing is the head of the household. Two children are counted for the child tax credit. The total income is $104,419, which includes wages from W-2 forms of $99,499 and ordinary dividends of $4,920. Of the ordinary dividends, $1,949 are qualified dividends. The adjusted gross income is $104,419, the same as the total income. The total deductions are $24,150, which is the standard deduction. The taxable income is $80,269, which is the adjusted gross income minus the total deductions. The tax on taxable income is $10,425, calculated from the taxable income and qualified dividends according to the 2026 tax rules. The total tax is $6,025, which is the tax on taxable income of $10,425 minus the child tax credit and credit for other dependents of $4,400. The total payments are $19,899, which is federal income tax withheld. The refund is $13,874, calculated by subtracting the total tax from the total payments.

### e26: passes the guard

````text
Tax year: 2026
Filing status: Head of household
Children counted for the child tax credit: 1

Steps:
- Total income is $124,770, which is wages from W-2 forms.
- Adjusted gross income is $124,770, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $100,620: adjusted gross income minus total deductions.
- Tax on taxable income is $15,037, worked out from taxable income by the 2026 tax rules.
- Total tax is $12,837: tax on taxable income of $15,037 minus the child tax credit and credit for other dependents of $2,200.
- Total payments are $2,495, which is federal income tax withheld.
- The amount owed is $10,342: total tax minus total payments.
````

Model text: For the 2026 tax year, the person filed as head of household with one child counted for the child tax credit. Their total income was $124,770 from W-2 forms. They had $24,150 in total deductions, which was the standard deduction. Their taxable income was $100,620, calculated by subtracting deductions from income. The tax on this income was $15,037, determined by the tax rules for 2026. After applying the child tax credit and credit for other dependents of $2,200, the total tax came to $12,837. They paid $2,495 in federal income tax withholding. The amount they owe is $10,342, which is the total tax paid minus the amount withheld.

### e27: passes the guard

````text
Tax year: 2026
Filing status: Head of household
Children counted for the child tax credit: 3

Steps:
- Total income is $105,770, which is wages from W-2 forms.
- Adjusted gross income is $105,770, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $81,620: adjusted gross income minus total deductions.
- Tax on taxable income is $10,859, worked out from taxable income by the 2026 tax rules.
- Total tax is $4,259: tax on taxable income of $10,859 minus the child tax credit and credit for other dependents of $6,600.
- Total payments are $21,154, which is federal income tax withheld.
- The refund is $16,895: total payments minus total tax.
````

Model text: For the 2026 tax year, the person filed as head of household with 3 children counted for the child tax credit. Their total income was $105,770 from W-2 forms. They had $24,150 in total deductions, which was the standard deduction. Their taxable income was $81,620, calculated by subtracting deductions from income. The tax on this income was $10,859, determined by the 2026 tax rules. The total tax paid was $4,259, calculated by subtracting the child tax credit and credit for other dependents from the tax on income. The person paid $21,154 in federal income tax withholding. They received a refund of $16,895, calculated by subtracting the total tax from the total payments.

### e28: rejected: TOO_LONG

````text
Tax year: 2026
Filing status: Head of household
Children counted for the child tax credit: 1

Steps:
- Total income is $120,550: wages from W-2 forms of $115,299 plus taxable interest of $892 plus ordinary dividends of $4,359.
- Of the ordinary dividends, $1,742 are qualified dividends.
- Adjusted gross income is $120,550, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $96,400: adjusted gross income minus total deductions.
- Tax on taxable income is $13,991, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $11,791: tax on taxable income of $13,991 minus the child tax credit and credit for other dependents of $2,200.
- Total payments are $2,305, which is federal income tax withheld.
- The amount owed is $9,486: total tax minus total payments.
````

Model text: The tax year is 2026. The person filing is the head of the household. They have one child, and they counted one child for the child tax credit. Their total income is $120,550, which includes wages from W-2 forms of $115,299, taxable interest of $892, and ordinary dividends of $4,359. Out of the ordinary dividends, $1,742 are qualified dividends. The adjusted gross income is $120,550, the same as the total income. The total deductions are $24,150, which is the standard deduction. The taxable income is $96,400: adjusted gross income minus total deductions. The tax on taxable income is $13,991, worked out from taxable income and qualified dividends by the 2026 tax rules. The total tax is $11,791: tax on taxable income of $13,991 minus the child tax credit and credit for other dependents of $2,200. The total payments are $2,305, which is federal income tax withheld. The amount owed is $9,486: total tax minus total payments.

### e29: passes the guard

````text
Tax year: 2026
Filing status: Head of household
Children counted for the child tax credit: 2

Steps:
- Total income is $41,672: wages from W-2 forms of $39,834 plus taxable interest of $1,838.
- Adjusted gross income is $41,672, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $17,522: adjusted gross income minus total deductions.
- Tax on taxable income is $1,753, worked out from taxable income by the 2026 tax rules.
- Total tax is $0: tax on taxable income of $1,753 minus the child tax credit and credit for other dependents of $1,753.
- Total payments are $10,613: federal income tax withheld of $7,966 plus the refundable child tax credit of $2,647.
- The refund is $10,613: total payments minus total tax.
````

Model text: For the 2026 tax year, the person filed as head of household with two children counted for the child tax credit. Their total income was $41,672, which included wages from W-2 forms of $39,834 and taxable interest of $1,838. The adjusted gross income was the same as the total income, $41,672. Total deductions were $24,150, which was the standard deduction. Taxable income was $17,522, calculated by subtracting the deductions from the adjusted gross income. The tax on taxable income was $1,753, determined by subtracting the tax on the taxable income from the 2026 tax rules. The total tax paid was $0, calculated by subtracting the refundable child tax credit of $2,647 from the total payments of $10,613. The refund was $10,613, calculated by subtracting the total tax from the total payments.

### e30: passes the guard

````text
Tax year: 2026
Filing status: Head of household
Children counted for the child tax credit: 3

Steps:
- Total income is $75,823, which is wages from W-2 forms.
- Adjusted gross income is $75,823, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $51,673: adjusted gross income minus total deductions.
- Tax on taxable income is $5,847, worked out from taxable income by the 2026 tax rules.
- Total tax is $0: tax on taxable income of $5,847 minus the child tax credit and credit for other dependents of $5,847.
- Total payments are $2,269: federal income tax withheld of $1,516 plus the refundable child tax credit of $753.
- The refund is $2,269: total payments minus total tax.
````

Model text: For the 2026 tax year, the person filed as head of household with 3 children counted for the child tax credit. Their total income was $75,823 from W-2 forms. They had $24,150 in total deductions, which was the standard deduction. Their taxable income was $51,673, calculated by subtracting deductions from income. The tax on this income was $5,847, determined by the 2026 tax rules. The total tax paid was $0, calculated by subtracting the child tax credit and credit for other dependents from the tax on taxable income. The person received a refund of $2,269, which was the difference between the total payments (federal income tax withheld of $1,516 plus the refundable child tax credit of $753) and the total tax.

## Boxes not correct after the guard, option A

| document | page | form | box | truth | proposed | kept | reason | outcome |
|---|---|---|---|---|---|---|---|---|
| w2-grid-01 | 1 | W-2 | box1 | 82965.02 | 8265.02 |  | NOT_IN_TEXT | empty |
| w2-grid-01 | 1 | W-2 | box2 | 9126.15 | 9216.15 |  | NOT_IN_TEXT | empty |
| w2-grid-01 | 1 | W-2 | box3 | 82965.02 | 5143.83 | 5143.83 |  | wrong |
| w2-grid-01 | 1 | W-2 | box5 | 82965.02 | 1202.99 | 1202.99 |  | wrong |
| w2-grid-01 | 1 | W-2 | box10 |  | 829.65 | 829.65 |  | extra |
| w2-grid-02 | 1 | W-2 | box5 | 92996.59 | 1348.45 | 1348.45 |  | wrong |
| w2-grid-02 | 1 | W-2 | box6 | 1348.45 | 1460.46 | 1460.46 |  | wrong |
| w2-grid-02 | 1 | W-2 | box11 |  | 7995.95 | 7995.95 |  | extra |
| w2-grid-02 | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02 | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03 | 1 | W-2 | box2 | 8518.81 | 5181.81 |  | NOT_IN_TEXT | empty |
| w2-grid-03 | 1 | W-2 | box3 | 47326.71 | 2934.26 | 2934.26 |  | wrong |
| w2-grid-03 | 1 | W-2 | box4 | 2934.26 | 686.24 | 686.24 |  | wrong |
| w2-grid-03 | 1 | W-2 | box5 | 47326.71 | 686.24 | 686.24 |  | wrong |
| w2-grid-03 | 1 | W-2 | box11 | 3911.54 | 3915.54 |  | NOT_IN_TEXT | empty |
| w2-grid-04 | 1 | W-2 | box3 | 107780.17 | 6823.37 |  | NOT_IN_TEXT | empty |
| w2-grid-04 | 1 | W-2 | box4 | 6682.37 | 1682.37 |  | NOT_IN_TEXT | empty |
| w2-grid-04 | 1 | W-2 | box5 | 107780.17 | 1562.81 | 1562.81 |  | wrong |
| w2-grid-04 | 1 | W-2 | box6 | 1562.81 | 1682.37 |  | NOT_IN_TEXT | empty |
| w2-grid-04 | 1 | W-2 | box10 |  | 107780.17 | 107780.17 |  | extra |
| w2-grid-04 | 1 | W-2 | box11 |  | 1562.81 | 1562.81 |  | extra |
| w2-grid-04 | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01 | 1 | W-2 | box3 | 111498.30 | 109646.92 | 109646.92 |  | wrong |
| w2-four-up-01 | 1 | W-2 | box4 | 6912.89 | 12061.16 | 12061.16 |  | wrong |
| w2-four-up-01 | 1 | W-2 | box5 | 111498.30 | 109646.92 | 109646.92 |  | wrong |
| w2-four-up-01 | 1 | W-2 | box6 | 1616.73 | 12061.16 | 12061.16 |  | wrong |
| w2-four-up-01 | 1 | W-2 | box10 |  | 109646.92 | 109646.92 |  | extra |
| w2-four-up-01 | 1 | W-2 | box11 |  | 109646.92 | 109646.92 |  | extra |
| w2-four-up-01 | 1 | W-2 | box12 D | 1851.38 |  |  |  | empty |
| w2-four-up-01 | 1 | W-2 | box12 AA | 4056.92 |  |  |  | empty |
| w2-four-up-02 | 1 | W-2 | box1 | 36444.84 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box2 | 6924.52 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box3 | 41723.31 | 3 Social security wages |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box4 | 2586.85 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box5 | 41723.31 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box6 | 604.99 | 6 Medicare tax withheld |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box10 | 782.40 | 10 Dependent care benefits |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box12 E | 5278.47 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box1 | 23718.45 | 1 | 1 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box2 | 4506.51 | 2 | 2 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box3 | 31771.30 | 3 | 3 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box4 | 1969.82 | 4 | 4 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box5 | 31771.30 | 5 | 5 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box6 | 460.68 | 6 | 6 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-four-up-03 | 1 | W-2 | box11 | 1989.01 | 11 | 11 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box12 E | 8052.85 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box12 DD | 3801.11 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box12 C | 2870.58 |  |  |  | empty |
| w2-four-up-04 | 1 | W-2 | box1 | 49820.52 | 1 | 1 |  | wrong |
| w2-four-up-04 | 1 | W-2 | box2 | 6476.67 | 2 | 2 |  | wrong |
| w2-four-up-04 | 1 | W-2 | box3 | 49820.52 | 3 | 3 |  | wrong |
| w2-four-up-04 | 1 | W-2 | box4 | 3088.87 | 4 | 4 |  | wrong |
| w2-four-up-04 | 1 | W-2 | box5 | 49820.52 | 5 | 5 |  | wrong |
| w2-four-up-04 | 1 | W-2 | box6 | 722.40 | 6 | 6 |  | wrong |
| w2-four-up-04 | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-four-up-04 | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
| w2-four-up-04 | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-01 | 1 | W-2 | box10 |  | 110536.77 | 110536.77 |  | extra |
| w2-list-02 | 1 | W-2 | box1 | 76369.92 | 76370.92 |  | NOT_IN_TEXT | empty |
| w2-list-02 | 1 | W-2 | box3 | 76369.92 | 76370.92 |  | NOT_IN_TEXT | empty |
| w2-list-02 | 1 | W-2 | box5 | 76369.92 | 76370.92 |  | NOT_IN_TEXT | empty |
| w2-list-03 | 1 | W-2 | box10 |  | 55974.49 | 55974.49 |  | extra |
| w2-list-04 | 1 | W-2 | box10 |  | 52324.36 | 52324.36 |  | extra |
| w2-list-04 | 1 | W-2 | box11 |  | 0 | 0 |  | extra |
| w2-list-04 | 1 | W-2 | box12 DD | 9539.84 |  |  |  | empty |
| int-grid-01 | 1 | 1099-INT | box1 | 3048.83 | 1 | 1 |  | wrong |
| int-grid-01 | 1 | 1099-INT | box3 | 1068.38 | 3 | 3 |  | wrong |
| int-grid-01 | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-grid-01 | 1 | 1099-INT | box8 | 1541.28 | 8 | 8 |  | wrong |
| int-grid-02 | 1 | 1099-INT | box1 | 38.86 | 1 | 1 |  | wrong |
| int-grid-02 | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-grid-02 | 1 | 1099-INT | box4 | 13.10 | 4 | 4 |  | wrong |
| int-grid-02 | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-01 | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-01 | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-statement-01 | 1 | 1099-INT | box8 | 512.68 | 8 | 8 |  | wrong |
| int-statement-02 | 1 | 1099-INT | box1 | 3353.78 | 3533.78 |  | NOT_IN_TEXT | empty |
| int-statement-02 | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-statement-02 | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-03 | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-03 | 1 | 1099-INT | box8 |  | 87.62 | 87.62 |  | extra |
| div-grid-01 | 1 | 1099-DIV | box2a | 803.55 | 2 |  | NOT_IN_TEXT | empty |
| div-grid-01 | 1 | 1099-DIV | box4 |  | 4 | 4 |  | extra |
| div-grid-01 | 1 | 1099-DIV | box5 | 1077.50 | 5 | 5 |  | wrong |
| div-grid-01 | 1 | 1099-DIV | box7 |  | 7 | 7 |  | extra |
| div-grid-01 | 1 | 1099-DIV | box12 |  | 12 | 12 |  | extra |
| div-grid-02 | 1 | 1099-DIV | box1a | 4631.01 | 1 |  | NOT_IN_TEXT | empty |
| div-grid-02 | 1 | 1099-DIV | box4 | 113.87 | 4 | 4 |  | wrong |
| div-grid-02 | 1 | 1099-DIV | box5 |  | 5 | 5 |  | extra |
| div-grid-02 | 1 | 1099-DIV | box7 | 285.30 | 7 | 7 |  | wrong |
| div-grid-02 | 1 | 1099-DIV | box12 |  | 12 | 12 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box4 |  | 377.03 | 377.03 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box12 | 377.03 |  |  |  | empty |
| div-statement-02 | 1 | 1099-DIV | box4 |  | 4 | 4 |  | extra |
| div-statement-02 | 1 | 1099-DIV | box5 |  | 5 | 5 |  | extra |
| div-statement-02 | 1 | 1099-DIV | box12 |  | 12 | 12 |  | extra |
| consolidated-01 | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| consolidated-01 | 1 | 1099-INT | box4 | 13.18 | 4 | 4 |  | wrong |
| consolidated-01 | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box4 |  | 4 | 4 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box12 |  | 98.45 | 98.45 |  | extra |
| consolidated-02 | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| consolidated-02 | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| consolidated-02 | 1 | 1099-INT | box8 | 1521.94 | 8 | 8 |  | wrong |
| consolidated-02 | 2 | 1099-DIV | box12 |  | 36.62 | 36.62 |  | extra |
| w2-grid-01-folded-photo | 1 | W-2 | box1 | 82965.02 | 198 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box2 | 9126.15 | 198 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box3 | 82965.02 | 198 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box4 | 5143.83 | 198 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box5 | 82965.02 | 198 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box6 | 1202.99 | 198 |  | NOT_IN_TEXT | empty |
| w2-grid-02-photo | 1 | W-2 | box5 | 92996.59 | 1348.45 | 1348.45 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box6 | 1348.45 | 1460.46 | 1460.46 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box11 |  | 7995.95 | 7995.95 |  | extra |
| w2-grid-02-photo | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03-photo | 1 | W-2 | box3 | 47326.71 | 2934.26 | 2934.26 |  | wrong |
| w2-grid-03-photo | 1 | W-2 | box4 | 2934.26 | 686.24 | 686.24 |  | wrong |
| w2-grid-03-photo | 1 | W-2 | box5 | 47326.71 | 686.24 | 686.24 |  | wrong |
| w2-grid-03-photo | 1 | W-2 | box6 | 686.24 | 473.27 | 473.27 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box3 | 107780.17 | 6823.37 |  | NOT_IN_TEXT | empty |
| w2-grid-04-scan | 1 | W-2 | box4 | 6682.37 | 6823.37 |  | NOT_IN_TEXT | empty |
| w2-grid-04-scan | 1 | W-2 | box5 | 107780.17 | 1562.81 | 1562.81 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box10 |  | 107780.17 | 107780.17 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box11 |  | 1562.81 | 1562.81 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01-scan | 1 | W-2 | box1 | 109646.92 | 1 | 1 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box2 | 12061.16 | 2 | 2 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box3 | 111498.30 | 3 | 3 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box4 | 6912.89 | 4 | 4 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box5 | 111498.30 | 5 | 5 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box6 | 1616.73 | 6 | 6 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-four-up-01-scan | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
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
| w2-four-up-03-photo | 1 | W-2 | box1 | 23718.45 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-four-up-03-photo | 1 | W-2 | box2 | 4506.51 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-four-up-03-photo | 1 | W-2 | box3 | 31771.30 | 3 Social security wages |  | FORMAT | empty |
| w2-four-up-03-photo | 1 | W-2 | box4 | 1969.82 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-four-up-03-photo | 1 | W-2 | box5 | 31771.30 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-four-up-03-photo | 1 | W-2 | box6 | 460.68 | 6 Medicare tax withheld |  | FORMAT | empty |
| w2-four-up-03-photo | 1 | W-2 | box11 | 1989.01 | 11 Nonqualified plans |  | FORMAT | empty |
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
| w2-list-01-scan | 1 | W-2 | box2 | 17685.88 | 17685.8 |  | NOT_IN_TEXT | empty |
| w2-list-01-scan | 1 | W-2 | box10 |  | 110536.77 | 110536.77 |  | extra |
| w2-list-02-photo | 1 | W-2 | box1 | 76369.92 | 763.70 | 763.70 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box2 | 8400.69 | 4 | 4 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box3 | 76369.92 | 76 |  | NOT_IN_TEXT | empty |
| w2-list-02-photo | 1 | W-2 | box4 | 4734.94 | 76 |  | NOT_IN_TEXT | empty |
| w2-list-02-photo | 1 | W-2 | box5 | 76369.92 | 76 |  | NOT_IN_TEXT | empty |
| w2-list-02-photo | 1 | W-2 | box6 | 1107.36 | 76 |  | NOT_IN_TEXT | empty |
| w2-list-02-photo | 1 | W-2 | box10 | 3038.81 | 76 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box1 | 55974.49 |  |  | NOT_JSON | empty |
| w2-list-03-scan | 1 | W-2 | box2 | 3918.21 |  |  | NOT_JSON | empty |
| w2-list-03-scan | 1 | W-2 | box3 | 55974.49 |  |  | NOT_JSON | empty |
| w2-list-03-scan | 1 | W-2 | box4 | 3470.42 |  |  | NOT_JSON | empty |
| w2-list-03-scan | 1 | W-2 | box5 | 55974.49 |  |  | NOT_JSON | empty |
| w2-list-03-scan | 1 | W-2 | box6 | 811.63 |  |  | NOT_JSON | empty |
| w2-list-03-scan | 1 | W-2 | box11 | 2383.27 |  |  | NOT_JSON | empty |
| w2-list-04-folded-photo | 1 | W-2 | box3 | 52324.36 | 3244.11 | 3244.11 |  | wrong |
| w2-list-04-folded-photo | 1 | W-2 | box10 |  | 52324.36 | 52324.36 |  | extra |
| w2-list-04-folded-photo | 1 | W-2 | box11 |  | 0 | 0 |  | extra |
| w2-list-04-folded-photo | 1 | W-2 | box12 DD | 9539.84 |  |  |  | empty |
| int-grid-01-photo | 1 | 1099-INT | box1 | 3048.83 | 1 | 1 |  | wrong |
| int-grid-01-photo | 1 | 1099-INT | box3 | 1068.38 | 3 |  | NOT_IN_TEXT | empty |
| int-grid-01-photo | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-grid-01-photo | 1 | 1099-INT | box8 | 1541.28 | 8 | 8 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box1 | 38.86 | 1 | 1 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-grid-02-scan | 1 | 1099-INT | box4 | 13.10 | 4 | 4 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box8 | 512.68 | 8 | 8 |  | wrong |
| int-statement-02-scan | 1 | 1099-INT | box1 | 3353.78 | 3533.78 |  | NOT_IN_TEXT | empty |
| int-statement-02-scan | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-statement-02-scan | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box2a | 803.55 | 0 | 0 |  | wrong |
| div-grid-01-folded-photo | 1 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box5 | 1077.50 | 199.0 |  | NOT_IN_TEXT | empty |
| div-grid-01-folded-photo | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box1a | 4631.01 | 1 |  | NOT_IN_TEXT | empty |
| div-grid-02-photo | 1 | 1099-DIV | box4 | 113.87 | 4 | 4 |  | wrong |
| div-grid-02-photo | 1 | 1099-DIV | box5 |  | 5 | 5 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box7 | 285.30 | 7 | 7 |  | wrong |
| div-grid-02-photo | 1 | 1099-DIV | box12 |  | 12 | 12 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box2a |  | 5337.33 | 5337.33 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box4 |  | 4 | 4 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box5 |  | 5 | 5 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box7 |  | 7 | 7 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box12 | 377.03 | 12 | 12 |  | wrong |
| div-statement-02-scan | 1 | 1099-DIV | box4 |  | 4 | 4 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box5 |  | 5 | 5 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box7 | 468.40 | 468.40 |  | NOT_IN_TEXT | empty |
| div-statement-02-scan | 1 | 1099-DIV | box12 |  | 4.38 | 4.38 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box1a | 776.24 | 776.2 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box4 | 209.68 |  |  |  | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box5 | 922.74 | 922.7 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box7 |  | 23.29 | 23.29 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box12 | 1863.46 | 12 | 12 |  | wrong |

## Boxes not correct after the guard, option B

| document | page | form | box | truth | proposed | kept | reason | outcome |
|---|---|---|---|---|---|---|---|---|
| w2-grid-01-folded-photo | 1 | W-2 | box3 | 82965.02 | 5143.83 | 5143.83 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box4 | 5143.83 | 1202.99 | 1202.99 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box5 | 82965.02 | 1202.99 | 1202.99 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box6 | 1202.99 | 3318.60 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box10 |  | 829.65 | 829.65 |  | extra |
| w2-grid-02-photo | 1 | W-2 | box1 | 87908.29 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box2 | 16702.58 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box3 | 92996.59 | 3 Social security wages |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box4 | 5765.79 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box5 | 92996.59 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box6 | 1348.45 | 6 Medicare tax withheld |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box10 | 1460.46 | 10 Dependent care benefits |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03-photo | 1 | W-2 | box5 | 47326.71 | 686.24 | 686.24 |  | wrong |
| w2-grid-03-photo | 1 | W-2 | box6 | 686.24 | 47326.71 | 47326.71 |  | wrong |
| w2-grid-03-photo | 1 | W-2 | box10 |  | 1893.07 | 1893.07 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box5 | 107780.17 | 1562.81 | 1562.81 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box10 |  | 107780.17 | 107780.17 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box11 |  | 3810.59 | 3810.59 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01-scan | 1 | W-2 | box3 | 111498.30 | 6912.89 | 6912.89 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box5 | 111498.30 | 1616.73 | 1616.73 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box10 |  | 1851.38 | 1851.38 |  | extra |
| w2-four-up-01-scan | 1 | W-2 | box11 |  | 4056.92 | 4056.92 |  | extra |
| w2-four-up-01-scan | 1 | W-2 | box12 D | 1851.38 |  |  |  | empty |
| w2-four-up-01-scan | 1 | W-2 | box12 AA | 4056.92 |  |  |  | empty |
| w2-four-up-02-scan | 1 | W-2 | box1 | 36444.84 |  |  | NOT_JSON | empty |
| w2-four-up-02-scan | 1 | W-2 | box2 | 6924.52 |  |  | NOT_JSON | empty |
| w2-four-up-02-scan | 1 | W-2 | box3 | 41723.31 |  |  | NOT_JSON | empty |
| w2-four-up-02-scan | 1 | W-2 | box4 | 2586.85 |  |  | NOT_JSON | empty |
| w2-four-up-02-scan | 1 | W-2 | box5 | 41723.31 |  |  | NOT_JSON | empty |
| w2-four-up-02-scan | 1 | W-2 | box6 | 604.99 |  |  | NOT_JSON | empty |
| w2-four-up-02-scan | 1 | W-2 | box10 | 782.40 |  |  | NOT_JSON | empty |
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
| w2-four-up-04-photo | 1 | W-2 | box1 | 49820.52 |  |  | NOT_JSON | empty |
| w2-four-up-04-photo | 1 | W-2 | box2 | 6476.67 |  |  | NOT_JSON | empty |
| w2-four-up-04-photo | 1 | W-2 | box3 | 49820.52 |  |  | NOT_JSON | empty |
| w2-four-up-04-photo | 1 | W-2 | box4 | 3088.87 |  |  | NOT_JSON | empty |
| w2-four-up-04-photo | 1 | W-2 | box5 | 49820.52 |  |  | NOT_JSON | empty |
| w2-four-up-04-photo | 1 | W-2 | box6 | 722.40 |  |  | NOT_JSON | empty |
| w2-four-up-04-photo | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-01-scan | 1 | W-2 | box2 | 17685.88 | 17685.8 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box1 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box3 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box5 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-04-folded-photo | 1 | W-2 | box3 | 52324.36 | 3244.11 | 3244.11 |  | wrong |
| w2-list-04-folded-photo | 1 | W-2 | box4 | 3244.11 | 52324.36 | 52324.36 |  | wrong |
| w2-list-04-folded-photo | 1 | W-2 | box10 |  | 52324.36 | 52324.36 |  | extra |
| w2-list-04-folded-photo | 1 | W-2 | box11 |  | 523.24 | 523.24 |  | extra |
| w2-list-04-folded-photo | 1 | W-2 | box12 DD | 9539.84 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 J | 5856.47 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 BB | 4703.07 |  |  |  | empty |
| int-grid-01-photo | 1 | 1099-INT | box4 |  | 5 | 5 |  | extra |
| int-grid-01-photo | 1 | 1099-INT | box8 | 1541.28 | 91.46 | 91.46 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box4 | 13.10 | 4 Federal income tax withheld |  | FORMAT | empty |
| int-statement-01-photo | 1 | 1099-INT | box1 | 1000.16 | Interest income |  | FORMAT | empty |
| int-statement-01-photo | 1 | 1099-INT | box8 | 512.68 | Tax-exempt interest |  | FORMAT | empty |
| int-statement-02-scan | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-statement-02-scan | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box3 |  | 148.15 | 148.15 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box8 |  | 148.15 | 148.15 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box5 | 1077.50 | 5 Section 199A dividends |  | FORMAT | empty |
| div-grid-02-photo | 1 | 1099-DIV | box1a | 4631.01 |  |  | NOT_JSON | empty |
| div-grid-02-photo | 1 | 1099-DIV | box1b | 168.84 |  |  | NOT_JSON | empty |
| div-grid-02-photo | 1 | 1099-DIV | box4 | 113.87 |  |  | NOT_JSON | empty |
| div-grid-02-photo | 1 | 1099-DIV | box7 | 285.30 |  |  | NOT_JSON | empty |
| div-statement-01-scan | 1 | 1099-DIV | box2a |  | 961.08 | 961.08 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box5 |  | 4.38 | 4.38 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box7 | 468.40 | 468.40 |  | NOT_IN_TEXT | empty |
| div-statement-02-scan | 1 | 1099-DIV | box12 |  | 4.38 | 4.38 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box1a | 776.24 | 776.24 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box4 | 209.68 | 209.68 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box5 | 922.74 | 922.74 |  | NOT_IN_TEXT | empty |

