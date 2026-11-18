// @ts-check
/**
 * Sentences that the newLaw (and credit and rounding) worksheets rely on, quoted from the IRS
 * documents in tests/sources/SOURCES.md, with the source id and the PDF page. Each quote was
 * checked against the text extracted from the committed file (whitespace, line-break hyphens and
 * curly quotes normalised). "2025 text" marks a sentence from the 2025 instructions that the
 * unpublished 2026 instructions are expected to repeat with 2026 dates (DRAFT-BASED).
 */
export const Q = {
  senior: [
    ['I1040-2025', 110, 'The maximum amount of the enhanced deduction for seniors is $6,000 per person. If you are married filing jointly, and both you and your spouse were born before January 2, 1961, and you both have a valid SSN, the maximum amount of the enhanced deduction for seniors is $12,000.', '2025 text; for 2026 the birth date is "before January 2, 1962" (F1040-2026-DFT line 12d, SCH1A-2026-DFT line 42a)'],
    ['I1040-2025', 110, 'The $6,000 per person amount is reduced if your MAGI is more than the amount shown next for your filing status. • Married filing jointly—$150,000. • Single, Head of household, or Qualifying surviving spouse—$75,000.', '2025 text'],
    ['SCH1A-2026-DFT', 4, 'Subtract line 38 from line 37. If zero or less, enter $6,000 on line 41', '2026 draft form, Part V'],
    ['SCH1A-2026-DFT', 4, 'Multiply line 39 by 6% (0.06)', '2026 draft form, Part V'],
    ['SCH1A-2026-DFT', 4, 'Subtract line 40 from $6,000. If zero or less, enter -0-', '2026 draft form, Part V'],
    ['SCH1A-2026-DFT', 4, 'If you have a valid social security number (see instructions) and were born before January 2, 1962, enter the amount from line 41', '2026 draft form, line 42a'],
    ['SCH1A-2026-DFT', 4, 'If you are married filing jointly, your spouse has a valid social security number (see instructions), and your spouse was born before January 2, 1962, enter the amount from line 41', '2026 draft form, line 42b'],
  ],
  tips: [
    ['SCH1A-2026-DFT', 2, 'Fill out Part II only if you received qualified tips. These tips must have been received in an occupation listed at www.irs.gov/TippedOccupations. You and/or your spouse who received qualified tips must have a valid social security number to claim the deduction. If married, you must file jointly to claim this deduction.', '2026 draft form, Part II'],
    ['SCH1A-2026-DFT', 2, 'Qualified tips included in Form W-2, box 12, code “TP”', '2026 draft form, line 4 column (iii)'],
    ['SCH1A-2026-DFT', 2, 'Enter the smaller of the amount on line 8 or $25,000', '2026 draft form, line 9'],
    ['SCH1A-2026-DFT', 2, 'Divide line 12 by $1,000. If the resulting number isn’t a whole number, decrease the result to the next lower whole number.', '2026 draft form, line 13'],
    ['IW2W3-2026', 23, 'Code TP—Total amount of cash tips reported to the employer.', 'final 2026 General Instructions for Forms W-2 and W-3'],
    ['IW2W3-2026', 23, 'You must also list an occupation code in box 14b—Treasury Tipped Occupation Code(s).', 'final 2026 General Instructions for Forms W-2 and W-3'],
    ['IW2W3-2026', 24, 'If any tips were received in a nonqualifying occupation, then “000” must be input as one of the occupation code(s).', 'final 2026 General Instructions for Forms W-2 and W-3, Box 14b'],
    ['I1040-2025', 101, 'You can’t deduct more than $25,000 of qualified tips, regardless of your filing status.', '2025 text'],
    ['I1040-2025', 101, 'The deduction amount (after applying the $25,000 deduction limit) is reduced if your MAGI is more than the amount shown next for your filing status. • Married filing jointly—$300,000. • Single, Head of household, or Qualifying surviving spouse—$150,000.', '2025 text'],
    ['I1040-2025', 103, 'Beverage and food service: bartenders (101); wait staff (102); chefs and cooks (105); dishwashers (108); host staff, restaurant, lounge, and coffee shop (109); and bakers (110).', '2025 text: Treasury Tipped Occupation Codes named in the instructions'],
  ],
  overtime: [
    ['SCH1A-2026-DFT', 3, 'Fill out Part III only if you received qualified overtime compensation.', '2026 draft form, Part III'],
    ['SCH1A-2026-DFT', 3, 'Qualified overtime compensation included in Form W-2, box 12, code “TT”', '2026 draft form, line 16 column (iii)'],
    ['SCH1A-2026-DFT', 3, 'Enter the smaller of the amount on line 20 or $12,500 ($25,000 if married filing jointly)', '2026 draft form, line 21'],
    ['SCH1A-2026-DFT', 3, 'Divide line 24 by $1,000. If the resulting number isn’t a whole number, decrease the result to the next lower whole number.', '2026 draft form, line 25'],
    ['IW2W3-2026', 23, 'Qualified overtime is compensation that is paid to an individual required under section 7 of the Fair Labor Standards Act (FLSA) of 1938 that is more than the regular rate at which the individual is employed. For example, only the “half” portion of “time-and-a-half” compensation would be reported using code TT.', 'final 2026 General Instructions for Forms W-2 and W-3, Code TT'],
    ['I1040-2025', 106, 'You can’t deduct more than $12,500 ($25,000 if married filing jointly) of qualified overtime compensation. If you are married and filing a joint return, and both you and your spouse have qualified overtime compensation, the $25,000 maximum amount of deduction limit applies to your combined overtime compensation. It is not a per spouse limit.', '2025 text'],
    ['I1040-2025', 106, 'Qualified overtime compensation doesn’t include any amount you receive as a qualified tip.', '2025 text'],
  ],
  credits: [
    ['RP-2025-32', 14, 'For taxable years beginning in 2026, the maximum amount of the credit allowed under § 24(a) is $2,200.', 'final Rev. Proc., sec. 3.05(1)'],
    ['RP-2025-32', 14, 'For taxable years beginning in 2026, the amount used in § 24(d)(1)(A) to determine the amount of the credit under § 24 that may be refundable is $1,700.', 'final Rev. Proc., sec. 3.05(2)'],
    ['SCH8812-2026', 2, 'Next. On line 16b, is the amount $5,100 or more? No. If you are a bona fide resident of Puerto Rico, go to line 21. Otherwise, skip Part II-B and enter the smaller of line 17 or line 20 on line 27. Yes. If line 20 is equal to or more than line 17, skip Part II-B and enter the amount from line 17 on line 27. Otherwise, go to line 21.', 'final 2026 form, between Part II-A and Part II-B'],
    ['SCH3A-2026-DFT', 2, 'Are you or your spouse a U.S. citizen, U.S. national, or qualified alien? See instructions. Yes. Enter -0- here and on Form 1040, 1040-SR, or 1040-NR, line 32b.', '2026 draft form, Part II line 8'],
  ],
  dependent: [
    ['RP-2025-32', 18, 'For taxable years beginning in 2026, the standard deduction amount under § 63(c)(5) for an individual who may be claimed as a dependent by another taxpayer cannot exceed the greater of (1) $1,350, or (2) the sum of $450 and the individual\'s earned income.', 'final Rev. Proc., sec. 3.14(2)'],
  ],
  kiddie: [
    ['I1040-2025', 36, 'You must file Form 8615 if you meet all of the following conditions. 1. You had more than $2,700 of unearned income (such as taxable interest, ordinary dividends, or capital gains (including capital gain distributions)).', '2025 text'],
    ['RP-2025-32', 12, 'For taxable years beginning in 2026, the amount in § 1(g)(4)(A)(ii)(I), which is used to reduce the net unearned income reported on the child\'s return that is subject to the "kiddie tax," is $1,350.', 'final Rev. Proc., sec. 3.02'],
  ],
  addl: [
    ['RP-2025-32', 18, 'For taxable years beginning in 2026, the additional standard deduction amount under § 63(f) for the aged or the blind is $1,650. The additional standard deduction amount is increased to $2,050 if the individual is also unmarried and not a surviving spouse.', 'final Rev. Proc., sec. 3.14(3)'],
  ],
  rounding: [
    ['I1040-2025', 23, 'You can round off cents to whole dollars on your return and schedules. If you do round to whole dollars, you must round all amounts. To round, drop amounts under 50 cents and increase amounts from 50 to 99 cents to the next dollar. For example, $1.39 becomes $1 and $2.50 becomes $3. If you have to add two or more amounts to figure the amount to enter on a line, include cents when adding the amounts and round off only the total.', '2025 text (2026 wording unverified, D-97)'],
    ['PUB1040-2026-DFT', 2, 'Example. A married couple is filing a joint return. Their taxable income on Form 1040, line 15, is $25,300. First, they find the $25,300–25,350 taxable income line. Next, they find the column for married filing jointly and read down the column. The amount shown where the taxable income line and filing status column meet is $2,543.', 'draft 2026 Tax Table, Sample Table (printed p.2 = PDF p.3)'],
  ],
};
