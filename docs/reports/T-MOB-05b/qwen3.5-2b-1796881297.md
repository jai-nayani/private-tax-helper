# T-MOB-05b: G-RT measurement, qwen3.5-2b

Device iPhone17,2, iOS 27.2.1. Prompt v3. Set SHA-256 `7e391403a524af03cc04cf564d5d881f0ddb9bb9efd19f11108062709ce37432`. Started 2026-12-10T05:41:37Z.

Finished: yes. Limit: none, every item. Error: none.

Load: qwen3.5-2b, GPU, 2269.0 ms, 1,883,101,120 file bytes, memory available before 3,525,949,720 and after 2,627,056,216 bytes.

Thermal states seen: fair, serious. Lowest memory available before a request: 2,571,694,320 bytes. Highest footprint peak: 995,282,752 bytes.

## Criteria: option A (text only)

| # | Criterion | Measured | Target | Status |
|---|---|---|---|---|
| 1 | Size | 1,214,873,856 bytes | at most 1,000,000,000 bytes | not met |
| 2 | Survives | finished yes; 30 of 30 explanations; 48 of 48 pages | a full run: every explanation and every page answered, with the model loaded | met |
| 3 | Reads | correct 59.4% (152 of 256 printed boxes); wrong or extra 12.1% (15 wrong, 16 extra) | correct at least 95%; wrong or extra at most 1% | not met (before the reading guard's keep rule: correct 61.3%, wrong or extra 13.3%) |
| 4 | Speed | documents: 46, max 14.1 s (first 10.5 s, median 6.8 s, 95th 13.7 s); first word max 2.6 s; whole explanation max 11.3 s | a document at most 20 s; a first word at most 5 s; a whole explanation at most 15 s | met |
| 5 | Explains | 30 of 30 pass the guard | at least 27 pass, and no explanation misdescribes the calculation | met (the architect reads every explanation for misdescription; see the report) |

Reads, after the guard: printed 256, correct 152, wrong 15, empty 89, extra 16. Before the guard: correct 157, wrong 18, empty 81, extra 16.
Option A on the pages option B reads, after the guard: printed 122, correct 68, wrong 10, extra 8.
By kind pdf: printed 134, correct 84, wrong 5, empty 45, extra 8.
By kind folded-photo: printed 24, correct 15, wrong 2, empty 7, extra 1.
By kind photo: printed 51, correct 15, wrong 8, empty 28, extra 5.
By kind scan: printed 47, correct 38, wrong 0, empty 9, extra 2.
By form W-2: printed 182, correct 99, wrong 5, empty 78, extra 3.
By form 1099-INT: printed 26, correct 20, wrong 6, empty 0, extra 11.
By form 1099-DIV: printed 48, correct 33, wrong 4, empty 11, extra 2.

## Criteria: option B (text with the page picture)

| # | Criterion | Measured | Target | Status |
|---|---|---|---|---|
| 1 | Size | 1,883,101,120 bytes | at most 1,000,000,000 bytes | not met |
| 2 | Survives | finished yes; 30 of 30 explanations; 22 of 22 pages | a full run: every explanation and every page answered, with the model loaded | met |
| 3 | Reads | correct 58.2% (71 of 122 printed boxes); wrong or extra 9.0% (1 wrong, 10 extra) | correct at least 95%; wrong or extra at most 1% | not met (before the reading guard's keep rule: correct 63.9%, wrong or extra 9.8%) |
| 4 | Speed | documents: 22, max 21.6 s (first 15.6 s, median 15.6 s, 95th 21.4 s); first word max 2.6 s; whole explanation max 11.3 s | a document at most 20 s; a first word at most 5 s; a whole explanation at most 15 s | not met |
| 5 | Explains | 30 of 30 pass the guard | at least 27 pass, and no explanation misdescribes the calculation | met (the architect reads every explanation for misdescription; see the report) |

Reads, after the guard: printed 122, correct 71, wrong 1, empty 50, extra 10. Before the guard: correct 78, wrong 2, empty 42, extra 10.
By kind folded-photo: printed 24, correct 14, wrong 0, empty 10, extra 0.
By kind photo: printed 51, correct 26, wrong 1, empty 24, extra 5.
By kind scan: printed 47, correct 31, wrong 0, empty 16, extra 5.
By form W-2: printed 91, correct 52, wrong 1, empty 38, extra 5.
By form 1099-INT: printed 11, correct 11, wrong 0, empty 0, extra 5.
By form 1099-DIV: printed 20, correct 8, wrong 0, empty 12, extra 0.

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

Model text: Tax year 2026 for a single filer with total income of $75,220, consisting of $74,395 in wages and $825 in ordinary dividends, results in adjusted gross income of $75,220 and total deductions of $16,100. Taxable income is $59,120, which is the adjusted gross income minus total deductions. Tax on taxable income is $7,672, calculated using 2026 tax rules. Total tax is $7,672, the same as tax on taxable income. Total payments are $14,879, which is federal income tax withheld. The refund is $7,207, calculated as total payments minus total tax.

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

Model text: Tax year 2026 for a single filer with total income of $130,637 from wages results in an adjusted gross income of $130,637, total deductions of $16,100, taxable income of $114,537, a tax of $20,087, total tax of $20,087, total payments of $2,612, and an amount owed of $17,475.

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

Model text: Tax year 2026, filing status single. Total income is $48,339, consisting of wages of $44,886 and taxable interest of $3,453. Adjusted gross income is $48,339, the same as total income. Total deductions are $24,150, which includes the standard deduction of $18,150 and the senior deduction of $6,000. Taxable income is $24,189, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $2,653, calculated using 2026 tax rules. Total tax is $2,653, the same as tax on taxable income. Total payments are $8,977, which is federal income tax withheld. The refund is $6,324, calculated by subtracting total tax from total payments.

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

Model text: Tax year 2026 for a single filer with total income of $113,457, composed of $108,542 in wages, $3,632 in taxable interest, and $1,283 in ordinary dividends, results in adjusted gross income of $113,457. Total deductions amount to $16,100, which is the standard deduction, leaving taxable income at $97,357. Tax on this taxable income is $16,052, calculated using 2026 rules that apply to qualified dividends. The total tax liability is $16,052, which equals the tax on taxable income. Total payments equal $2,170, representing federal income tax withheld. The amount owed is $13,882, found by subtracting total payments from total tax.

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

Model text: Tax year 2026, filing status single, total income is $77,653 from wages. Adjusted gross income is $77,653, which is the same as total income. Total deductions are $16,100, which is the standard deduction. Taxable income is $61,553, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $8,259, calculated from taxable income using 2026 rules. Total tax is $8,259, the same as tax on taxable income. Total payments are $15,530, which is federal income tax withheld. The refund is $7,271, calculated by subtracting total tax from total payments.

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

Model text: Tax year 2026, filing status single, total income is $55,179 from wages. Adjusted gross income is $55,179, the same as total income. Total deductions are $24,150, which includes the standard deduction of $18,150 and the senior deduction of $6,000. Taxable income is $31,029, found by subtracting total deductions from adjusted gross income. Tax on taxable income is $3,475, calculated using 2026 tax rules. Total tax is $3,475, the same as tax on taxable income. Total payments are $1,103, which is federal income tax withheld. The amount owed is $2,372, calculated by subtracting total payments from total tax.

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

Model text: Tax year 2026 for a single filer with total income of $67,795, consisting of $63,612 in wages and $4,183 in ordinary dividends, results in adjusted gross income of $67,795 and total deductions of $16,100. Taxable income is $51,695, which yields a tax of $6,062. The total tax is $6,062, and total payments are $12,722, leaving a refund of $6,660.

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

Model text: Tax year 2026 for a single filer with total income of $151,595, where wages are $149,653 and taxable interest is $1,942, results in an adjusted gross income of $151,595 and total deductions of $16,100. Taxable income is calculated as $135,495 by subtracting total deductions from adjusted gross income. The tax on this taxable income is $25,117, which equals the total tax. Total payments of $2,993 are federal income tax withheld, leaving an amount owed of $22,124.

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

Model text: Tax year 2026, filing status single. Total income is $28,553, made up of wages of $26,447 and taxable interest of $2,106. Adjusted gross income is $28,553, the same as total income. Total deductions are $24,150, consisting of the standard deduction of $18,150 and the senior deduction of $6,000. Taxable income is $4,403, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $443, calculated using 2026 tax rules. Total tax is $443, which is the same as tax on taxable income. Total payments are $5,289, representing federal income tax withheld. The refund is $4,846, calculated by subtracting total tax from total payments.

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

Model text: Tax year 2026 for a single filer with total income of $171,999, consisting of $166,845 in wages and $5,154 in ordinary dividends, results in adjusted gross income of $171,999 and total deductions of $16,100. Taxable income is calculated as $155,899 by subtracting total deductions from adjusted gross income. Using 2026 tax rules, tax on this taxable income is $29,566, which is the same as the tax on taxable income. Total tax is $29,566, and total payments are $3,336, leaving an amount owed of $26,230.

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

Model text: Tax year 2026, filing status married filing jointly with three children counted for the child tax credit. Total income is $128,875 from wages, and adjusted gross income is also $128,875. Total deductions are $32,200, which is the standard deduction. Taxable income is $96,675, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $11,105, determined by the 2026 tax rules. Total tax is $4,505, found by subtracting the child tax credit and credit for other dependents of $6,600 from the tax on taxable income. Total payments are $25,774, which is federal income tax withheld. The refund is $21,269, calculated by subtracting total tax from total payments.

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

Model text: Tax year 2026, filing status married filing jointly with two children counted for the child tax credit. Total income is $33,851 from wages, and adjusted gross income is also $33,851. Total deductions are $32,200, which is the standard deduction. Taxable income is $1,651, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $166, calculated from taxable income using 2026 tax rules. Total tax is $0, because the tax on taxable income of $166 is exactly equal to the sum of the child tax credit and credit for other dependents of $166. Total payments are $4,077, which is the federal income tax withheld of $677 plus the refundable child tax credit of $3,400. The refund is $4,077, which is the total payments minus the total tax.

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

Model text: Tax year 2026, filing status married filing jointly with two children counted for the child tax credit. Total income is $145,915, consisting of wages of $140,403, taxable interest of $2,996, and ordinary dividends of $2,516. Of the ordinary dividends, $2,497 are qualified dividends. Adjusted gross income is $145,915, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $113,715, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $14,267, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $9,867, calculated by subtracting the child tax credit and credit for other dependents of $4,400 from the tax on taxable income. Total payments are $28,080, which is federal income tax withheld. The refund is $18,213, calculated by subtracting total tax from total payments.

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

Model text: Tax year 2026, filing status married filing jointly. Total income is $159,096, made up of wages of $158,002 and taxable interest of $1,094. Adjusted gross income is $159,096, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $126,896, found by subtracting total deductions from adjusted gross income. Tax on taxable income is $17,341, calculated using 2026 tax rules. Total tax is $17,341, the same as tax on taxable income. Total payments are $3,160, which is federal income tax withheld. The amount owed is $14,181, found by subtracting total payments from total tax.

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

Model text: Tax year 2026, filing status married filing jointly. Total income is $153,410 from wages. Adjusted gross income is $153,410. Total deductions are $32,200. Taxable income is $121,210. Tax on taxable income is $16,090. Total tax is $16,090. Total payments are $30,682. The refund is $14,592.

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

Model text: Tax year 2026, filing status married filing jointly with three children counted for the child tax credit. Total income is $128,580, consisting of wages from W-2 forms of $123,122 plus ordinary dividends of $5,458. Of the ordinary dividends, $1,411 are qualified dividends. Adjusted gross income is $128,580, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $96,380, calculated as adjusted gross income minus total deductions. Tax on taxable income is $10,901, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $4,301, calculated as tax on taxable income of $10,901 minus the child tax credit and credit for other dependents of $6,600. Total payments are $2,461, which is federal income tax withheld. The amount owed is $1,840, calculated as total tax minus total payments.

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

Model text: Tax year 2026, filing status married filing jointly with two children counted for the child tax credit. Total income is $116,706 from wages, which equals adjusted gross income. Total deductions are $32,200, the standard deduction. Taxable income is $84,506, found by subtracting total deductions from adjusted gross income. Tax on taxable income is $9,647, calculated using 2026 rules. Total tax is $5,247, obtained by subtracting the child tax credit and credit for other dependents of $4,400 from the tax on taxable income. Total payments are $23,341, the federal income tax withheld. The refund is $18,094, calculated by subtracting total tax from total payments.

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

Model text: Tax year 2026, filing status married filing jointly with three children counted for the child tax credit. Total income is $127,107, which is the same as adjusted gross income. Total deductions are $32,200, which is the standard deduction. Taxable income is $94,907, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $10,895, worked out from taxable income by the 2026 tax rules. Total tax is $4,295, calculated by subtracting the child tax credit and credit for other dependents of $6,600 from tax on taxable income. Total payments are $2,501, which is federal income tax withheld. The amount owed is $1,794, calculated by subtracting total payments from total tax.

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

Model text: Tax year 2026, filing status married filing jointly. Total income is $29,708, made up of wages of $26,840 and taxable interest of $2,718 plus ordinary dividends of $150. Of the ordinary dividends, $119 are qualified. Adjusted gross income is $29,708, the same as total income. Total deductions are $32,200, which is the standard deduction. Taxable income is $0, because total deductions are larger than adjusted gross income. Tax on taxable income is $0, worked out from taxable income and qualified dividends by the 2026 tax rules. Total tax is $0, the same as tax on taxable income. Total payments are $5,368, which is federal income tax withheld. The refund is $5,368, the same as total payments, because total payments are larger than total tax.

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

Model text: Tax year 2026, filing status married filing jointly with one child counted for the child tax credit. Total income is $114,286 from wages, which equals adjusted gross income. Total deductions are $32,200, the standard deduction. Taxable income is $82,086, found by subtracting total deductions from adjusted gross income. Tax on taxable income is $9,353, calculated using 2026 rules. Total tax is $7,153, found by subtracting the child tax credit and credit for other dependents of $2,200 from the tax on taxable income. Total payments are $2,285, the federal income tax withheld. The amount owed is $4,868, found by subtracting total payments from total tax.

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

Model text: Tax year 2026, filing status head of household with two children counted for the child tax credit. Total income is $78,841 from wages, adjusted gross income is $78,841, total deductions are $24,150, taxable income is $54,691, tax on taxable income is $6,207, total tax is $1,807, total payments are $15,768, and the refund is $13,961.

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

Model text: Tax year 2026, filing status head of household with one child counted for the child tax credit. Total income is $152,145, consisting of $150,913 in wages and $1,232 in ordinary dividends. Of the ordinary dividends, $118 are qualified. Adjusted gross income is $152,145, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $127,995, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $21,495, calculated from taxable income and qualified dividends. Total tax is $19,295, calculated by subtracting the child tax credit and credit for other dependents of $2,200 from the tax on taxable income. Total payments are $3,018, which is federal income tax withheld. The amount owed is $16,277, calculated by subtracting total payments from total tax.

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

Model text: Tax year 2026 with a head of household status and one child. Total income is $172,871, which includes wages of $171,618 and taxable interest of $1,253. Adjusted gross income is $172,871, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $148,721, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $26,480, calculated from taxable income using 2026 rules. Total tax is $24,280, calculated by subtracting the child tax credit and credit for other dependents of $2,200 from the tax on taxable income. Total payments are $34,323, which is federal income tax withheld. The refund is $10,043, calculated by subtracting total tax from total payments.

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

Model text: Tax year 2026 with a head of household status and two children. Total income is $59,486, which includes wages of $57,735 and taxable interest of $1,751. Adjusted gross income is $59,486, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $35,336, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $3,885, calculated from taxable income using 2026 rules. Total tax is $0, because the tax on taxable income of $3,885 is exactly equal to the child tax credit and credit for other dependents of $3,885. Total payments are $1,669, consisting of federal income tax withheld of $1,154 and the refundable child tax credit of $515. The refund is $1,669, which is the total payments minus total tax.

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

Model text: Tax year 2026 with a head of household status and two children. Total income is $104,419, consisting of $99,499 in wages and $4,920 in ordinary dividends. Of those ordinary dividends, $1,949 are qualified. Adjusted gross income is $104,419, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $80,269, found by subtracting total deductions from adjusted gross income. Tax on taxable income is $10,425, calculated using 2026 rules. Total tax is $6,025, obtained by subtracting the child tax credit and credit for other dependents of $4,400 from the tax on taxable income. Total payments are $19,899, which is federal income tax withheld. The refund is $13,874, found by subtracting total tax from total payments.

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

Model text: Tax year 2026, filing status head of household with one child counted for the child tax credit. Total income is $124,770 from wages, adjusted gross income is $124,770, total deductions are $24,150, taxable income is $100,620. Tax on taxable income is $15,037. Total tax is $12,837 after subtracting the child tax credit and credit for other dependents of $2,200. Total payments are $2,495. The amount owed is $10,342.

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

Model text: Tax year 2026, filing status head of household with three children counted for the child tax credit. Total income is $105,770 from wages, adjusted gross income is $105,770, total deductions are $24,150, taxable income is $81,620, tax on taxable income is $10,859, total tax is $4,259, total payments are $21,154, and the refund is $16,895.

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

Model text: Tax year 2026, filing status head of household with one child counted for the child tax credit. Total income is $120,550, consisting of wages of $115,299, taxable interest of $892, and ordinary dividends of $4,359. Of the ordinary dividends, $1,742 are qualified. Adjusted gross income is $120,550, the same as total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $96,400, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $13,991, calculated from taxable income and qualified dividends using 2026 rules. Total tax is $11,791, calculated by subtracting the child tax credit and credit for other dependents of $2,200 from the tax on taxable income. Total payments are $2,305, which is federal income tax withheld. The amount owed is $9,486, calculated by subtracting total payments from total tax.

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

Model text: Tax year 2026 with a head of household status and two children. Total income is $41,672, consisting of $39,834 in wages and $1,838 in taxable interest. Adjusted gross income is $41,672, which equals total income. Total deductions are $24,150, which is the standard deduction. Taxable income is $17,522, calculated by subtracting total deductions from adjusted gross income. Tax on taxable income is $1,753, calculated using 2026 rules. Total tax is $0, because the tax on taxable income of $1,753 is exactly offset by the child tax credit and credit for other dependents of $1,753. Total payments are $10,613, consisting of $7,966 in federal income tax withheld and $2,647 in the refundable child tax credit. The refund is $10,613, calculated by subtracting total tax from total payments.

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

Model text: Tax year 2026, filing status head of household with three children counted for the child tax credit. Total income is $75,823 from wages, adjusted gross income is $75,823, total deductions are $24,150, taxable income is $51,673, tax on taxable income is $5,847, total tax is $0 because the tax on taxable income of $5,847 is subtracted by the child tax credit and credit for other dependents of $5,847, total payments are $2,269 from federal income tax withheld of $1,516 plus the refundable child tax credit of $753, and the refund is $2,269 from total payments minus total tax.

## Boxes not correct after the guard, option A

| document | page | form | box | truth | proposed | kept | reason | outcome |
|---|---|---|---|---|---|---|---|---|
| w2-grid-01 | 1 | W-2 | box1 | 82965.02 |  |  | NOT_JSON | empty |
| w2-grid-01 | 1 | W-2 | box2 | 9126.15 |  |  | NOT_JSON | empty |
| w2-grid-01 | 1 | W-2 | box3 | 82965.02 |  |  | NOT_JSON | empty |
| w2-grid-01 | 1 | W-2 | box4 | 5143.83 |  |  | NOT_JSON | empty |
| w2-grid-01 | 1 | W-2 | box5 | 82965.02 |  |  | NOT_JSON | empty |
| w2-grid-01 | 1 | W-2 | box6 | 1202.99 |  |  | NOT_JSON | empty |
| w2-grid-02 | 1 | W-2 | box1 | 87908.29 |  |  | NOT_JSON | empty |
| w2-grid-02 | 1 | W-2 | box2 | 16702.58 |  |  | NOT_JSON | empty |
| w2-grid-02 | 1 | W-2 | box3 | 92996.59 |  |  | NOT_JSON | empty |
| w2-grid-02 | 1 | W-2 | box4 | 5765.79 |  |  | NOT_JSON | empty |
| w2-grid-02 | 1 | W-2 | box5 | 92996.59 |  |  | NOT_JSON | empty |
| w2-grid-02 | 1 | W-2 | box6 | 1348.45 |  |  | NOT_JSON | empty |
| w2-grid-02 | 1 | W-2 | box10 | 1460.46 |  |  | NOT_JSON | empty |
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
| w2-grid-04 | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01 | 1 | W-2 | box12 D | 1851.38 |  |  |  | empty |
| w2-four-up-01 | 1 | W-2 | box12 AA | 4056.92 |  |  |  | empty |
| w2-four-up-02 | 1 | W-2 | box11 |  | 782.40 | 782.40 |  | extra |
| w2-four-up-02 | 1 | W-2 | box12 E | 5278.47 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box1 | 23718.45 |  |  | NOT_JSON | empty |
| w2-four-up-03 | 1 | W-2 | box2 | 4506.51 |  |  | NOT_JSON | empty |
| w2-four-up-03 | 1 | W-2 | box3 | 31771.30 |  |  | NOT_JSON | empty |
| w2-four-up-03 | 1 | W-2 | box4 | 1969.82 |  |  | NOT_JSON | empty |
| w2-four-up-03 | 1 | W-2 | box5 | 31771.30 |  |  | NOT_JSON | empty |
| w2-four-up-03 | 1 | W-2 | box6 | 460.68 |  |  | NOT_JSON | empty |
| w2-four-up-03 | 1 | W-2 | box11 | 1989.01 |  |  | NOT_JSON | empty |
| w2-four-up-03 | 1 | W-2 | box12 E | 8052.85 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box12 DD | 3801.11 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box12 C | 2870.58 |  |  |  | empty |
| w2-four-up-04 | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-04 | 1 | W-2 | box12 DD | 9539.84 |  |  |  | empty |
| w2-list-04 | 1 | W-2 | box12 J | 5856.47 |  |  |  | empty |
| w2-list-04 | 1 | W-2 | box12 BB | 4703.07 |  |  |  | empty |
| int-grid-01 | 1 | 1099-INT | box1 | 3048.83 | 1541.28 | 1541.28 |  | wrong |
| int-grid-01 | 1 | 1099-INT | box3 | 1068.38 | 3048.83 | 3048.83 |  | wrong |
| int-grid-01 | 1 | 1099-INT | box4 |  | 1068.38 | 1068.38 |  | extra |
| int-grid-01 | 1 | 1099-INT | box8 | 1541.28 | 91.46 | 91.46 |  | wrong |
| int-grid-02 | 1 | 1099-INT | box3 |  | 38.86 | 38.86 |  | extra |
| int-grid-02 | 1 | 1099-INT | box8 |  | 89 | 89 |  | extra |
| int-statement-01 | 1 | 1099-INT | box3 |  | 0 | 0 |  | extra |
| int-statement-01 | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| div-grid-01 | 1 | 1099-DIV | box2a | 803.55 | 2621 | 2621 |  | wrong |
| div-grid-01 | 1 | 1099-DIV | box5 | 1077.50 | null |  | FORMAT | empty |
| div-grid-02 | 1 | 1099-DIV | box1a | 4631.01 | 1a Total ordinary dividends |  | FORMAT | empty |
| div-grid-02 | 1 | 1099-DIV | box1b | 168.84 | 1b Qualified dividends |  | FORMAT | empty |
| div-grid-02 | 1 | 1099-DIV | box4 | 113.87 | 4 Federal income tax withheld |  | FORMAT | empty |
| div-grid-02 | 1 | 1099-DIV | box7 | 285.30 | 7 Foreign tax paid |  | FORMAT | empty |
| consolidated-02 | 1 | 1099-INT | box3 |  | 0 | 0 |  | extra |
| consolidated-02 | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| w2-grid-01-folded-photo | 1 | W-2 | box5 | 82965.02 | 1202.99 | 1202.99 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box5 | 92996.59 | 1348.45 | 1348.45 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box6 | 1348.45 | 1460.46 | 1460.46 |  | wrong |
| w2-grid-02-photo | 1 | W-2 | box11 |  | 7995.95 | 7995.95 |  | extra |
| w2-grid-02-photo | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03-photo | 1 | W-2 | box1 | 47326.71 |  |  | NOT_JSON | empty |
| w2-grid-03-photo | 1 | W-2 | box2 | 8518.81 |  |  | NOT_JSON | empty |
| w2-grid-03-photo | 1 | W-2 | box3 | 47326.71 |  |  | NOT_JSON | empty |
| w2-grid-03-photo | 1 | W-2 | box4 | 2934.26 |  |  | NOT_JSON | empty |
| w2-grid-03-photo | 1 | W-2 | box5 | 47326.71 |  |  | NOT_JSON | empty |
| w2-grid-03-photo | 1 | W-2 | box6 | 686.24 |  |  | NOT_JSON | empty |
| w2-grid-03-photo | 1 | W-2 | box11 | 3911.54 |  |  | NOT_JSON | empty |
| w2-grid-04-scan | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01-scan | 1 | W-2 | box12 D | 1851.38 |  |  |  | empty |
| w2-four-up-01-scan | 1 | W-2 | box12 AA | 4056.92 |  |  |  | empty |
| w2-four-up-02-scan | 1 | W-2 | box11 |  | 782.40 | 782.40 |  | extra |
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
| w2-list-02-photo | 1 | W-2 | box2 | 8400.69 | 76369.92 | 76369.92 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box3 | 76369.92 | null |  | FORMAT | empty |
| w2-list-03-scan | 1 | W-2 | box1 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box3 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box5 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 DD | 9539.84 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 J | 5856.47 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 BB | 4703.07 |  |  |  | empty |
| int-grid-01-photo | 1 | 1099-INT | box1 | 3048.83 | 1 | 1 |  | wrong |
| int-grid-01-photo | 1 | 1099-INT | box3 | 1068.38 | 3048.83 | 3048.83 |  | wrong |
| int-grid-01-photo | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-grid-01-photo | 1 | 1099-INT | box8 | 1541.28 | 7501 | 7501 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box3 |  | 38.86 | 38.86 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box3 |  | 0 | 0 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box2a | 803.55 | 2621 | 2621 |  | wrong |
| div-grid-01-folded-photo | 1 | 1099-DIV | box5 | 1077.50 | null |  | FORMAT | empty |
| div-grid-01-folded-photo | 1 | 1099-DIV | box12 |  | 104.06 | 104.06 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box1a | 4631.01 | 168.84 | 168.84 |  | wrong |
| div-grid-02-photo | 1 | 1099-DIV | box1b | 168.84 | 113.87 | 113.87 |  | wrong |
| div-grid-02-photo | 1 | 1099-DIV | box2a |  | 3232 | 3232 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box4 | 113.87 | null |  | FORMAT | empty |
| div-statement-02-scan | 1 | 1099-DIV | box7 | 468.40 | 468.40 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box1a | 776.24 | 776.2 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box4 | 209.68 | 209.68 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box5 | 922.74 | 922.7 |  | NOT_IN_TEXT | empty |

## Boxes not correct after the guard, option B

| document | page | form | box | truth | proposed | kept | reason | outcome |
|---|---|---|---|---|---|---|---|---|
| w2-grid-02-photo | 1 | W-2 | box1 | 87908.29 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box2 | 16702.58 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box3 | 92996.59 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box4 | 5765.79 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box5 | 92996.59 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box6 | 1348.45 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box10 | 1460.46 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02-photo | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-04-scan | 1 | W-2 | box11 |  | 3810.59 | 3810.59 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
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
| w2-four-up-04-photo | 1 | W-2 | box6 | 722.40 | 3088.87 | 3088.87 |  | wrong |
| w2-four-up-04-photo | 1 | W-2 | box10 |  | 6869.25 | 6869.25 |  | extra |
| w2-four-up-04-photo | 1 | W-2 | box11 |  | 722.40 | 722.40 |  | extra |
| w2-four-up-04-photo | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-01-scan | 1 | W-2 | box2 | 17685.88 | 17685.8 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box1 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box3 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box5 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 DD | 9539.84 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 J | 5856.47 |  |  |  | empty |
| w2-list-04-folded-photo | 1 | W-2 | box12 BB | 4703.07 |  |  |  | empty |
| int-grid-01-photo | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| int-grid-02-scan | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-grid-02-scan | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box3 |  | 512.68 | 512.68 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box3 |  | 148.15 | 148.15 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box1a | 3468.79 |  |  | NOT_JSON | empty |
| div-grid-01-folded-photo | 1 | 1099-DIV | box1b | 356.57 |  |  | NOT_JSON | empty |
| div-grid-01-folded-photo | 1 | 1099-DIV | box2a | 803.55 |  |  | NOT_JSON | empty |
| div-grid-01-folded-photo | 1 | 1099-DIV | box5 | 1077.50 |  |  | NOT_JSON | empty |
| div-grid-02-photo | 1 | 1099-DIV | box1a | 4631.01 |  |  | NOT_JSON | empty |
| div-grid-02-photo | 1 | 1099-DIV | box1b | 168.84 |  |  | NOT_JSON | empty |
| div-grid-02-photo | 1 | 1099-DIV | box4 | 113.87 |  |  | NOT_JSON | empty |
| div-grid-02-photo | 1 | 1099-DIV | box7 | 285.30 |  |  | NOT_JSON | empty |
| div-statement-02-scan | 1 | 1099-DIV | box7 | 468.40 | 468.40 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box1a | 776.24 | 776.24 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box4 | 209.68 | 209.68 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box5 | 922.74 | 922.74 |  | NOT_IN_TEXT | empty |

