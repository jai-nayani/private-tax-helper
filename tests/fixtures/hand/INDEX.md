# T-VER-01 hand-worked 2026 returns: index

72 fixtures. Every one is **DRAFT-BASED**: the 2026 Form 1040 is a draft (line ids), the 2026 Instructions for Form 1040 are not published (rounding text, standard deduction worksheet, earned income credit rules come from the 2025 final instructions), and the 2026 Tax Table and Tax Computation Worksheet are the draft Publication 1040 (D-98). Nothing here is VERIFIED. **0 VERIFIED, 72 DRAFT-BASED, 0 UNVERIFIED.** Each worksheet ends with the list of what is draft-based and which document settles it (the final Instructions for Form 1040 (2026), T-VER-09, and for Schedule 1-A the final 2026 Schedule 1-A and instructions).

Tags: **newLaw** on 22 fixtures; **scopePending** on 13 fixtures (tips and overtime codes TP and TT, and 1099-DIV box 2a).

Convention: whole-dollar filer (D-97). Every expected value is in integer cents in the JSON file; `node tests/fixtures/hand/check.mjs` validates the shape and recomputes the money identities and the tax with `tests/reference/tax2026`.

## Fixtures

| Id | Title | Rows | Status | Tags of note |
|---|---|---|---|---|
| [H01](H01.worksheet.md) | Single, taxable income $12,399, one dollar below the 10%/12% edge | A | DRAFT-BASED |  |
| [H02](H02.worksheet.md) | Single age 65 or older, taxable income $12,400, exactly at the 10%/12% edge | A,B | DRAFT-BASED | newLaw |
| [H03](H03.worksheet.md) | Single blind, taxable income $12,401, one dollar above the 10%/12% edge, tax equals withholding | A,B,F | DRAFT-BASED |  |
| [H04](H04.worksheet.md) | Single, taxable income $50,399, below the 12%/22% edge; wages plus interest with tax-exempt interest | A,C | DRAFT-BASED |  |
| [H05](H05.worksheet.md) | Single, taxable income $50,400, exactly at the 12%/22% edge; two W-2s for one person | A,F | DRAFT-BASED |  |
| [H06](H06.worksheet.md) | Single, taxable income $50,401, one dollar above the 12%/22% edge; wages plus dividends, none qualified | A,C | DRAFT-BASED |  |
| [H07](H07.worksheet.md) | Single, taxable income $99,999, the last dollar in the Tax Table | A | DRAFT-BASED |  |
| [H08](H08.worksheet.md) | Single, taxable income $100,000, the first dollar that uses the Tax Computation Worksheet | A | DRAFT-BASED |  |
| [H09](H09.worksheet.md) | Single, taxable income $105,699, one dollar below the 22%/24% edge | A | DRAFT-BASED |  |
| [H10](H10.worksheet.md) | Single, taxable income $105,700, exactly at the 22%/24% edge | A | DRAFT-BASED |  |
| [H11](H11.worksheet.md) | Single, taxable income $105,701, one dollar above the 22%/24% edge | A | DRAFT-BASED |  |
| [H12](H12.worksheet.md) | Married filing jointly, taxable income $24,799, one dollar below the 10%/12% edge; one W-2 each | A,F | DRAFT-BASED |  |
| [H13](H13.worksheet.md) | Married filing jointly, one spouse 65 or older, taxable income $24,800, exactly at the 10%/12% edge | A,B,F | DRAFT-BASED | newLaw |
| [H14](H14.worksheet.md) | Married filing jointly, taxable income $24,801, one dollar above the 10%/12% edge; credit for other dependents | A,D,F | DRAFT-BASED |  |
| [H15](H15.worksheet.md) | Married filing jointly, taxable income $99,999, the last dollar in the Tax Table | A,F | DRAFT-BASED |  |
| [H16](H16.worksheet.md) | Married filing jointly, taxable income $100,000, the first dollar that uses the Tax Computation Worksheet | A,F | DRAFT-BASED |  |
| [H17](H17.worksheet.md) | Married filing jointly, taxable income $100,799, one dollar below the 12%/22% edge | A,F | DRAFT-BASED |  |
| [H18](H18.worksheet.md) | Married filing jointly, taxable income $100,800, exactly at the 12%/22% edge | A,F | DRAFT-BASED |  |
| [H19](H19.worksheet.md) | Married filing jointly, taxable income $100,801, one dollar above the 12%/22% edge; one child | A,D,F | DRAFT-BASED |  |
| [H20](H20.worksheet.md) | Married filing jointly, taxable income $211,399, one dollar below the 22%/24% edge; one child | A,D,F | DRAFT-BASED |  |
| [H21](H21.worksheet.md) | Married filing jointly, taxable income $211,400, exactly at the 22%/24% edge; three children | A,D,F | DRAFT-BASED |  |
| [H22](H22.worksheet.md) | Married filing jointly, taxable income $211,401, one dollar above the 22%/24% edge; two children and one other dependent | A,D,F | DRAFT-BASED |  |
| [H23](H23.worksheet.md) | Head of household, taxable income $17,699, one dollar below the 10%/12% edge; credit for other dependents | A,D | DRAFT-BASED |  |
| [H24](H24.worksheet.md) | Head of household, blind, taxable income $17,700, exactly at the 10%/12% edge; credit for other dependents | A,B,D | DRAFT-BASED |  |
| [H25](H25.worksheet.md) | Head of household, taxable income $17,701, one dollar above the 10%/12% edge; credit for other dependents | A,D | DRAFT-BASED |  |
| [H26](H26.worksheet.md) | Head of household, taxable income $67,449, one dollar below the 12%/22% edge; one child | A,D | DRAFT-BASED |  |
| [H27](H27.worksheet.md) | Head of household, taxable income $67,450, exactly at the 12%/22% edge; one child | A,D | DRAFT-BASED |  |
| [H28](H28.worksheet.md) | Head of household, taxable income $67,451, one dollar above the 12%/22% edge; one child | A,D | DRAFT-BASED |  |
| [H29](H29.worksheet.md) | Head of household, taxable income $99,999, the last dollar in the Tax Table; two children | A,D | DRAFT-BASED |  |
| [H30](H30.worksheet.md) | Head of household, taxable income $100,000, the first dollar that uses the Tax Computation Worksheet; one other dependent | A,D | DRAFT-BASED |  |
| [H31](H31.worksheet.md) | Head of household, taxable income $105,699, one dollar below the 22%/24% edge; one child | A,D | DRAFT-BASED |  |
| [H32](H32.worksheet.md) | Head of household, taxable income $105,700, exactly at the 22%/24% edge; one other dependent | A,D | DRAFT-BASED |  |
| [H33](H33.worksheet.md) | Head of household, taxable income $105,701, one dollar above the 22%/24% edge; one child | A,D | DRAFT-BASED |  |
| [H34](H34.worksheet.md) | Single filer who can be claimed as a dependent, wages $600: standard deduction is the $1,350 floor, taxable income zero | A,B | DRAFT-BASED |  |
| [H35](H35.worksheet.md) | Single filer who can be claimed as a dependent, wages $5,000: standard deduction is earned income plus $450, taxable income zero | A,B | DRAFT-BASED |  |
| [H36](H36.worksheet.md) | Single filer who can be claimed as a dependent, wages $16,112: standard deduction capped at the basic $16,100, taxable income $12 | A,B | DRAFT-BASED |  |
| [H37](H37.worksheet.md) | Blind single filer who can be claimed as a dependent, wages $18,172: capped deduction plus $2,050 for blindness, taxable income $22 | A,B | DRAFT-BASED |  |
| [H38](H38.worksheet.md) | Single filer who can be claimed as a dependent, wages $16,130: taxable income $30, the "$25 but less than $50" Tax Table row | A,B | DRAFT-BASED |  |
| [H39](H39.worksheet.md) | Single age 65 or older, wages $17,000 below the standard deduction, tax withheld is refunded | A,B | DRAFT-BASED | newLaw |
| [H40](H40.worksheet.md) | Married filing jointly, wages $30,000 below the standard deduction, tax withheld is refunded | A,F | DRAFT-BASED |  |
| [H41](H41.worksheet.md) | Single age 65 or older, interest only (1099-INT boxes 1 and 3), taxable income zero, backup withholding on the 1099 refunded | C,F | DRAFT-BASED | newLaw |
| [H42](H42.worksheet.md) | Single age 65 or older, interest only, taxable income $10,850, amount owed after 1099 withholding | C,F | DRAFT-BASED | newLaw |
| [H43](H43.worksheet.md) | Single, wages plus interest and dividends with tax-exempt interest (1099-INT box 8) and exempt-interest dividends (1099-DIV box 12) | C | DRAFT-BASED |  |
| [H44](H44.worksheet.md) | Single, qualified dividends entirely in the 0% band | C | DRAFT-BASED |  |
| [H45](H45.worksheet.md) | Single, qualified dividends straddling the 0% and 15% bands | C | DRAFT-BASED |  |
| [H46](H46.worksheet.md) | Single, qualified dividends with taxable income above the Tax Table range ($145,900); backup withholding on the 1099-DIV | C,F | DRAFT-BASED |  |
| [H47](H47.worksheet.md) | Single, 1099-DIV box 2a capital gain distributions with no other gains, taxed partly at 0% and partly at 15% | C | DRAFT-BASED | scopePending |
| [H48](H48.worksheet.md) | Married filing jointly, 1099-DIV box 2a capital gain distributions only, all taxed at 0% | C,F | DRAFT-BASED | scopePending |
| [H49](H49.worksheet.md) | Head of household, two children, tax smaller than the credit: additional child tax credit (Part II-A, limited by unused credit) | D | DRAFT-BASED |  |
| [H50](H50.worksheet.md) | Married filing jointly, two children, additional child tax credit limited to 15% of earned income over $2,500 | D,C | DRAFT-BASED |  |
| [H51](H51.worksheet.md) | Head of household, three children, Part II-B gives a larger additional child tax credit than Part II-A (W-2 boxes 3, 4, 5, 6 exceed box 1) | D,C | DRAFT-BASED |  |
| [H52](H52.worksheet.md) | Single age 65 or older, senior deduction below the phase-out (AGI $60,000) | B,E | DRAFT-BASED | newLaw |
| [H53](H53.worksheet.md) | Single age 65 or older, senior deduction inside the phase-out (AGI $100,000) | B,E | DRAFT-BASED | newLaw |
| [H54](H54.worksheet.md) | Single age 65 or older, senior deduction fully phased out (AGI $180,000) | B,E | DRAFT-BASED | newLaw |
| [H55](H55.worksheet.md) | Married filing jointly, one spouse 65 or older: senior deduction for one eligible spouse (AGI $130,000) | B,E,F | DRAFT-BASED | newLaw |
| [H56](H56.worksheet.md) | Married filing jointly, both spouses 65 or older: senior deduction for two eligible spouses, inside the phase-out (AGI $200,000) | B,E,F | DRAFT-BASED | newLaw |
| [H57](H57.worksheet.md) | Single, qualified tips below the cap: restaurant server, W-2 box 12 code TP $8,000, box 14b code 102 | E | DRAFT-BASED | newLaw, scopePending |
| [H58](H58.worksheet.md) | Single, qualified tips at the $25,000 cap: bartender, box 12 code TP $25,000, box 14b code 101 | E | DRAFT-BASED | newLaw, scopePending |
| [H59](H59.worksheet.md) | Single, qualified tips inside the phase-out (AGI $160,000), box 12 code TP $20,000, box 14b code 109 | E | DRAFT-BASED | newLaw, scopePending |
| [H60](H60.worksheet.md) | Single, qualified overtime below the cap: W-2 box 12 code TT $6,000 | E | DRAFT-BASED | newLaw, scopePending |
| [H61](H61.worksheet.md) | Single, qualified overtime at the $12,500 cap: W-2 box 12 code TT $12,500 | E | DRAFT-BASED | newLaw, scopePending |
| [H62](H62.worksheet.md) | Married filing jointly, qualified overtime on a joint return: both spouses have code TT, combined $29,000 limited to $25,000 | E,F | DRAFT-BASED | newLaw, scopePending |
| [H63](H63.worksheet.md) | Single, qualified tips and qualified overtime on the same return | E | DRAFT-BASED | newLaw, scopePending |
| [H64](H64.worksheet.md) | Single, two W-2s with cents: add with cents, then round, moves taxable income into the next Tax Table row | G,F | DRAFT-BASED |  |
| [H65](H65.worksheet.md) | Married filing jointly, two W-2s with cents, total wages $57,499.50: the published Sample Table example, whole-dollar $2,543 against un-rounded $2,537 | G,F | DRAFT-BASED |  |
| [H66](H66.worksheet.md) | Single, half-dollar rounding edges: $0.49 interest rounds down, $0.50 dividends round up, withholding $2,658.50 rounds up to equal the tax | G,C | DRAFT-BASED |  |
| [H67](H67.worksheet.md) | Single, both 65 or older and blind: two additional standard deduction amounts, taxable income $30,000 | B | DRAFT-BASED | newLaw |
| [H68](H68.worksheet.md) | Single filer who can be claimed as a dependent, wages $9,000 plus interest $1,200 and dividends $700: standard deduction is earned income plus $450, taxable income $1,450 | B,C | DRAFT-BASED |  |
| [H69](H69.worksheet.md) | Married filing jointly, qualified tips on both W-2s: TP $18,000 and $12,000, combined $30,000 limited to the one $25,000 cap | E,F | DRAFT-BASED | newLaw, scopePending |
| [H70](H70.worksheet.md) | Single, qualified overtime inside the phase-out with a part of $1,000: MAGI $152,500 is 2.5 thousand over, counted as 2, deduction cut by $200 | E | DRAFT-BASED | newLaw, scopePending |
| [H71](H71.worksheet.md) | Single, qualified tips with MAGI $999 over the threshold: a part of $1,000 below one whole thousand counts as zero, no reduction | E | DRAFT-BASED | newLaw, scopePending |
| [H72](H72.worksheet.md) | Single, qualified overtime from two employers: two W-2s each with code TT ($4,000 and $3,500), combined $7,500 | E,F | DRAFT-BASED | newLaw, scopePending |

