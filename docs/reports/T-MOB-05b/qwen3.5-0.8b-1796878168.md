# T-MOB-05b: G-RT measurement, qwen3.5-0.8b

Device iPhone17,2, iOS 27.2.1. Prompt v3. Set SHA-256 `7e391403a524af03cc04cf564d5d881f0ddb9bb9efd19f11108062709ce37432`. Started 2026-12-10T04:49:28Z.

Finished: yes. Limit: none, every item. Error: none.

Load: qwen3.5-0.8b, GPU, 391.5 ms, 678,959,680 file bytes, memory available before 3,525,523,712 and after 3,153,999,264 bytes.

Thermal states seen: serious. Lowest memory available before a request: 3,151,819,760 bytes. Highest footprint peak: 405,851,176 bytes.

## Criteria: option A (text only)

| # | Criterion | Measured | Target | Status |
|---|---|---|---|---|
| 1 | Size | 563,036,064 bytes | at most 1,000,000,000 bytes | met |
| 2 | Survives | finished yes; 30 of 30 explanations; 48 of 48 pages | a full run: every explanation and every page answered, with the model loaded | met |
| 3 | Reads | correct 51.6% (132 of 256 printed boxes); wrong or extra 42.2% (39 wrong, 69 extra) | correct at least 95%; wrong or extra at most 1% | not met (before the reading guard's keep rule: correct 53.5%, wrong or extra 55.5%) |
| 4 | Speed | documents: 46, max 5.8 s (first 3.5 s, median 3.7 s, 95th 5.5 s); first word max 1.0 s; whole explanation max 6.1 s | a document at most 20 s; a first word at most 5 s; a whole explanation at most 15 s | met |
| 5 | Explains | 30 of 30 pass the guard | at least 27 pass, and no explanation misdescribes the calculation | met (the architect reads every explanation for misdescription; see the report) |

Reads, after the guard: printed 256, correct 132, wrong 39, empty 85, extra 69. Before the guard: correct 137, wrong 61, empty 58, extra 81.
Option A on the pages option B reads, after the guard: printed 122, correct 55, wrong 20, extra 30.
By kind pdf: printed 134, correct 77, wrong 19, empty 38, extra 39.
By kind folded-photo: printed 24, correct 2, wrong 4, empty 18, extra 3.
By kind photo: printed 51, correct 29, wrong 9, empty 13, extra 10.
By kind scan: printed 47, correct 24, wrong 7, empty 16, extra 17.
By form W-2: printed 182, correct 89, wrong 26, empty 67, extra 23.
By form 1099-INT: printed 26, correct 16, wrong 9, empty 1, extra 22.
By form 1099-DIV: printed 48, correct 27, wrong 4, empty 17, extra 24.

## Criteria: option B (text with the page picture)

| # | Criterion | Measured | Target | Status |
|---|---|---|---|---|
| 1 | Size | 678,959,680 bytes | at most 1,000,000,000 bytes | met |
| 2 | Survives | finished yes; 30 of 30 explanations; 22 of 22 pages | a full run: every explanation and every page answered, with the model loaded | met |
| 3 | Reads | correct 50.8% (62 of 122 printed boxes); wrong or extra 24.6% (6 wrong, 24 extra) | correct at least 95%; wrong or extra at most 1% | not met (before the reading guard's keep rule: correct 57.4%, wrong or extra 25.4%) |
| 4 | Speed | documents: 22, max 9.8 s (first 7.0 s, median 7.0 s, 95th 9.1 s); first word max 1.0 s; whole explanation max 6.1 s | a document at most 20 s; a first word at most 5 s; a whole explanation at most 15 s | met |
| 5 | Explains | 30 of 30 pass the guard | at least 27 pass, and no explanation misdescribes the calculation | met (the architect reads every explanation for misdescription; see the report) |

Reads, after the guard: printed 122, correct 62, wrong 6, empty 54, extra 24. Before the guard: correct 70, wrong 6, empty 46, extra 25.
By kind folded-photo: printed 24, correct 10, wrong 2, empty 12, extra 5.
By kind photo: printed 51, correct 27, wrong 4, empty 20, extra 9.
By kind scan: printed 47, correct 25, wrong 0, empty 22, extra 10.
By form W-2: printed 91, correct 38, wrong 3, empty 50, extra 1.
By form 1099-INT: printed 11, correct 8, wrong 3, empty 0, extra 9.
By form 1099-DIV: printed 20, correct 16, wrong 0, empty 4, extra 14.

## Explanations: 30 of 30 pass the guard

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

Model text: Total income is $75,220 consisting of wages from W-2 forms of $74,395 plus ordinary dividends of $825. Of the ordinary dividends, $633 are qualified dividends. Adjusted gross income is $75,220, the same as total income. Total deductions are $16,100, which is the standard deduction. Taxable income is $59,120: adjusted gross income minus total deductions. Tax on taxable income is $7,672, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $7,672, the same as tax on taxable income. Total payments are $14,879, which is federal income tax withheld. The refund is $7,207: total payments minus total tax.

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

Model text: Total income is $130,637, which is wages from W-2 forms. Adjusted gross income is $130,637, the same as total income. Total deductions are $16,100, which is the standard deduction. Taxable income is $114,537: adjusted gross income minus total deductions. Tax on taxable income is $20,087, worked out from taxable income by the 2026 tax rules. Total tax is $20,087, the same as tax on taxable income. Total payments are $2,612, which is federal income tax withheld. The amount owed is $17,475: total tax minus total payments.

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

Model text: Total income is $48,339 consisting of wages of $44,886 and interest of $3,453. Adjusted gross income is the same as total income. Total deductions are $24,150, which includes the standard deduction of $18,150 and the senior deduction of $6,000. Taxable income is $24,189, calculated by subtracting the total deductions from adjusted gross income. Tax on taxable income is $2,653, calculated by applying the 2026 tax rules to the taxable income. Total tax is $2,653, which is the same as the tax calculated on the taxable income. Total payments are $8,977, which is the federal income tax withheld. The refund is $6,324, which is the total payments minus the total tax.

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

Model text: Total income is $113,457 consisting of wages of $108,542, taxable interest of $3,632, and ordinary dividends of $1,283. Of the ordinary dividends, $1,136 are qualified dividends. Adjusted gross income is $113,457, the same as total income. Total deductions are $16,100, which is the standard deduction. Taxable income is $97,357: adjusted gross income minus total deductions. Tax on taxable income is $16,052, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $16,052, the same as tax on taxable income. Total payments are $2,170, which is federal income tax withheld. The amount owed is $13,882: total tax minus total payments.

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

Model text: Total income is $77,653, which is wages from W-2 forms. Adjusted gross income is $77,653, the same as total income. Total deductions are $16,100, which is the standard deduction. Taxable income is $61,553: adjusted gross income minus total deductions. Tax on taxable income is $8,259, worked out from taxable income by the 2026 tax rules. Total tax is $8,259, the same as tax on taxable income. Total payments are $15,530, which is federal income tax withheld. The refund is $7,271: total payments minus total tax.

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

Model text: Total income is $55,179, which is wages from W-2 forms. Adjusted gross income is $55,179, the same as total income. Total deductions are $24,150: the standard deduction of $18,150 plus the senior deduction of $6,000. Taxable income is $31,029: adjusted gross income minus total deductions. Tax on taxable income is $3,475, worked out from taxable income by the 2026 tax rules. Total tax is $3,475, the same as tax on taxable income. Total payments are $1,103, which is federal income tax withheld. The amount owed is $2,372: total tax minus total payments.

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

Model text: Total income is $67,795 consisting of wages from W-2 forms of $63,612 plus ordinary dividends of $4,183. Of the ordinary dividends, $385 are qualified dividends. Adjusted gross income is $67,795, the same as total income. Total deductions are $16,100, which is the standard deduction. Taxable income is $51,695: adjusted gross income minus total deductions. Tax on taxable income is $6,062, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $6,062, the same as tax on taxable income. Total payments are $12,722, which is federal income tax withheld. The refund is $6,660: total payments minus total tax.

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

Model text: Total income is $151,595, adjusted gross income is the same as total income, total deductions are $16,100 which is the standard deduction, taxable income is $135,495, the tax on taxable income is $25,117, total tax is $25,117, total payments are $2,993 which is federal income tax withheld, the amount owed is $22,124.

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

Model text: Total income is $28,553 consisting of wages from W-2 forms of $26,447 plus taxable interest of $2,106. Adjusted gross income is $28,553, the same as total income. Total deductions are $24,150, which includes the standard deduction of $18,150 plus the senior deduction of $6,000. Taxable income is $4,403, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $443, calculated by applying the 2026 tax rules to the taxable income. Total tax is $443, which is the same as tax on taxable income. Total payments are $5,289, which is the federal income tax withheld. The refund is $4,846, which is the total payments minus total tax.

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

Model text: Total income is $171,999 consisting of wages of $166,845 and ordinary dividends of $5,154. Of the dividends, $4,972 are qualified. Adjusted gross income is $171,999, the same as total income. Total deductions are $16,100, which is the standard deduction. Taxable income is $155,899: adjusted gross income minus total deductions. Tax on taxable income is $29,566, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $29,566, the same as tax on taxable income. Total payments are $3,336, which is federal income tax withheld. The amount owed is $26,230: total tax minus total payments.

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

Model text: Total income is $128,875, which is wages from W-2 forms. Adjusted gross income is $128,875, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $96,675: adjusted gross income minus total deductions. Tax on taxable income is $11,105, worked out from taxable income by the 2026 tax rules. Total tax is $4,505: tax on taxable income of $11,105 minus the child tax credit and credit for other dependents of $6,600. Total payments are $25,774, which is federal income tax withheld. The refund is $21,269: total payments minus total tax.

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

Model text: Total income is $33,851, which is wages from W-2 forms. Adjusted gross income is $33,851, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $1,651: adjusted gross income minus total deductions. Tax on taxable income is $166, worked out from taxable income by the 2026 tax rules. Total tax is $0: tax on taxable income of $166 minus the child tax credit and credit for other dependents of $166. Total payments are $4,077: federal income tax withheld of $677 plus the refundable child tax credit of $3,400. The refund is $4,077: total payments minus total tax.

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

Model text: Total income is $145,915 consisting of wages of $140,403, taxable interest of $2,996, and ordinary dividends of $2,516. Of the ordinary dividends, $2,497 are qualified dividends. Adjusted gross income is $145,915, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $113,715: adjusted gross income minus total deductions. Tax on taxable income is $14,267, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $9,867: tax on taxable income of $14,267 minus the child tax credit and credit for other dependents of $4,400. Total payments are $28,080, which is federal income tax withheld. The refund is $18,213: total payments minus total tax.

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

Model text: The total income is $159,096, which is the same as adjusted gross income. The total deductions are $32,200, which is the standard deduction. This results in a taxable income of $126,896. The tax on this taxable income is $17,341. The total tax is $17,341, which is the same as the tax on taxable income. The total payments are $3,160, which is the federal income tax withheld. The amount owed is $14,181, which is the total tax minus the total payments.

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

Model text: Total income is $153,410, which is wages from W-2 forms. Adjusted gross income is $153,410, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $121,210: adjusted gross income minus total deductions. Tax on taxable income is $16,090, worked out from taxable income by the 2026 tax rules. Total tax is $16,090, the same as tax on taxable income. Total payments are $30,682, which is federal income tax withheld. The refund is $14,592: total payments minus total tax.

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

Model text: The total income is $128,580, which is the same as the adjusted gross income. The total deductions are $32,200, which is the standard deduction. This results in a taxable income of $96,380. The tax on this taxable income is $10,901. The total tax is $4,301, which is the tax on taxable income of $10,901 minus the child tax credit and credit for other dependents of $6,600. The total payments are $2,461, which is the federal income tax withheld. The amount owed is $1,840.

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

Model text: Total income is $116,706, which is wages from W-2 forms. Adjusted gross income is $116,706, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $84,506: adjusted gross income minus total deductions. Tax on taxable income is $9,647, worked out from taxable income by the 2026 tax rules. Total tax is $5,247: tax on taxable income of $9,647 minus the child tax credit and credit for other dependents of $4,400. Total payments are $23,341, which is federal income tax withheld. The refund is $18,094: total payments minus total tax.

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

Model text: Total income is $127,107, adjusted gross income is the same as total income, total deductions are $32,200 which is the standard deduction, taxable income is $94,907, tax on taxable income is $10,895, total tax is $4,295, total payments are $2,501, the amount owed is $1,794.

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

Model text: Total income is $29,708, which is the same as adjusted gross income. Total deductions are $32,200, which is the standard deduction. Since total deductions are larger than adjusted gross income, taxable income is $0. Because taxable income is $0, the tax on taxable income is $0. Total tax is $0, which is the same as tax on taxable income. Total payments are $5,368, which is federal income tax withheld. The refund is $5,368: total payments minus total tax.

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

Model text: Total income is $114,286, which is wages from W-2 forms. Adjusted gross income is $114,286, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $82,086: adjusted gross income minus total deductions. Tax on taxable income is $9,353, worked out from taxable income by the 2026 tax rules. Total tax is $7,153: tax on taxable income of $9,353 minus the child tax credit and credit for other dependents of $2,200. Total payments are $2,285, which is federal income tax withheld. The amount owed is $4,868: total tax minus total payments.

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

Model text: Total income is $78,841, which is wages from W-2 forms. Adjusted gross income is $78,841, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $54,691: adjusted gross income minus total deductions. Tax on taxable income is $6,207, worked out from taxable income by the 2026 tax rules. Total tax is $1,807: tax on taxable income of $6,207 minus the child tax credit and credit for other dependents of $4,400. Total payments are $15,768, which is federal income tax withheld. The refund is $13,961: total payments minus total tax.

### e22: passes the guard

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

Model text: Total income is $152,145 consisting of wages from W-2 forms of $150,913 plus ordinary dividends of $1,232. Of the ordinary dividends, $118 are qualified dividends. Adjusted gross income is $152,145, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $127,995: adjusted gross income minus total deductions. Tax on taxable income is $21,495, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $19,295: tax on taxable income of $21,495 minus the child tax credit and credit for other dependents of $2,200. Total payments are $3,018, which is federal income tax withheld. The amount owed is $16,277: total tax minus total payments.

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

Model text: Total income is $172,871. Adjusted gross income is $172,871. Total deductions are $24,150. Taxable income is $148,721. Tax on taxable income is $26,480. Total tax is $24,280. Total payments are $34,323. The refund is $10,043.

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

Model text: Total income is $59,486, adjusted gross income is the same as total income, total deductions are $24,150 which is the standard deduction, taxable income is $35,336, tax on taxable income is $3,885, total tax is $0, total payments are $1,669, the refund is $1,669.

### e25: passes the guard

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

Model text: Total income is $104,419 consisting of wages from W-2 forms of $99,499 plus ordinary dividends of $4,920. Of the ordinary dividends, $1,949 are qualified dividends. Adjusted gross income is $104,419, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $80,269: adjusted gross income minus total deductions. Tax on taxable income is $10,425, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $6,025: tax on taxable income of $10,425 minus the child tax credit and credit for other dependents of $4,400. Total payments are $19,899, which is federal income tax withheld. The refund is $13,874: total payments minus total tax.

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

Model text: Total income is $124,770, which is wages from W-2 forms. Adjusted gross income is $124,770, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $100,620: adjusted gross income minus total deductions. Tax on taxable income is $15,037, worked out from taxable income by the 2026 tax rules. Total tax is $12,837: tax on taxable income of $15,037 minus the child tax credit and credit for other dependents of $2,200. Total payments are $2,495, which is federal income tax withheld. The amount owed is $10,342: total tax minus total payments.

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

Model text: Total income is $105,770, which is wages from W-2 forms. Adjusted gross income is $105,770, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $81,620: adjusted gross income minus total deductions. Tax on taxable income is $10,859, worked out from taxable income by the 2026 tax rules. Total tax is $4,259: tax on taxable income of $10,859 minus the child tax credit and credit for other dependents of $6,600. Total payments are $21,154, which is federal income tax withheld. The refund is $16,895: total payments minus total tax.

### e28: passes the guard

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

Model text: Total income is $120,550: wages from W-2 forms of $115,299 plus taxable interest of $892 plus ordinary dividends of $4,359. Of the ordinary dividends, $1,742 are qualified dividends. Adjusted gross income is $120,550, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $96,400: adjusted gross income minus total deductions. Tax on taxable income is $13,991, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $11,791: tax on taxable income of $13,991 minus the child tax credit and credit for other dependents of $2,200. Total payments are $2,305, which is federal income tax withheld. The amount owed is $9,486: total tax minus total payments.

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

Model text: Total income is $41,672, adjusted gross income is the same as total income, total deductions are $24,150 which is the standard deduction, taxable income is $17,522, tax on taxable income is $1,753, total tax is $0, total payments are $10,613, the refund is $10,613.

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

Model text: Total income is $75,823, which is wages from W-2 forms. Adjusted gross income is $75,823, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $51,673: adjusted gross income minus total deductions. Tax on taxable income is $5,847, worked out from taxable income by the 2026 tax rules. Total tax is $0: tax on taxable income of $5,847 minus the child tax credit and credit for other dependents of $5,847. Total payments are $2,269: federal income tax withheld of $1,516 plus the refundable child tax credit of $753. The refund is $2,269: total payments minus total tax.

## Boxes not correct after the guard, option A

| document | page | form | box | truth | proposed | kept | reason | outcome |
|---|---|---|---|---|---|---|---|---|
| w2-grid-01 | 1 | W-2 | box1 | 82965.02 |  |  | NOT_JSON | empty |
| w2-grid-01 | 1 | W-2 | box2 | 9126.15 |  |  | NOT_JSON | empty |
| w2-grid-01 | 1 | W-2 | box3 | 82965.02 |  |  | NOT_JSON | empty |
| w2-grid-01 | 1 | W-2 | box4 | 5143.83 |  |  | NOT_JSON | empty |
| w2-grid-01 | 1 | W-2 | box5 | 82965.02 |  |  | NOT_JSON | empty |
| w2-grid-01 | 1 | W-2 | box6 | 1202.99 |  |  | NOT_JSON | empty |
| w2-grid-02 | 1 | W-2 | box1 | 87908.29 | 1234.56 |  | NOT_IN_TEXT | empty |
| w2-grid-02 | 1 | W-2 | box2 | 16702.58 | 5765.79 | 5765.79 |  | wrong |
| w2-grid-02 | 1 | W-2 | box5 | 92996.59 | 1348.45 | 1348.45 |  | wrong |
| w2-grid-02 | 1 | W-2 | box6 | 1348.45 | 87908.29 | 87908.29 |  | wrong |
| w2-grid-02 | 1 | W-2 | box11 |  | 5088.30 | 5088.30 |  | extra |
| w2-grid-02 | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02 | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03 | 1 | W-2 | box1 | 47326.71 |  |  | NOT_JSON | empty |
| w2-grid-03 | 1 | W-2 | box2 | 8518.81 |  |  | NOT_JSON | empty |
| w2-grid-03 | 1 | W-2 | box3 | 47326.71 |  |  | NOT_JSON | empty |
| w2-grid-03 | 1 | W-2 | box4 | 2934.26 |  |  | NOT_JSON | empty |
| w2-grid-03 | 1 | W-2 | box5 | 47326.71 |  |  | NOT_JSON | empty |
| w2-grid-03 | 1 | W-2 | box6 | 686.24 |  |  | NOT_JSON | empty |
| w2-grid-03 | 1 | W-2 | box11 | 3911.54 |  |  | NOT_JSON | empty |
| w2-grid-04 | 1 | W-2 | box5 | 107780.17 | 1562.81 | 1562.81 |  | wrong |
| w2-grid-04 | 1 | W-2 | box6 | 1562.81 | 2155.60 | 2155.60 |  | wrong |
| w2-grid-04 | 1 | W-2 | box10 |  | 107780.17 | 107780.17 |  | extra |
| w2-grid-04 | 1 | W-2 | box11 |  | 3810.59 | 3810.59 |  | extra |
| w2-grid-04 | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01 | 1 | W-2 | box5 | 111498.30 | 1616.73 | 1616.73 |  | wrong |
| w2-four-up-01 | 1 | W-2 | box6 | 1616.73 | 111498.30 | 111498.30 |  | wrong |
| w2-four-up-01 | 1 | W-2 | box10 |  | 1851.38 | 1851.38 |  | extra |
| w2-four-up-01 | 1 | W-2 | box11 |  | 4056.92 | 4056.92 |  | extra |
| w2-four-up-01 | 1 | W-2 | box12 D | 1851.38 |  |  |  | empty |
| w2-four-up-01 | 1 | W-2 | box12 AA | 4056.92 |  |  |  | empty |
| w2-four-up-02 | 1 | W-2 | box11 |  | 5278.47 | 5278.47 |  | extra |
| w2-four-up-02 | 1 | W-2 | box12 E | 5278.47 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box5 | 31771.30 | 5 | 5 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box6 | 460.68 | 6 | 6 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-four-up-03 | 1 | W-2 | box11 | 1989.01 | 11 | 11 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box12 E | 8052.85 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box12 DD | 3801.11 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box12 C | 2870.58 |  |  |  | empty |
| w2-four-up-04 | 1 | W-2 | box6 | 722.40 | 6476.67 | 6476.67 |  | wrong |
| w2-four-up-04 | 1 | W-2 | box10 |  | 49820.52 | 49820.52 |  | extra |
| w2-four-up-04 | 1 | W-2 | box11 |  | 1992.82 | 1992.82 |  | extra |
| w2-four-up-04 | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-01 | 1 | W-2 | box10 |  | 110536.77 | 110536.77 |  | extra |
| w2-list-01 | 1 | W-2 | box11 |  | 110536.77 | 110536.77 |  | extra |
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
| int-statement-01 | 1 | 1099-INT | box3 |  | 0.00 | 0.00 |  | extra |
| int-statement-01 | 1 | 1099-INT | box4 |  | 0.00 | 0.00 |  | extra |
| int-statement-02 | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| int-statement-02 | 1 | 1099-INT | box8 |  | 0 | 0 |  | extra |
| int-statement-03 | 1 | 1099-INT | box3 |  | 0.00 | 0.00 |  | extra |
| int-statement-03 | 1 | 1099-INT | box8 |  | 0.00 | 0.00 |  | extra |
| div-grid-01 | 1 | 1099-DIV | box1a | 3468.79 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-01 | 1 | 1099-DIV | box1b | 356.57 | 5678.90 |  | NOT_IN_TEXT | empty |
| div-grid-01 | 1 | 1099-DIV | box2a | 803.55 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-01 | 1 | 1099-DIV | box5 | 1077.50 | 8901.23 |  | NOT_IN_TEXT | empty |
| div-grid-02 | 1 | 1099-DIV | box1a | 4631.01 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-02 | 1 | 1099-DIV | box2a |  | 3232 | 3232 |  | extra |
| div-grid-02 | 1 | 1099-DIV | box4 | 113.87 | 00000 | 00000 |  | wrong |
| div-grid-02 | 1 | 1099-DIV | box5 |  | 285.30 | 285.30 |  | extra |
| div-grid-02 | 1 | 1099-DIV | box7 | 285.30 | 138.93 | 138.93 |  | wrong |
| div-statement-01 | 1 | 1099-DIV | box2a |  | 0 | 0 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box5 |  | 0 | 0 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| div-statement-02 | 1 | 1099-DIV | box4 |  | 0.00 | 0.00 |  | extra |
| div-statement-02 | 1 | 1099-DIV | box5 |  | 0.00 | 0.00 |  | extra |
| div-statement-02 | 1 | 1099-DIV | box12 |  | 0.00 | 0.00 |  | extra |
| div-statement-03 | 1 | 1099-DIV | box2a |  | 0 | 0 |  | extra |
| div-statement-03 | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| consolidated-01 | 1 | 1099-INT | box3 |  | 0 | 0 |  | extra |
| consolidated-01 | 1 | 1099-INT | box8 |  | 0 | 0 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box4 |  | 1016.06 | 1016.06 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box5 | 1016.06 | 98.45 | 98.45 |  | wrong |
| consolidated-02 | 1 | 1099-INT | box3 |  | 0 | 0 |  | extra |
| consolidated-02 | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| consolidated-02 | 2 | 1099-DIV | box2a |  | 0 | 0 |  | extra |
| consolidated-02 | 2 | 1099-DIV | box5 |  | 0 | 0 |  | extra |
| consolidated-02 | 2 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| w2-grid-01-folded-photo | 1 | W-2 | box1 | 82965.02 | 1234.56 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box2 | 9126.15 | 5143.83 | 5143.83 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box4 | 5143.83 | 3318.60 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box5 | 82965.02 | 1202.99 | 1202.99 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box6 | 1202.99 | 829.65 | 829.65 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-grid-02-photo | 1 | W-2 | box1 | 87908.29 | 1234.56 |  | NOT_IN_TEXT | empty |
| w2-grid-02-photo | 1 | W-2 | box2 | 16702.58 | 5765.79 | 5765.79 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box5 | 92996.59 | 1348.45 | 1348.45 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box6 | 1348.45 | 1234.56 |  | NOT_IN_TEXT | empty |
| w2-grid-02-photo | 1 | W-2 | box11 |  | 5088.30 | 5088.30 |  | extra |
| w2-grid-02-photo | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03-photo | 1 | W-2 | box10 |  | 3911.54 | 3911.54 |  | extra |
| w2-grid-03-photo | 1 | W-2 | box11 | 3911.54 | 126 | 126 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box3 | 107780.17 | 6682.37 | 6682.37 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box4 | 6682.37 | 2155.60 | 2155.60 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box5 | 107780.17 | 1077.80 | 1077.80 |  | wrong |
| w2-grid-04-scan | 1 | W-2 | box10 |  | 107780.17 | 107780.17 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box11 |  | 3810.59 | 3810.59 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01-scan | 1 | W-2 | box5 | 111498.30 | 1616.73 | 1616.73 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box6 | 1616.73 | 111498.30 | 111498.30 |  | wrong |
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
| w2-four-up-03-photo | 1 | W-2 | box5 | 31771.30 | 5 | 5 |  | wrong |
| w2-four-up-03-photo | 1 | W-2 | box6 | 460.68 | 6 | 6 |  | wrong |
| w2-four-up-03-photo | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-four-up-03-photo | 1 | W-2 | box11 | 1989.01 | 11 | 11 |  | wrong |
| w2-four-up-03-photo | 1 | W-2 | box12 E | 8052.85 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box12 DD | 3801.11 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box12 C | 2870.58 |  |  |  | empty |
| w2-four-up-04-photo | 1 | W-2 | box6 | 722.40 | 6869.25 | 6869.25 |  | wrong |
| w2-four-up-04-photo | 1 | W-2 | box10 |  | 126 | 126 |  | extra |
| w2-four-up-04-photo | 1 | W-2 | box11 |  | 126 | 126 |  | extra |
| w2-four-up-04-photo | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-01-scan | 1 | W-2 | box2 | 17685.88 | 17685.8 |  | NOT_IN_TEXT | empty |
| w2-list-01-scan | 1 | W-2 | box10 |  | 110536.77 | 110536.77 |  | extra |
| w2-list-01-scan | 1 | W-2 | box11 |  | 110536.77 | 110536.77 |  | extra |
| w2-list-03-scan | 1 | W-2 | box1 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box3 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box5 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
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
| int-statement-01-photo | 1 | 1099-INT | box3 |  | 0.00 | 0.00 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box4 |  | 0.00 | 0.00 |  | extra |
| int-statement-02-scan | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| int-statement-02-scan | 1 | 1099-INT | box8 |  | 0 | 0 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box3 |  | 0 | 0 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box8 |  | 0 | 0 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box1a | 3468.79 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-01-folded-photo | 1 | 1099-DIV | box1b | 356.57 | 5678.90 |  | NOT_IN_TEXT | empty |
| div-grid-01-folded-photo | 1 | 1099-DIV | box2a | 803.55 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-01-folded-photo | 1 | 1099-DIV | box5 | 1077.50 | 8901.23 |  | NOT_IN_TEXT | empty |
| div-grid-02-photo | 1 | 1099-DIV | box1a | 4631.01 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-02-photo | 1 | 1099-DIV | box1b | 168.84 | 2345.67 |  | NOT_IN_TEXT | empty |
| div-grid-02-photo | 1 | 1099-DIV | box4 | 113.87 | 4567.89 |  | NOT_IN_TEXT | empty |
| div-grid-02-photo | 1 | 1099-DIV | box7 | 285.30 | 6789.01 |  | NOT_IN_TEXT | empty |
| div-statement-01-scan | 1 | 1099-DIV | box2a |  | 0 | 0 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box5 |  | 0 | 0 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box5 |  | 0 | 0 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box7 | 468.40 | 468.40 |  | NOT_IN_TEXT | empty |
| div-statement-02-scan | 1 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box1a | 776.24 | 776.2 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box2a |  | 1250 | 1250 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box4 | 209.68 | 209.68 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box5 | 922.74 | 922.7 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box7 |  | 23.29 | 23.29 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box12 | 1863.46 | 0 | 0 |  | wrong |

## Boxes not correct after the guard, option B

| document | page | form | box | truth | proposed | kept | reason | outcome |
|---|---|---|---|---|---|---|---|---|
| w2-grid-01-folded-photo | 1 | W-2 | box5 | 82965.02 | 1202.99 | 1202.99 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box6 | 1202.99 | 829.65 | 829.65 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box1 | 87908.29 |  |  | NOT_JSON | empty |
| w2-grid-02-photo | 1 | W-2 | box2 | 16702.58 |  |  | NOT_JSON | empty |
| w2-grid-02-photo | 1 | W-2 | box3 | 92996.59 |  |  | NOT_JSON | empty |
| w2-grid-02-photo | 1 | W-2 | box4 | 5765.79 |  |  | NOT_JSON | empty |
| w2-grid-02-photo | 1 | W-2 | box5 | 92996.59 |  |  | NOT_JSON | empty |
| w2-grid-02-photo | 1 | W-2 | box6 | 1348.45 |  |  | NOT_JSON | empty |
| w2-grid-02-photo | 1 | W-2 | box10 | 1460.46 |  |  | NOT_JSON | empty |
| w2-grid-02-photo | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03-photo | 1 | W-2 | box11 | 3911.54 |  |  |  | empty |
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
| w2-four-up-03-photo | 1 | W-2 | box10 |  | 1989.01 | 1989.01 |  | extra |
| w2-four-up-03-photo | 1 | W-2 | box12 E | 8052.85 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box12 DD | 3801.11 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box12 C | 2870.58 |  |  |  | empty |
| w2-four-up-04-photo | 1 | W-2 | box1 | 49820.52 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-four-up-04-photo | 1 | W-2 | box2 | 6476.67 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-four-up-04-photo | 1 | W-2 | box3 | 49820.52 | 3 Social security wages |  | FORMAT | empty |
| w2-four-up-04-photo | 1 | W-2 | box4 | 3088.87 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-four-up-04-photo | 1 | W-2 | box5 | 49820.52 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-four-up-04-photo | 1 | W-2 | box6 | 722.40 | 6 Medicare tax withheld |  | FORMAT | empty |
| w2-four-up-04-photo | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-01-scan | 1 | W-2 | box2 | 17685.88 | 17685.88 |  | NOT_IN_TEXT | empty |
| w2-list-02-photo | 1 | W-2 | box3 | 76369.92 | 4734.94 | 4734.94 |  | wrong |
| w2-list-03-scan | 1 | W-2 | box1 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box3 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box5 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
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
| int-statement-03-photo | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box4 |  | 104.06 | 104.06 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box2a |  | 4631.01 | 4631.01 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box5 |  | 6778 | 6778 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box12 |  | 138.93 | 138.93 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box4 |  | 160.12 | 160.12 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box5 |  | 377.03 | 377.03 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box7 |  | 160.12 | 160.12 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box5 |  | 0 | 0 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box7 | 468.40 | 468.40 |  | NOT_IN_TEXT | empty |
| div-statement-02-scan | 1 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box1a | 776.24 | 776.24 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box2a |  | 210.31 | 210.31 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box4 | 209.68 | 209.68 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box5 | 922.74 | 922.74 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box7 |  | 23.29 | 23.29 |  | extra |

