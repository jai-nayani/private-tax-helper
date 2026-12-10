# T-MOB-05b: G-RT measurement, qwen3.5-0.8b

Device iPhone17,2, iOS 27.2.1. Prompt v2. Set SHA-256 `f762fb38b8ac2619cd95289369a06d0ae59d0025ffebab73cbf30c8d2c8503c6`. Started 2026-12-10T04:41:38Z.

Finished: yes. Limit: none, every item. Error: none.

Load: qwen3.5-0.8b, GPU, 1109.4 ms, 678,959,680 file bytes, memory available before 3,526,785,256 and after 3,153,835,448 bytes.

Thermal states seen: fair, nominal, serious. Lowest memory available before a request: 3,148,870,544 bytes. Highest footprint peak: 407,653,320 bytes.

## Criteria: option A (text only)

| # | Criterion | Measured | Target | Status |
|---|---|---|---|---|
| 1 | Size | 563,036,064 bytes | at most 1,000,000,000 bytes | met |
| 2 | Survives | finished yes; 30 of 30 explanations; 48 of 48 pages | a full run: every explanation and every page answered, with the model loaded | met |
| 3 | Reads | correct 26.2% (67 of 256 printed boxes); wrong or extra 35.5% (34 wrong, 57 extra) | correct at least 95%; wrong or extra at most 1% | not met (before the reading guard's keep rule: correct 28.1%, wrong or extra 44.1%) |
| 4 | Speed | documents: 46, max 5.3 s (first 3.1 s, median 3.1 s, 95th 4.9 s); first word max 0.5 s; whole explanation max 4.2 s | a document at most 20 s; a first word at most 5 s; a whole explanation at most 15 s | met |
| 5 | Explains | 29 of 30 pass the guard | at least 27 pass, and no explanation misdescribes the calculation | met (the architect reads every explanation for misdescription; see the report) |

Reads, after the guard: printed 256, correct 67, wrong 34, empty 155, extra 57. Before the guard: correct 72, wrong 46, empty 138, extra 67.
Option A on the pages option B reads, after the guard: printed 122, correct 23, wrong 20, extra 27.
By kind pdf: printed 134, correct 44, wrong 14, empty 76, extra 30.
By kind folded-photo: printed 24, correct 2, wrong 9, empty 13, extra 7.
By kind photo: printed 51, correct 4, wrong 9, empty 38, extra 9.
By kind scan: printed 47, correct 17, wrong 2, empty 28, extra 11.
By form W-2: printed 182, correct 22, wrong 19, empty 141, extra 5.
By form 1099-INT: printed 26, correct 14, wrong 10, empty 2, extra 19.
By form 1099-DIV: printed 48, correct 31, wrong 5, empty 12, extra 33.

## Criteria: option B (text with the page picture)

| # | Criterion | Measured | Target | Status |
|---|---|---|---|---|
| 1 | Size | 678,959,680 bytes | at most 1,000,000,000 bytes | met |
| 2 | Survives | finished yes; 30 of 30 explanations; 22 of 22 pages | a full run: every explanation and every page answered, with the model loaded | met |
| 3 | Reads | correct 52.5% (64 of 122 printed boxes); wrong or extra 23.8% (7 wrong, 22 extra) | correct at least 95%; wrong or extra at most 1% | not met (before the reading guard's keep rule: correct 59.0%, wrong or extra 25.4%) |
| 4 | Speed | documents: 22, max 7.4 s (first 6.0 s, median 5.9 s, 95th 7.4 s); first word max 0.5 s; whole explanation max 4.2 s | a document at most 20 s; a first word at most 5 s; a whole explanation at most 15 s | met |
| 5 | Explains | 29 of 30 pass the guard | at least 27 pass, and no explanation misdescribes the calculation | met (the architect reads every explanation for misdescription; see the report) |

Reads, after the guard: printed 122, correct 64, wrong 7, empty 51, extra 22. Before the guard: correct 72, wrong 9, empty 41, extra 22.
By kind folded-photo: printed 24, correct 15, wrong 2, empty 7, extra 5.
By kind photo: printed 51, correct 25, wrong 5, empty 21, extra 8.
By kind scan: printed 47, correct 24, wrong 0, empty 23, extra 9.
By form W-2: printed 91, correct 40, wrong 5, empty 46, extra 3.
By form 1099-INT: printed 11, correct 9, wrong 2, empty 0, extra 9.
By form 1099-DIV: printed 20, correct 15, wrong 0, empty 5, extra 10.

## Explanations: 29 of 30 pass the guard

The architect reads each text against its facts for misdescription (criterion 5). The guard checks only the rules of D-81.

### e01: rejected: NUMBER_WORD

````text
Tax year: 2026
Filing status: Single

Steps:
- Total income is $75,220: wages from W-2 forms of $74,395 plus ordinary dividends of $825.
- $633 of the ordinary dividends are qualified dividends.
- Adjusted gross income is $75,220, the same as total income.
- Total deductions are $16,100, which is the standard deduction.
- Taxable income is $59,120: adjusted gross income minus total deductions.
- Tax on taxable income is $7,672, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $7,672, the same as tax on taxable income.
- Total payments are $14,879, which is federal income tax withheld.
- The refund is $7,207: total payments minus total tax.
````

Model text: Total income is $75,220 consisting of wages from W-2 forms of $74,395 plus ordinary dividends of $825. Six hundred thirty-three of the ordinary dividends are qualified dividends. Adjusted gross income is $75,220, the same as total income. Total deductions are $16,100, which is the standard deduction. Taxable income is $59,120: adjusted gross income minus total deductions. Tax on taxable income is $7,672, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $7,672, the same as tax on taxable income. Total payments are $14,879, which is federal income tax withheld. The refund is $7,207: total payments minus total tax.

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
- $1,136 of the ordinary dividends are qualified dividends.
- Adjusted gross income is $113,457, the same as total income.
- Total deductions are $16,100, which is the standard deduction.
- Taxable income is $97,357: adjusted gross income minus total deductions.
- Tax on taxable income is $16,052, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $16,052, the same as tax on taxable income.
- Total payments are $2,170, which is federal income tax withheld.
- The amount owed is $13,882: total tax minus total payments.
````

Model text: Total income is $113,457 consisting of wages of $108,542, taxable interest of $3,632, and ordinary dividends of $1,283. Of the $113,457, $1,136 of the ordinary dividends are qualified dividends. Adjusted gross income is $113,457, which is the same as total income. Total deductions are $16,100, which is the standard deduction. Taxable income is $97,357, which is the adjusted gross income minus total deductions. Tax on taxable income is $16,052, calculated from taxable income and qualified dividends by the 2026 tax rules. Total tax is $16,052, which is the same as tax on taxable income. Total payments are $2,170, which is federal income tax withheld. The amount owed is $13,882, which is the total tax minus total payments.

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
- $385 of the ordinary dividends are qualified dividends.
- Adjusted gross income is $67,795, the same as total income.
- Total deductions are $16,100, which is the standard deduction.
- Taxable income is $51,695: adjusted gross income minus total deductions.
- Tax on taxable income is $6,062, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $6,062, the same as tax on taxable income.
- Total payments are $12,722, which is federal income tax withheld.
- The refund is $6,660: total payments minus total tax.
````

Model text: Total income is $67,795 consisting of wages from W-2 forms of $63,612 plus ordinary dividends of $4,183. $385 of the ordinary dividends are qualified dividends. Adjusted gross income is $67,795, the same as total income. Total deductions are $16,100, which is the standard deduction. Taxable income is $51,695: adjusted gross income minus total deductions. Tax on taxable income is $6,062, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $6,062, the same as tax on taxable income. Total payments are $12,722, which is federal income tax withheld. The refund is $6,660: total payments minus total tax.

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
- $4,972 of the ordinary dividends are qualified dividends.
- Adjusted gross income is $171,999, the same as total income.
- Total deductions are $16,100, which is the standard deduction.
- Taxable income is $155,899: adjusted gross income minus total deductions.
- Tax on taxable income is $29,566, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $29,566, the same as tax on taxable income.
- Total payments are $3,336, which is federal income tax withheld.
- The amount owed is $26,230: total tax minus total payments.
````

Model text: Total income is $171,999 consisting of wages from W-2 forms of $166,845 plus ordinary dividends of $5,154. $4,972 of the ordinary dividends are qualified dividends. Adjusted gross income is $171,999, the same as total income. Total deductions are $16,100, which is the standard deduction. Taxable income is $155,899: adjusted gross income minus total deductions. Tax on taxable income is $29,566, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $29,566, the same as tax on taxable income. Total payments are $3,336, which is federal income tax withheld. The amount owed is $26,230: total tax minus total payments.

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
- Total tax is $4,505: tax on taxable income minus the child tax credit and credit for other dependents of $6,600.
- Total payments are $25,774, which is federal income tax withheld.
- The refund is $21,269: total payments minus total tax.
````

Model text: Total income is $128,875, which is wages from W-2 forms. Adjusted gross income is $128,875, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $96,675: adjusted gross income minus total deductions. Tax on taxable income is $11,105, worked out from taxable income by the 2026 tax rules. Total tax is $4,505: tax on taxable income minus the child tax credit and credit for other dependents of $6,600. Total payments are $25,774, which is federal income tax withheld. The refund is $21,269: total payments minus total tax.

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
- Total tax is $0: tax on taxable income minus the child tax credit and credit for other dependents of $166.
- Total payments are $4,077: federal income tax withheld of $677 plus the refundable child tax credit of $3,400.
- The refund is $4,077: total payments minus total tax.
````

Model text: Total income is $33,851, which is wages from W-2 forms. Adjusted gross income is $33,851, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $1,651: adjusted gross income minus total deductions. Tax on taxable income is $166, worked out from taxable income by the 2026 tax rules. Total tax is $0: tax on taxable income minus the child tax credit and credit for other dependents of $166. Total payments are $4,077: federal income tax withheld of $677 plus the refundable child tax credit of $3,400. The refund is $4,077: total payments minus total tax.

### e13: passes the guard

````text
Tax year: 2026
Filing status: Married filing jointly
Children counted for the child tax credit: 2

Steps:
- Total income is $145,915: wages from W-2 forms of $140,403 plus taxable interest of $2,996 plus ordinary dividends of $2,516.
- $2,497 of the ordinary dividends are qualified dividends.
- Adjusted gross income is $145,915, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $113,715: adjusted gross income minus total deductions.
- Tax on taxable income is $14,267, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $9,867: tax on taxable income minus the child tax credit and credit for other dependents of $4,400.
- Total payments are $28,080, which is federal income tax withheld.
- The refund is $18,213: total payments minus total tax.
````

Model text: Total income is $145,915, which includes wages of $140,403, taxable interest of $2,996, and ordinary dividends of $2,516. Of the dividends, $2,497 are qualified. Adjusted gross income is the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $113,715, calculated by subtracting the deductions from the adjusted gross income. Tax on taxable income is $14,267, calculated from taxable income and qualified dividends under the 2026 tax rules. Total tax is $9,867, calculated from taxable income minus the child tax credit and credit for other dependents of $4,400. Total payments are $28,080, which is the federal income tax withheld. The refund is $18,213, which is the total payments minus the total tax.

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
- $1,411 of the ordinary dividends are qualified dividends.
- Adjusted gross income is $128,580, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $96,380: adjusted gross income minus total deductions.
- Tax on taxable income is $10,901, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $4,301: tax on taxable income minus the child tax credit and credit for other dependents of $6,600.
- Total payments are $2,461, which is federal income tax withheld.
- The amount owed is $1,840: total tax minus total payments.
````

Model text: Total income is $128,580, consisting of wages from W-2 forms of $123,122 plus ordinary dividends of $5,458. $1,411 of the ordinary dividends are qualified dividends. Adjusted gross income is $128,580, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $96,380: adjusted gross income minus total deductions. Tax on taxable income is $10,901, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $4,301: tax on taxable income minus the child tax credit and credit for other dependents of $6,600. Total payments are $2,461, which is federal income tax withheld. The amount owed is $1,840: total tax minus total payments.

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
- Total tax is $5,247: tax on taxable income minus the child tax credit and credit for other dependents of $4,400.
- Total payments are $23,341, which is federal income tax withheld.
- The refund is $18,094: total payments minus total tax.
````

Model text: Total income is $116,706, which is wages from W-2 forms. Adjusted gross income is $116,706, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $84,506: adjusted gross income minus total deductions. Tax on taxable income is $9,647, worked out from taxable income by the 2026 tax rules. Total tax is $5,247: tax on taxable income minus the child tax credit and credit for other dependents of $4,400. Total payments are $23,341, which is federal income tax withheld. The refund is $18,094: total payments minus total tax.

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
- Total tax is $4,295: tax on taxable income minus the child tax credit and credit for other dependents of $6,600.
- Total payments are $2,501, which is federal income tax withheld.
- The amount owed is $1,794: total tax minus total payments.
````

Model text: Total income is $127,107, adjusted gross income is the same as total income, total deductions are $32,200 which is the standard deduction, taxable income is $94,907, tax on taxable income is $10,895, total tax is $4,295, total tax is calculated by subtracting the child tax credit of $6,600 from the tax on taxable income, total payments are $2,501 which is the federal income tax withheld, the amount owed is $1,794.

### e19: passes the guard

````text
Tax year: 2026
Filing status: Married filing jointly

Steps:
- Total income is $29,708: wages from W-2 forms of $26,840 plus taxable interest of $2,718 plus ordinary dividends of $150.
- $119 of the ordinary dividends are qualified dividends.
- Adjusted gross income is $29,708, the same as total income.
- Total deductions are $32,200, which is the standard deduction.
- Taxable income is $0, because total deductions are larger than adjusted gross income.
- Tax on taxable income is $0, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $0, the same as tax on taxable income.
- Total payments are $5,368, which is federal income tax withheld.
- The refund is $5,368: total payments minus total tax.
````

Model text: Total income is $29,708, consisting of wages of $26,840, taxable interest of $2,718, and ordinary dividends of $150. Of the $150 in ordinary dividends, $119 are qualified dividends. Adjusted gross income is $29,708, which is the same as total income. Total deductions are $32,200, which is the standard deduction. Since total deductions are larger than adjusted gross income, taxable income is $0. Because taxable income is $0, the tax on taxable income is $0. Total tax is $0, which is the same as tax on taxable income. Total payments are $5,368, which is federal income tax withheld. The refund is $5,368: total payments minus total tax.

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
- Total tax is $7,153: tax on taxable income minus the child tax credit and credit for other dependents of $2,200.
- Total payments are $2,285, which is federal income tax withheld.
- The amount owed is $4,868: total tax minus total payments.
````

Model text: Total income is $114,286, which is wages from W-2 forms. Adjusted gross income is $114,286, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $82,086: adjusted gross income minus total deductions. Tax on taxable income is $9,353, worked out from taxable income by the 2026 tax rules. Total tax is $7,153: tax on taxable income minus the child tax credit and credit for other dependents of $2,200. Total payments are $2,285, which is federal income tax withheld. The amount owed is $4,868: total tax minus total payments.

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
- Total tax is $1,807: tax on taxable income minus the child tax credit and credit for other dependents of $4,400.
- Total payments are $15,768, which is federal income tax withheld.
- The refund is $13,961: total payments minus total tax.
````

Model text: Total income is $78,841, which is wages from W-2 forms. Adjusted gross income is $78,841, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $54,691: adjusted gross income minus total deductions. Tax on taxable income is $6,207, worked out from taxable income by the 2026 tax rules. Total tax is $1,807: tax on taxable income minus the child tax credit and credit for other dependents of $4,400. Total payments are $15,768, which is federal income tax withheld. The refund is $13,961: total payments minus total tax.

### e22: passes the guard

````text
Tax year: 2026
Filing status: Head of household
Children counted for the child tax credit: 1

Steps:
- Total income is $152,145: wages from W-2 forms of $150,913 plus ordinary dividends of $1,232.
- $118 of the ordinary dividends are qualified dividends.
- Adjusted gross income is $152,145, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $127,995: adjusted gross income minus total deductions.
- Tax on taxable income is $21,495, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $19,295: tax on taxable income minus the child tax credit and credit for other dependents of $2,200.
- Total payments are $3,018, which is federal income tax withheld.
- The amount owed is $16,277: total tax minus total payments.
````

Model text: Total income is $152,145 consisting of wages from W-2 forms of $150,913 plus ordinary dividends of $1,232. $118 of the ordinary dividends are qualified dividends. Adjusted gross income is $152,145, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $127,995: adjusted gross income minus total deductions. Tax on taxable income is $21,495, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $19,295: tax on taxable income minus the child tax credit and credit for other dependents of $2,200. Total payments are $3,018, which is federal income tax withheld. The amount owed is $16,277: total tax minus total payments.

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
- Total tax is $24,280: tax on taxable income minus the child tax credit and credit for other dependents of $2,200.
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
- Total tax is $0: tax on taxable income minus the child tax credit and credit for other dependents of $3,885.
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
- $1,949 of the ordinary dividends are qualified dividends.
- Adjusted gross income is $104,419, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $80,269: adjusted gross income minus total deductions.
- Tax on taxable income is $10,425, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $6,025: tax on taxable income minus the child tax credit and credit for other dependents of $4,400.
- Total payments are $19,899, which is federal income tax withheld.
- The refund is $13,874: total payments minus total tax.
````

Model text: Total income is $104,419 consisting of wages from W-2 forms of $99,499 plus ordinary dividends of $4,920. $1,949 of the ordinary dividends are qualified dividends. Adjusted gross income is $104,419, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $80,269: adjusted gross income minus total deductions. Tax on taxable income is $10,425, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $6,025: tax on taxable income minus the child tax credit and credit for other dependents of $4,400. Total payments are $19,899, which is federal income tax withheld. The refund is $13,874: total payments minus total tax.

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
- Total tax is $12,837: tax on taxable income minus the child tax credit and credit for other dependents of $2,200.
- Total payments are $2,495, which is federal income tax withheld.
- The amount owed is $10,342: total tax minus total payments.
````

Model text: Total income is $124,770, which is wages from W-2 forms. Adjusted gross income is $124,770, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $100,620: adjusted gross income minus total deductions. Tax on taxable income is $15,037, worked out from taxable income by the 2026 tax rules. Total tax is $12,837: tax on taxable income minus the child tax credit and credit for other dependents of $2,200. Total payments are $2,495, which is federal income tax withheld. The amount owed is $10,342: total tax minus total payments.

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
- Total tax is $4,259: tax on taxable income minus the child tax credit and credit for other dependents of $6,600.
- Total payments are $21,154, which is federal income tax withheld.
- The refund is $16,895: total payments minus total tax.
````

Model text: Total income is $105,770, which is wages from W-2 forms. Adjusted gross income is $105,770, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $81,620: adjusted gross income minus total deductions. Tax on taxable income is $10,859, worked out from taxable income by the 2026 tax rules. Total tax is $4,259: tax on taxable income minus the child tax credit and credit for other dependents of $6,600. Total payments are $21,154, which is federal income tax withheld. The refund is $16,895: total payments minus total tax.

### e28: passes the guard

````text
Tax year: 2026
Filing status: Head of household
Children counted for the child tax credit: 1

Steps:
- Total income is $120,550: wages from W-2 forms of $115,299 plus taxable interest of $892 plus ordinary dividends of $4,359.
- $1,742 of the ordinary dividends are qualified dividends.
- Adjusted gross income is $120,550, the same as total income.
- Total deductions are $24,150, which is the standard deduction.
- Taxable income is $96,400: adjusted gross income minus total deductions.
- Tax on taxable income is $13,991, worked out from taxable income and qualified dividends by the 2026 tax rules.
- Total tax is $11,791: tax on taxable income minus the child tax credit and credit for other dependents of $2,200.
- Total payments are $2,305, which is federal income tax withheld.
- The amount owed is $9,486: total tax minus total payments.
````

Model text: Total income is $120,550: wages from W-2 forms of $115,299 plus taxable interest of $892 plus ordinary dividends of $4,359. $1,742 of the ordinary dividends are qualified dividends. Adjusted gross income is $120,550, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $96,400: adjusted gross income minus total deductions. Tax on taxable income is $13,991, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $11,791: tax on taxable income minus the child tax credit and credit for other dependents of $2,200. Total payments are $2,305, which is federal income tax withheld. The amount owed is $9,486: total tax minus total payments.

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
- Total tax is $0: tax on taxable income minus the child tax credit and credit for other dependents of $1,753.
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
- Total tax is $0: tax on taxable income minus the child tax credit and credit for other dependents of $5,847.
- Total payments are $2,269: federal income tax withheld of $1,516 plus the refundable child tax credit of $753.
- The refund is $2,269: total payments minus total tax.
````

Model text: Total income is $75,823, which is wages from W-2 forms. Adjusted gross income is $75,823, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $51,673: adjusted gross income minus total deductions. Tax on taxable income is $5,847, worked out from taxable income by the 2026 tax rules. Total tax is $0: tax on taxable income minus the child tax credit and credit for other dependents of $5,847. Total payments are $2,269: federal income tax withheld of $1,516 plus the refundable child tax credit of $753. The refund is $2,269: total payments minus total tax.

## Boxes not correct after the guard, option A

| document | page | form | box | truth | proposed | kept | reason | outcome |
|---|---|---|---|---|---|---|---|---|
| w2-grid-01 | 1 | W-2 | box1 | 82965.02 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-grid-01 | 1 | W-2 | box2 | 9126.15 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-grid-01 | 1 | W-2 | box3 | 82965.02 | 3 Social security wages |  | FORMAT | empty |
| w2-grid-01 | 1 | W-2 | box4 | 5143.83 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-grid-01 | 1 | W-2 | box5 | 82965.02 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-grid-01 | 1 | W-2 | box6 | 1202.99 | 6 Medicare tax withheld |  | FORMAT | empty |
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
| w2-grid-03 | 1 | W-2 | box1 | 47326.71 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-grid-03 | 1 | W-2 | box2 | 8518.81 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-grid-03 | 1 | W-2 | box3 | 47326.71 | 3 Social security wages |  | FORMAT | empty |
| w2-grid-03 | 1 | W-2 | box4 | 2934.26 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-grid-03 | 1 | W-2 | box5 | 47326.71 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-grid-03 | 1 | W-2 | box6 | 686.24 | 6 Medicare tax withheld |  | FORMAT | empty |
| w2-grid-03 | 1 | W-2 | box11 | 3911.54 | 11 Nonqualified plans |  | FORMAT | empty |
| w2-grid-04 | 1 | W-2 | box1 | 107780.17 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-grid-04 | 1 | W-2 | box2 | 7544.61 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-grid-04 | 1 | W-2 | box3 | 107780.17 | 3 Social security wages |  | FORMAT | empty |
| w2-grid-04 | 1 | W-2 | box4 | 6682.37 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-grid-04 | 1 | W-2 | box5 | 107780.17 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-grid-04 | 1 | W-2 | box6 | 1562.81 | 6 Medicare tax withheld |  | FORMAT | empty |
| w2-grid-04 | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01 | 1 | W-2 | box1 | 109646.92 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-four-up-01 | 1 | W-2 | box2 | 12061.16 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-four-up-01 | 1 | W-2 | box3 | 111498.30 | 3 Social security wages |  | FORMAT | empty |
| w2-four-up-01 | 1 | W-2 | box4 | 6912.89 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-four-up-01 | 1 | W-2 | box5 | 111498.30 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-four-up-01 | 1 | W-2 | box6 | 1616.73 | 6 Medicare tax withheld |  | FORMAT | empty |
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
| w2-four-up-03 | 1 | W-2 | box1 | 23718.45 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-four-up-03 | 1 | W-2 | box2 | 4506.51 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-four-up-03 | 1 | W-2 | box3 | 31771.30 | 3 Social security wages |  | FORMAT | empty |
| w2-four-up-03 | 1 | W-2 | box4 | 1969.82 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-four-up-03 | 1 | W-2 | box5 | 31771.30 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-four-up-03 | 1 | W-2 | box6 | 460.68 | 6 Medicare tax withheld |  | FORMAT | empty |
| w2-four-up-03 | 1 | W-2 | box11 | 1989.01 | 11 Nonqualified plans |  | FORMAT | empty |
| w2-four-up-03 | 1 | W-2 | box12 E | 8052.85 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box12 DD | 3801.11 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box12 C | 2870.58 |  |  |  | empty |
| w2-four-up-04 | 1 | W-2 | box1 | 49820.52 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-four-up-04 | 1 | W-2 | box2 | 6476.67 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-four-up-04 | 1 | W-2 | box3 | 49820.52 | 3 Social security wages |  | FORMAT | empty |
| w2-four-up-04 | 1 | W-2 | box4 | 3088.87 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-four-up-04 | 1 | W-2 | box5 | 49820.52 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-four-up-04 | 1 | W-2 | box6 | 722.40 | 6 Medicare tax withheld |  | FORMAT | empty |
| w2-four-up-04 | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-01 | 1 | W-2 | box1 | 110536.77 |  |  | NOT_JSON | empty |
| w2-list-01 | 1 | W-2 | box2 | 17685.88 |  |  | NOT_JSON | empty |
| w2-list-01 | 1 | W-2 | box3 | 110536.77 |  |  | NOT_JSON | empty |
| w2-list-01 | 1 | W-2 | box4 | 6853.28 |  |  | NOT_JSON | empty |
| w2-list-01 | 1 | W-2 | box5 | 110536.77 |  |  | NOT_JSON | empty |
| w2-list-01 | 1 | W-2 | box6 | 1602.78 |  |  | NOT_JSON | empty |
| w2-list-03 | 1 | W-2 | box1 | 55974.49 |  |  | NOT_JSON | empty |
| w2-list-03 | 1 | W-2 | box2 | 3918.21 |  |  | NOT_JSON | empty |
| w2-list-03 | 1 | W-2 | box3 | 55974.49 |  |  | NOT_JSON | empty |
| w2-list-03 | 1 | W-2 | box4 | 3470.42 |  |  | NOT_JSON | empty |
| w2-list-03 | 1 | W-2 | box5 | 55974.49 |  |  | NOT_JSON | empty |
| w2-list-03 | 1 | W-2 | box6 | 811.63 |  |  | NOT_JSON | empty |
| w2-list-03 | 1 | W-2 | box11 | 2383.27 |  |  | NOT_JSON | empty |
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
| int-statement-03 | 1 | 1099-INT | box3 |  | 148.15 | 148.15 |  | extra |
| int-statement-03 | 1 | 1099-INT | box4 | 148.15 | 87.62 | 87.62 |  | wrong |
| div-grid-01 | 1 | 1099-DIV | box1a | 3468.79 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-01 | 1 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| div-grid-01 | 1 | 1099-DIV | box5 | 1077.50 | 0 | 0 |  | wrong |
| div-grid-01 | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| div-grid-01 | 1 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| div-grid-02 | 1 | 1099-DIV | box1a | 4631.01 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-02 | 1 | 1099-DIV | box1b | 168.84 | 1234.57 |  | NOT_IN_TEXT | empty |
| div-grid-02 | 1 | 1099-DIV | box4 | 113.87 | 1234.59 |  | NOT_IN_TEXT | empty |
| div-grid-02 | 1 | 1099-DIV | box7 | 285.30 | 1234.61 |  | NOT_IN_TEXT | empty |
| div-statement-01 | 1 | 1099-DIV | box2a |  | 0 | 0 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box5 |  | 0 | 0 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| div-statement-02 | 1 | 1099-DIV | box4 |  | 0.00 | 0.00 |  | extra |
| div-statement-02 | 1 | 1099-DIV | box5 |  | 0.00 | 0.00 |  | extra |
| div-statement-02 | 1 | 1099-DIV | box12 |  | 0.00 | 0.00 |  | extra |
| div-statement-03 | 1 | 1099-DIV | box2a |  | 0 | 0 |  | extra |
| div-statement-03 | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| consolidated-01 | 1 | 1099-INT | box3 |  | 112.45 | 112.45 |  | extra |
| consolidated-01 | 1 | 1099-INT | box8 |  | 0 | 0 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| consolidated-02 | 1 | 1099-INT | box4 |  | 57.15 | 57.15 |  | extra |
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
| w2-grid-02-photo | 1 | W-2 | box1 | 87908.29 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box2 | 16702.58 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box3 | 92996.59 | 3 Social security wages |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box4 | 5765.79 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box5 | 92996.59 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box6 | 1348.45 | 6 Medicare tax withheld |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box10 | 1460.46 | 10 Dependent care benefits |  | FORMAT | empty |
| w2-grid-02-photo | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03-photo | 1 | W-2 | box1 | 47326.71 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-grid-03-photo | 1 | W-2 | box2 | 8518.81 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-grid-03-photo | 1 | W-2 | box3 | 47326.71 | 3 Social security wages |  | FORMAT | empty |
| w2-grid-03-photo | 1 | W-2 | box4 | 2934.26 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-grid-03-photo | 1 | W-2 | box5 | 47326.71 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-grid-03-photo | 1 | W-2 | box6 | 686.24 | 6 Medicare tax withheld |  | FORMAT | empty |
| w2-grid-03-photo | 1 | W-2 | box11 | 3911.54 | 11 Nonqualified plans |  | FORMAT | empty |
| w2-grid-04-scan | 1 | W-2 | box1 | 107780.17 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-grid-04-scan | 1 | W-2 | box2 | 7544.61 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-grid-04-scan | 1 | W-2 | box3 | 107780.17 | 3 Social security wages |  | FORMAT | empty |
| w2-grid-04-scan | 1 | W-2 | box4 | 6682.37 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-grid-04-scan | 1 | W-2 | box5 | 107780.17 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-grid-04-scan | 1 | W-2 | box6 | 1562.81 | 6 Medicare tax withheld |  | FORMAT | empty |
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
| w2-list-02-photo | 1 | W-2 | box1 | 76369.92 |  |  | NOT_JSON | empty |
| w2-list-02-photo | 1 | W-2 | box2 | 8400.69 |  |  | NOT_JSON | empty |
| w2-list-02-photo | 1 | W-2 | box3 | 76369.92 |  |  | NOT_JSON | empty |
| w2-list-02-photo | 1 | W-2 | box4 | 4734.94 |  |  | NOT_JSON | empty |
| w2-list-02-photo | 1 | W-2 | box5 | 76369.92 |  |  | NOT_JSON | empty |
| w2-list-02-photo | 1 | W-2 | box6 | 1107.36 |  |  | NOT_JSON | empty |
| w2-list-02-photo | 1 | W-2 | box10 | 3038.81 |  |  | NOT_JSON | empty |
| w2-list-03-scan | 1 | W-2 | box1 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box3 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box5 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-04-folded-photo | 1 | W-2 | box1 | 52324.36 | 1 Wages, tips, other compensation |  | FORMAT | empty |
| w2-list-04-folded-photo | 1 | W-2 | box2 | 10464.87 | 2 Federal income tax withheld |  | FORMAT | empty |
| w2-list-04-folded-photo | 1 | W-2 | box3 | 52324.36 | 3 Social security wages |  | FORMAT | empty |
| w2-list-04-folded-photo | 1 | W-2 | box4 | 3244.11 | 4 Social security tax withheld |  | FORMAT | empty |
| w2-list-04-folded-photo | 1 | W-2 | box5 | 52324.36 | 5 Medicare wages and tips |  | FORMAT | empty |
| w2-list-04-folded-photo | 1 | W-2 | box6 | 758.70 | 6 Medicare tax withheld |  | FORMAT | empty |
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
| int-statement-01-photo | 1 | 1099-INT | box4 |  | 0.00 | 0.00 |  | extra |
| int-statement-02-scan | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| int-statement-02-scan | 1 | 1099-INT | box8 |  | 0 | 0 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box3 |  | 148.15 | 148.15 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box4 | 148.15 | 87.6 |  | NOT_IN_TEXT | empty |
| int-statement-03-photo | 1 | 1099-INT | box8 |  | 0 | 0 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box1a | 3468.79 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-01-folded-photo | 1 | 1099-DIV | box2a | 803.55 | 1077.50 | 1077.50 |  | wrong |
| div-grid-01-folded-photo | 1 | 1099-DIV | box4 |  | 00000 | 00000 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box5 | 1077.50 | 00000 | 00000 |  | wrong |
| div-grid-01-folded-photo | 1 | 1099-DIV | box7 |  | 00000 | 00000 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box12 |  | 00000 | 00000 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box1a | 4631.01 | 1234.56 |  | NOT_IN_TEXT | empty |
| div-grid-02-photo | 1 | 1099-DIV | box2a |  | 3232 | 3232 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box4 | 113.87 | 00-0000046 |  | FORMAT | empty |
| div-grid-02-photo | 1 | 1099-DIV | box5 |  | 285.30 | 285.30 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box7 | 285.30 | 138.93 | 138.93 |  | wrong |
| div-grid-02-photo | 1 | 1099-DIV | box12 |  | 11 | 11 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box2a |  | 0 | 0 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box5 |  | 0 | 0 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box4 |  | 0.00 | 0.00 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box5 |  | 0.00 | 0.00 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box7 | 468.40 | 468.40 |  | NOT_IN_TEXT | empty |
| div-statement-02-scan | 1 | 1099-DIV | box12 |  | 0.00 | 0.00 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box1a | 776.24 | 776.20 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box2a |  | 23.29 | 23.29 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box4 | 209.68 | 209.68 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box5 | 922.74 | 922.70 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box7 |  | 23.29 | 23.29 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box12 | 1863.46 | 23.29 | 23.29 |  | wrong |

## Boxes not correct after the guard, option B

| document | page | form | box | truth | proposed | kept | reason | outcome |
|---|---|---|---|---|---|---|---|---|
| w2-grid-01-folded-photo | 1 | W-2 | box5 | 82965.02 | 1202.99 | 1202.99 |  | wrong |
| w2-grid-01-folded-photo | 1 | W-2 | box6 | 1202.99 | 130 |  | NOT_IN_TEXT | empty |
| w2-grid-02-photo | 1 | W-2 | box5 | 92996.59 | 1348.45 | 1348.45 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box6 | 1348.45 | 1460.46 | 1460.46 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box10 | 1460.46 | 1408.46 |  | NOT_IN_TEXT | empty |
| w2-grid-02-photo | 1 | W-2 | box11 |  | 7995.95 | 7995.95 |  | extra |
| w2-grid-02-photo | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03-photo | 1 | W-2 | box11 | 3911.54 | 11 Nonqualified plans |  | FORMAT | empty |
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
| w2-list-04-folded-photo | 1 | W-2 | box3 | 52324.36 | 3244.11 | 3244.11 |  | wrong |
| w2-list-04-folded-photo | 1 | W-2 | box12 DD | 9539.84 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 J | 5856.47 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 BB | 4703.07 |  |  |  | empty |
| int-grid-01-photo | 1 | 1099-INT | box4 |  | 1541.28 | 1541.28 |  | extra |
| int-grid-01-photo | 1 | 1099-INT | box8 | 1541.28 | 91.46 | 91.46 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-grid-02-scan | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box8 | 512.68 | 8 | 8 |  | wrong |
| int-statement-02-scan | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| int-statement-02-scan | 1 | 1099-INT | box8 |  | 0 | 0 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box4 |  | 104.06 | 104.06 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box7 |  | 0 | 0 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box2a |  | 4631.01 | 4631.01 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box12 |  | 138.93 | 138.93 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box12 | 377.03 | 12 Exempt-interest dividends |  | FORMAT | empty |
| div-statement-02-scan | 1 | 1099-DIV | box4 |  | 0 | 0 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box5 |  | 0 | 0 |  | extra |
| div-statement-02-scan | 1 | 1099-DIV | box7 | 468.40 | 468.40 |  | NOT_IN_TEXT | empty |
| div-statement-02-scan | 1 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box1a | 776.24 | 776.24 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box2a |  | 210.31 | 210.31 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box4 | 209.68 | 209.68 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box5 | 922.74 | 922.74 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box7 |  | 23.29 | 23.29 |  | extra |