## Coverage by row

**A. The tax line (bracket edges, top of the Tax Table, lowest rows, zero taxable income)**: H01, H02, H03, H04, H05, H06, H07, H08, H09, H10, H11, H12, H13, H14, H15, H16, H17, H18, H19, H20, H21, H22, H23, H24, H25, H26, H27, H28, H29, H30, H31, H32, H33, H34, H35, H36, H37, H38, H39, H40

**B. The person (65 or older, blind, both, one spouse 65+, claimed as a dependent)**: H02, H03, H13, H24, H34, H35, H36, H37, H38, H39, H52, H53, H54, H55, H56, H67, H68

**C. Income (interest, tax-exempt interest, dividends, qualified dividends, box 2a)**: H04, H06, H41, H42, H43, H44, H45, H46, H47, H48, H50, H51, H66, H68

**D. Credits (child tax credit, additional child tax credit, credit for other dependents)**: H14, H19, H20, H21, H22, H23, H24, H25, H26, H27, H28, H29, H30, H31, H32, H33, H49, H50, H51

**E. Deductions new for 2026 (senior, tips, overtime), all tagged newLaw**: H52, H53, H54, H55, H56, H57, H58, H59, H60, H61, H62, H63, H69, H70, H71, H72

**F. Payments (refund, amount owed, 1099 withholding, two W-2s, one W-2 each)**: H03, H05, H12, H13, H14, H15, H16, H17, H18, H19, H20, H21, H22, H40, H41, H42, H46, H48, H55, H56, H62, H64, H65, H69, H72

