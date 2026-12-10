# T-MOB-05b: G-RT measurement, lfm2.5-1.2b-instruct

Device iPhone17,2, iOS 27.2.1. Prompt v3. Set SHA-256 `7e391403a524af03cc04cf564d5d881f0ddb9bb9efd19f11108062709ce37432`. Started 2026-12-10T05:13:24Z.

Finished: yes. Limit: none, every item. Error: none.

Load: lfm2.5-1.2b-instruct, GPU, 161.1 ms, 730,895,168 file bytes, memory available before 3,525,687,552 and after 3,424,663,088 bytes.

Thermal states seen: fair, nominal, serious. Lowest memory available before a request: 3,371,562,424 bytes. Highest footprint peak: 168,512,072 bytes.

## Criteria: option A (text only)

| # | Criterion | Measured | Target | Status |
|---|---|---|---|---|
| 1 | Size | 730,895,168 bytes | at most 1,000,000,000 bytes | met |
| 2 | Survives | finished yes; 30 of 30 explanations; 48 of 48 pages | a full run: every explanation and every page answered, with the model loaded | met |
| 3 | Reads | correct 49.2% (126 of 256 printed boxes); wrong or extra 39.5% (34 wrong, 67 extra) | correct at least 95%; wrong or extra at most 1% | not met (before the reading guard's keep rule: correct 51.2%, wrong or extra 61.3%) |
| 4 | Speed | documents: 46, max 6.3 s (first 3.7 s, median 3.0 s, 95th 6.1 s); first word max 0.8 s; whole explanation max 2.0 s | a document at most 20 s; a first word at most 5 s; a whole explanation at most 15 s | met |
| 5 | Explains | 25 of 30 pass the guard | at least 27 pass, and no explanation misdescribes the calculation | not met (the architect reads every explanation for misdescription; see the report) |

Reads, after the guard: printed 256, correct 126, wrong 34, empty 96, extra 67. Before the guard: correct 131, wrong 75, empty 50, extra 82.
By kind pdf: printed 134, correct 79, wrong 14, empty 41, extra 37.
By kind folded-photo: printed 24, correct 9, wrong 3, empty 12, extra 6.
By kind photo: printed 51, correct 18, wrong 12, empty 21, extra 12.
By kind scan: printed 47, correct 20, wrong 5, empty 22, extra 12.
By form W-2: printed 182, correct 92, wrong 19, empty 71, extra 26.
By form 1099-INT: printed 26, correct 11, wrong 8, empty 7, extra 19.
By form 1099-DIV: printed 48, correct 23, wrong 7, empty 18, extra 22.

## Explanations: 25 of 30 pass the guard

The architect reads each text against its facts for misdescription (criterion 5). The guard checks only the rules of D-81.

### e01: rejected: NUMBER_WORD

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

Model text: The final amount you owe in taxes is seven thousand seven hundred sixty-two dollars. This amount comes from the taxes you paid on your income and dividends, after accounting for all allowed deductions.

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

Model text: The final amount you owe is the tax you paid plus what you paid in taxes each month. The numbers show the total money you earned, how much you had to give after deductions, how much you actually paid, and what you still owe after all payments.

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

Model text: The final amount you owe in taxes is $2,653. The money you paid was $8,977, so you get back $6,324 as a refund.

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

Model text: The final amount you owe is $13,882. The process started with your total income, then added your wages and interest and dividends. After subtracting your expenses, you got a number that shows how much you owe in taxes. You then checked how much you paid and what was left, which matched the tax amount. Finally, you saw the total payment you made and the result came out the same.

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

Model text: The final amount you get after taxes comes from calculating the tax based on your income and deductions, then subtracting what you owe and what you paid in taxes. The result is a specific number that reflects all those steps.

### e06: rejected: NUMBER_WORD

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

Model text: The final amount you owe is two thousand seven hundred seventy-two dollars.

### e07: rejected: NUMBER_WORD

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

Model text: The final amount you owe in taxes is six thousand two hundred sixty dollars. This comes from the total income, the amount you paid in taxes, and the money you got back after paying taxes.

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

Model text: The final amount you owe is $22,124. This comes from calculating the tax based on your income and deductions, then subtracting what you paid in taxes and what you received from the government.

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

Model text: The final amount you owe is $443, which is the amount you pay in taxes. After that, you get back $4,846 as a refund.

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

Model text: The final amount you owe is $26,230. This comes from calculating the tax based on your income and deductions, then subtracting what you paid in taxes and what you received from the government.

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

Model text: The final amount you get after taxes comes from calculating your income, subtracting expenses, adding credits, and then figuring out what you owe and what you get back. The numbers add up to a specific total after all adjustments.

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

Model text: The final amount shown is the total money the person owes in taxes and gets back in refund. The numbers come from calculating what the person earned, what they had to pay, and what they got back after credits.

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

Model text: The final amount shown is the total money the person owes in taxes for the year. This includes all the income, deductions, and credits they used, and it comes out to a specific number after all calculations are done.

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

Model text: The final amount you owe is $14,181. This comes from calculating the tax based on your income and deductions, then subtracting what you paid in taxes and what you received from the government.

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

Model text: The final amount you get after taxes comes from calculating the tax based on your income and deductions, then subtracting it from your total payments. The result is a specific number that reflects what you owe after all deductions and what you receive back as a refund.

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

Model text: The final amount shown is the money the person owes in taxes after all the rules and amounts were considered.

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

Model text: The final amount you get after taxes comes from calculating your income, subtracting expenses, adding credits, and then figuring out what you owe and get back. The numbers add up to the total tax paid and the refund received.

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

Model text: The final amount shown is the money you owe in taxes after all the rules and deductions. The process starts with your total income, then subtracts your expenses and credits, and finally subtracts what you paid in taxes. The result is a specific number that reflects all those calculations.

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

Model text: The person paid no tax for the year. They had a lot of income and used many deductions, which covered their tax bill completely. They received the same amount back as they paid in taxes.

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

Model text: The final amount you owe is based on your income and deductions. First you get the total income, then subtract your standard deduction. After that you calculate how much you owe in taxes using the rules for 2026. Then you add back some credits for kids and other dependents, and finally subtract what you paid in taxes from what you owe to get the final number.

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

Model text: The final amount after taxes comes from calculating the total income, subtracting the standard deduction, then applying the tax rules. After accounting for deductions and credits, the person owes some money but gets back more through refunds. The final result is a number that shows what the person owed and what they received back.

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

Model text: The final amount shown is the money the person owes in taxes after all the rules and amounts were considered.

### e23: rejected: ADVICE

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

Model text: The final amount you get after taxes comes from calculating your income, subtracting your expenses and credits, then adding back what you owe in taxes. After all that, you receive the money you should have paid.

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

Model text: The final amount shown is the money the person owes or gets back after all the calculations. The steps show how income, deductions, and credits affect this total, ending with a specific number of dollars.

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

Model text: The final amount shown is the total money the person owes in taxes for the year. The person had a lot of income and used some deductions and credits. After all the calculations, the amount they need to pay comes out to be a specific number.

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

Model text: The final amount you owe is based on your income and deductions. You had a total income of a certain amount, subtracted your standard deduction, then calculated your tax based on the remaining income. After accounting for credits and other adjustments, you paid a specific figure which includes the tax you owed and what you paid in withholding.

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

Model text: The final amount you get after taxes comes from calculating your income, subtracting expenses, adding credits, and then figuring out what you owe and what you get back. The numbers add up to a specific total after all adjustments.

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

Model text: The final amount shown is the money the person owes in taxes after all the rules and amounts were considered.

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

Model text: The final amount shown is the total money the person owes or gets back after taxes and credits. The process starts with the total income, then subtracts the standard deduction, calculates tax based on that amount, applies credits, and ends with the net result after payments and refunds.

### e30: rejected: NUMBER_WORD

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

Model text: The final amount shown is the total money the person owes or gets back after taxes. The person had a total income of over sixty thousand dollars, had some deductions, and received credits for kids and other dependents. After all the calculations, the numbers balance out so the person pays nothing in tax and gets a refund.

## Boxes not correct after the guard, option A

| document | page | form | box | truth | proposed | kept | reason | outcome |
|---|---|---|---|---|---|---|---|---|
| w2-grid-01 | 1 | W-2 | box1 | 82965.02 | 82065.02 |  | NOT_IN_TEXT | empty |
| w2-grid-01 | 1 | W-2 | box2 | 9126.15 | 9216.15 |  | NOT_IN_TEXT | empty |
| w2-grid-01 | 1 | W-2 | box3 | 82965.02 | 82593.02 |  | NOT_IN_TEXT | empty |
| w2-grid-01 | 1 | W-2 | box5 | 82965.02 | 1202.99 | 1202.99 |  | wrong |
| w2-grid-01 | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-grid-01 | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
| w2-grid-02 | 1 | W-2 | box5 | 92996.59 | 1348.45 | 1348.45 |  | wrong |
| w2-grid-02 | 1 | W-2 | box6 | 1348.45 | 1498.45 |  | NOT_IN_TEXT | empty |
| w2-grid-02 | 1 | W-2 | box11 |  | 7995.95 | 7995.95 |  | extra |
| w2-grid-02 | 1 | W-2 | box12 BB | 7995.95 |  |  |  | empty |
| w2-grid-02 | 1 | W-2 | box12 E | 5088.30 |  |  |  | empty |
| w2-grid-03 | 1 | W-2 | box1 | 47326.71 | 47226.71 |  | NOT_IN_TEXT | empty |
| w2-grid-03 | 1 | W-2 | box3 | 47326.71 | 47327.27 |  | NOT_IN_TEXT | empty |
| w2-grid-03 | 1 | W-2 | box5 | 47326.71 | 31154 |  | NOT_IN_TEXT | empty |
| w2-grid-03 | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-grid-03 | 1 | W-2 | box11 | 3911.54 | 0 | 0 |  | wrong |
| w2-grid-04 | 1 | W-2 | box2 | 7544.61 | 75441.6 |  | NOT_IN_TEXT | empty |
| w2-grid-04 | 1 | W-2 | box5 | 107780.17 | 15762.81 |  | NOT_IN_TEXT | empty |
| w2-grid-04 | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-grid-04 | 1 | W-2 | box11 |  | 3810.59 | 3810.59 |  | extra |
| w2-grid-04 | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01 | 1 | W-2 | box5 | 111498.30 | 1616.73 | 1616.73 |  | wrong |
| w2-four-up-01 | 1 | W-2 | box6 | 1616.73 | 1851.38 | 1851.38 |  | wrong |
| w2-four-up-01 | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-four-up-01 | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
| w2-four-up-01 | 1 | W-2 | box12 D | 1851.38 |  |  |  | empty |
| w2-four-up-01 | 1 | W-2 | box12 AA | 4056.92 |  |  |  | empty |
| w2-four-up-02 | 1 | W-2 | box1 | 36444.84 | Wages, tips, other compensation |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box2 | 6924.52 | Federal income tax withheld |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box3 | 41723.31 | Social security wages |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box4 | 2586.85 | Social security tax withheld |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box5 | 41723.31 | Medicare wages and tips |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box6 | 604.99 | Medicare tax withheld |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box10 | 782.40 | Dependent care benefits |  | FORMAT | empty |
| w2-four-up-02 | 1 | W-2 | box12 E | 5278.47 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box3 | 31771.30 | 3801.11 | 3801.11 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box4 | 1969.82 | 4506.51 | 4506.51 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box5 | 31771.30 | 5771.30 |  | NOT_IN_TEXT | empty |
| w2-four-up-03 | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-four-up-03 | 1 | W-2 | box11 | 1989.01 | 15 | 15 |  | wrong |
| w2-four-up-03 | 1 | W-2 | box12 E | 8052.85 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box12 DD | 3801.11 |  |  |  | empty |
| w2-four-up-03 | 1 | W-2 | box12 C | 2870.58 |  |  |  | empty |
| w2-four-up-04 | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-four-up-04 | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
| w2-four-up-04 | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-01 | 1 | W-2 | box11 |  | 0 | 0 |  | extra |
| w2-list-04 | 1 | W-2 | box4 | 3244.11 | 32441.11 |  | NOT_IN_TEXT | empty |
| w2-list-04 | 1 | W-2 | box11 |  | 0 | 0 |  | extra |
| int-grid-01 | 1 | 1099-INT | box1 | 3048.83 | 10488.38 |  | NOT_IN_TEXT | empty |
| int-grid-01 | 1 | 1099-INT | box3 | 1068.38 | 7501 | 7501 |  | wrong |
| int-grid-01 | 1 | 1099-INT | box8 | 1541.28 | 91.46 | 91.46 |  | wrong |
| int-grid-02 | 1 | 1099-INT | box1 | 38.86 | 1 | 1 |  | wrong |
| int-grid-02 | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-grid-02 | 1 | 1099-INT | box4 | 13.10 | 4 | 4 |  | wrong |
| int-grid-02 | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-01 | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-01 | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-statement-02 | 1 | 1099-INT | box1 | 3353.78 | 13356.6 |  | NOT_IN_TEXT | empty |
| int-statement-02 | 1 | 1099-INT | box3 | 1867.68 | 11863.68 |  | NOT_IN_TEXT | empty |
| int-statement-03 | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-03 | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| div-grid-01 | 1 | 1099-DIV | box1a | 3468.79 | 3463.74 |  | NOT_IN_TEXT | empty |
| div-grid-01 | 1 | 1099-DIV | box4 |  | 104.06 | 104.06 |  | extra |
| div-grid-01 | 1 | 1099-DIV | box5 | 1077.50 | 1990.0 |  | NOT_IN_TEXT | empty |
| div-grid-01 | 1 | 1099-DIV | box7 |  | 7 | 7 |  | extra |
| div-grid-01 | 1 | 1099-DIV | box12 |  | 12 | 12 |  | extra |
| div-grid-02 | 1 | 1099-DIV | box1a | 4631.01 | 1361.01 |  | NOT_IN_TEXT | empty |
| div-grid-02 | 1 | 1099-DIV | box4 | 113.87 | 138.93 | 138.93 |  | wrong |
| div-grid-02 | 1 | 1099-DIV | box5 |  | 285.30 | 285.30 |  | extra |
| div-grid-02 | 1 | 1099-DIV | box7 | 285.30 | 132241 |  | NOT_IN_TEXT | empty |
| div-grid-02 | 1 | 1099-DIV | box12 |  | 12 | 12 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box4 |  | 377.03 | 377.03 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box5 |  | 160.12 | 160.12 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box7 |  | 377.03 | 377.03 |  | extra |
| div-statement-01 | 1 | 1099-DIV | box12 | 377.03 | 12 | 12 |  | wrong |
| div-statement-02 | 1 | 1099-DIV | box1a | 146.05 |  |  | NOT_JSON | empty |
| div-statement-02 | 1 | 1099-DIV | box1b | 127.78 |  |  | NOT_JSON | empty |
| div-statement-02 | 1 | 1099-DIV | box2a | 333.54 |  |  | NOT_JSON | empty |
| div-statement-02 | 1 | 1099-DIV | box7 | 468.40 |  |  | NOT_JSON | empty |
| div-statement-03 | 1 | 1099-DIV | box2a |  | 209.68 | 209.68 |  | extra |
| consolidated-01 | 1 | 1099-INT | box1 | 3748.35 | 3788.35 |  | NOT_IN_TEXT | empty |
| consolidated-01 | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| consolidated-01 | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box4 |  | 98.45 | 98.45 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box7 |  | 7 | 7 |  | extra |
| consolidated-01 | 2 | 1099-DIV | box12 |  | 12 | 12 |  | extra |
| consolidated-02 | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| consolidated-02 | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| consolidated-02 | 2 | 1099-DIV | box2a |  | 394.90 | 394.90 |  | extra |
| consolidated-02 | 2 | 1099-DIV | box4 | 394.90 | 389.00 |  | NOT_IN_TEXT | empty |
| consolidated-02 | 2 | 1099-DIV | box12 |  | 36.62 | 36.62 |  | extra |
| w2-grid-01-folded-photo | 1 | W-2 | box1 | 82965.02 | 81965.02 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box2 | 9126.15 | 92163.15 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box3 | 82965.02 | 81965.02 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box5 | 82965.02 | 12026.99 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box6 | 1202.99 | 12099.99 |  | NOT_IN_TEXT | empty |
| w2-grid-01-folded-photo | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-grid-01-folded-photo | 1 | W-2 | box11 |  | 0 | 0 |  | extra |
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
| w2-grid-04-scan | 1 | W-2 | box2 | 7544.61 | 75441.6 |  | NOT_IN_TEXT | empty |
| w2-grid-04-scan | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box11 |  | 0 | 0 |  | extra |
| w2-grid-04-scan | 1 | W-2 | box12 C | 3810.59 |  |  |  | empty |
| w2-four-up-01-scan | 1 | W-2 | box5 | 111498.30 | 1616.73 | 1616.73 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box6 | 1616.73 | 4056.92 | 4056.92 |  | wrong |
| w2-four-up-01-scan | 1 | W-2 | box10 |  | 1851.38 | 1851.38 |  | extra |
| w2-four-up-01-scan | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
| w2-four-up-01-scan | 1 | W-2 | box12 D | 1851.38 |  |  |  | empty |
| w2-four-up-01-scan | 1 | W-2 | box12 AA | 4056.92 |  |  |  | empty |
| w2-four-up-02-scan | 1 | W-2 | box1 | 36444.84 | Wages, tips, other compensation |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box2 | 6924.52 | Federal income tax withheld |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box3 | 41723.31 | Social security wages |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box4 | 2586.85 | Social security tax withheld |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box5 | 41723.31 | Medicare wages and tips |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box6 | 604.99 | Medicare tax withheld |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box10 | 782.40 | Dependent care benefits |  | FORMAT | empty |
| w2-four-up-02-scan | 1 | W-2 | box12 E | 5278.47 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box4 | 1969.82 | 4506.51 | 4506.51 |  | wrong |
| w2-four-up-03-photo | 1 | W-2 | box5 | 31771.30 | 5771.30 |  | NOT_IN_TEXT | empty |
| w2-four-up-03-photo | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-four-up-03-photo | 1 | W-2 | box11 | 1989.01 | 11 | 11 |  | wrong |
| w2-four-up-03-photo | 1 | W-2 | box12 E | 8052.85 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box12 DD | 3801.11 |  |  |  | empty |
| w2-four-up-03-photo | 1 | W-2 | box12 C | 2870.58 |  |  |  | empty |
| w2-four-up-04-photo | 1 | W-2 | box4 | 3088.87 | 4 | 4 |  | wrong |
| w2-four-up-04-photo | 1 | W-2 | box5 | 49820.52 | 5 | 5 |  | wrong |
| w2-four-up-04-photo | 1 | W-2 | box6 | 722.40 | 6 | 6 |  | wrong |
| w2-four-up-04-photo | 1 | W-2 | box10 |  | 10 | 10 |  | extra |
| w2-four-up-04-photo | 1 | W-2 | box11 |  | 11 | 11 |  | extra |
| w2-four-up-04-photo | 1 | W-2 | box12 J | 6869.25 |  |  |  | empty |
| w2-list-01-scan | 1 | W-2 | box2 | 17685.88 | 17685.8 |  | NOT_IN_TEXT | empty |
| w2-list-01-scan | 1 | W-2 | box11 |  | 0 | 0 |  | extra |
| w2-list-02-photo | 1 | W-2 | box1 | 76369.92 | 10304.69 |  | NOT_IN_TEXT | empty |
| w2-list-02-photo | 1 | W-2 | box2 | 8400.69 | 4078.63 |  | NOT_IN_TEXT | empty |
| w2-list-02-photo | 1 | W-2 | box3 | 76369.92 | 0 | 0 |  | wrong |
| w2-list-02-photo | 1 | W-2 | box4 | 4734.94 | 4736.63 |  | NOT_IN_TEXT | empty |
| w2-list-02-photo | 1 | W-2 | box5 | 76369.92 | 10340 |  | NOT_IN_TEXT | empty |
| w2-list-02-photo | 1 | W-2 | box6 | 1107.36 | 1077.36 |  | NOT_IN_TEXT | empty |
| w2-list-02-photo | 1 | W-2 | box11 |  | 0 | 0 |  | extra |
| w2-list-03-scan | 1 | W-2 | box1 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box3 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-03-scan | 1 | W-2 | box5 | 55974.49 | 55974.49 |  | NOT_IN_TEXT | empty |
| w2-list-04-folded-photo | 1 | W-2 | box1 | 52324.36 | 5232.4 |  | NOT_IN_TEXT | empty |
| w2-list-04-folded-photo | 1 | W-2 | box3 | 52324.36 | 0 | 0 |  | wrong |
| w2-list-04-folded-photo | 1 | W-2 | box4 | 3244.11 | 3224.11 |  | NOT_IN_TEXT | empty |
| w2-list-04-folded-photo | 1 | W-2 | box11 |  | 0 | 0 |  | extra |
| w2-list-04-folded-photo | 1 | W-2 | box12 DD | 9539.84 |  |  |  | empty |
| int-grid-01-photo | 1 | 1099-INT | box3 | 1068.38 | 3 |  | NOT_IN_TEXT | empty |
| int-grid-01-photo | 1 | 1099-INT | box4 |  | 5 | 5 |  | extra |
| int-grid-01-photo | 1 | 1099-INT | box8 | 1541.28 | 8 | 8 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box1 | 38.86 | 1 | 1 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-grid-02-scan | 1 | 1099-INT | box4 | 13.10 | 4 | 4 |  | wrong |
| int-grid-02-scan | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box4 |  | 4 | 4 |  | extra |
| int-statement-01-photo | 1 | 1099-INT | box8 | 512.68 | 8 | 8 |  | wrong |
| int-statement-02-scan | 1 | 1099-INT | box1 | 3353.78 | 33353.78 |  | NOT_IN_TEXT | empty |
| int-statement-02-scan | 1 | 1099-INT | box3 | 1867.68 | 18668.8 |  | NOT_IN_TEXT | empty |
| int-statement-02-scan | 1 | 1099-INT | box4 |  | 0 | 0 |  | extra |
| int-statement-02-scan | 1 | 1099-INT | box8 |  | 100.61 | 100.61 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box3 |  | 3 | 3 |  | extra |
| int-statement-03-photo | 1 | 1099-INT | box8 |  | 8 | 8 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box2a | 803.55 | 1250 | 1250 |  | wrong |
| div-grid-01-folded-photo | 1 | 1099-DIV | box4 |  | 2621 | 2621 |  | extra |
| div-grid-01-folded-photo | 1 | 1099-DIV | box5 | 1077.50 | 10775.5 |  | NOT_IN_TEXT | empty |
| div-grid-01-folded-photo | 1 | 1099-DIV | box12 |  | 0 | 0 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box1a | 4631.01 | 1461.01 |  | NOT_IN_TEXT | empty |
| div-grid-02-photo | 1 | 1099-DIV | box2a |  | 3232 | 3232 |  | extra |
| div-grid-02-photo | 1 | 1099-DIV | box4 | 113.87 | 4 | 4 |  | wrong |
| div-grid-02-photo | 1 | 1099-DIV | box7 | 285.30 | 7 | 7 |  | wrong |
| div-grid-02-photo | 1 | 1099-DIV | box12 |  | 12 | 12 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box4 |  | 377.03 | 377.03 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box5 |  | 160.12 | 160.12 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box7 |  | 7 | 7 |  | extra |
| div-statement-01-scan | 1 | 1099-DIV | box12 | 377.03 | 12 | 12 |  | wrong |
| div-statement-02-scan | 1 | 1099-DIV | box1a | 146.05 |  |  | NOT_JSON | empty |
| div-statement-02-scan | 1 | 1099-DIV | box1b | 127.78 |  |  | NOT_JSON | empty |
| div-statement-02-scan | 1 | 1099-DIV | box2a | 333.54 |  |  | NOT_JSON | empty |
| div-statement-02-scan | 1 | 1099-DIV | box7 | 468.40 |  |  | NOT_JSON | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box1a | 776.24 | 776.2łą |  | FORMAT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box4 | 209.68 | 209.68 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box5 | 922.74 | 922.7 |  | NOT_IN_TEXT | empty |
| div-statement-03-folded-photo | 1 | 1099-DIV | box7 |  | 7 | 7 |  | extra |
| div-statement-03-folded-photo | 1 | 1099-DIV | box12 | 1863.46 | 12 | 12 |  | wrong |