**G. Rounding**: H64, H65, H66

Detail, in the order of the card:

| Card item | Fixtures |
|---|---|
| A. bracket edge, single 12,400 / 50,400 / 105,700 (below, at, above) | H01 H02 H03 / H04 H05 H06 / H09 H10 H11 |
| A. bracket edge, joint 24,800 / 100,800 / 211,400 | H12 H13 H14 / H17 H18 H19 / H20 H21 H22 |
| A. bracket edge, head of household 17,700 / 67,450 / 105,700 | H23 H24 H25 / H26 H27 H28 / H31 H32 H33 |
| A. just below and at the top of the Tax Table ($99,999 and $100,000), each status | single H07 H08; joint H15 H16; head of household H29 H30 |
| A. lowest Tax Table rows (rows $0-5, $5-15, $15-25, $25-50) | H34 (taxable income $0, row 0-5), H36 ($12), H37 ($22), H38 ($30) |
| A. zero taxable income; income below the standard deduction with tax withheld | H34 H35 H39 H40 H41 |
| B. age 65 or older; blind; both; one spouse 65+ | age 65+: H02 H39 H41 H42 H52-H54; blind: H03 H24 H37; one filer both 65+ and blind: H67; one spouse 65+: H13 H55; both spouses 65+: H56 |
| B and C. a dependent filer with wages, interest and dividends, unearned income below the Form 8615 threshold | H68 (earned income + $450 branch, taxable income $1,450) |
| B. claimed as a dependent, three branches of the worksheet | line 2 "No" ($1,350): H34; earned income + $450: H35; capped at the basic amount: H36 H38; capped + additional for blindness (line 4b): H37 |
| C. interest only (1099-INT boxes 1 and 3); wages with tax-exempt interest (box 8) | H41 H42; H04 H43 |
| C. wages with dividends, none qualified | H06 H43 H66 |
| C. qualified dividends: 0% band; straddling 15%; taxable income above the Tax Table range | H44; H45; H46 |
| C. 1099-DIV box 2a only (scopePending) | H47 H48 |
| D. child tax credit: one child; two children; three children | one: H19 H20 H26 H27 H28 H31 H33; two: H22 H29 H49 H50; three: H21 H51 |
| D. refundable additional child tax credit (Part II-A), tax smaller than the credit | H49 (unused credit binds); H50 (15% of earned income binds) |
| D. Part II-B larger than Part II-A, boxes 3-6 not a fixed percentage of box 1 | H51 |
| D. credit for other dependents alone; together with the child tax credit | H14 H23 H24 H25 H30 H32; H22 |
| E. senior: below, inside, beyond the phase-out; one eligible spouse; two | H52; H53; H54; H55; H56 |
| E. qualified tips: below the cap, at the cap, inside the phase-out | H57; H58; H59 |
| E. qualified overtime: below the cap, at the cap, joint | H60; H61; H62 |
| E. tips and overtime on the same return | H63 |
| F. withholding larger than the tax (refund); smaller (amount owed); equal | refund: 57 fixtures (for example H01, H04, H05, H07); owed: 10 fixtures (for example H02, H06, H08, H10); exactly equal: H03, H18, H35, H38, H66 |
| F. federal withholding on a 1099 (box 4) | H41 H42 H46 |
| F. two W-2s for one person; a joint return with one W-2 each | H05 H64; every joint fixture (H12-H22 H40 H48 H55 H56 H62 H65) |
| G. rounding with cents in the inputs (three fixtures) | H64 (add with cents, round the total); H65 (the published $25,300 example: $2,543 against $2,537); H66 (half-dollar edges) |

## Rows or parts not covered, and why

- **Bracket edges above the ones listed.** Under the D-60 ceiling (AGI at most $200,000; $250,000 joint) taxable income cannot reach the 24%/32% edge of $201,775 (single) or $201,750 (head of household): the most a single or head-of-household filer can have is $200,000 less the standard deduction. A joint return can reach $211,400 (22%/24%, covered by H20-H22) but not $403,550. The 32%, 35% and 37% edges are out of reach for every status.
- **Qualified tips or overtime inside the phase-out, joint return.** The phase-out starts at MAGI of $300,000 (SCH1A-2026-DFT lines 11 and 23), above the $250,000 ceiling for a joint return (D-60), so no in-scope joint household can reach it. The single-filer version for tips is covered (H59); the card does not ask for an overtime phase-out.
- **Senior deduction beyond its phase-out, joint return.** With one or two eligible spouses the $6,000 per person is gone only at MAGI of $250,000 or more (6% x $100,000 = $6,000), which is the D-60 ceiling itself and leaves no room to spare, so it is not built. The joint "inside the phase-out" case with two eligible spouses is covered (H56); "beyond" is covered for a single filer (H54).
- **Married filing separately** (tips and overtime denied): not built, as the card says (D-44).
- **Tips deduction at the cap with MAGI inside the phase-out, tips above the cap, and the box 12 code TP with a box 14b code of 000:** not built. They add nothing the listed fixtures do not test (cap: H58; phase-out: H59). A W-2 with code 000 in box 14b mixes qualifying and non-qualifying tips and cannot be resolved from the W-2 alone (IW2W3-2026 PDF p.24), so no expected value can be derived without more information.
- **Earned income credit** is not computed in any fixture (v1 does not compute it, D-46); each worksheet states why the household is not eligible.
