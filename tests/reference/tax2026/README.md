# Independent 2026 tax function (T-VER-02)

A small function, in JavaScript and in Python, that gives the federal income tax a filed return shows for a taxable income: the Tax Table, the Tax Computation Worksheet, and the Qualified Dividends and Capital Gain Tax Worksheet. Written only from IRS primary sources (`tests/sources/SOURCES.md`). It shares nothing with the engine and has no dependencies. All money is integer cents.

**Status: DRAFT-BASED for 2026.** The 2026 Instructions for Form 1040 are not published (not even as a draft) on 2026-11-17. The 2026 Tax Table and Tax Computation Worksheet come from the **draft** Publication 1040 (2026). See "What is draft-based" below.

## Run

```bash
node --test tests/reference/tax2026/           # 43 tests
python3 -m unittest discover tests/reference/tax2026   # 27 tests
node tests/reference/tax2026/crosscheck.mjs    # 124,026 comparisons, exit 1 on the first difference
```

`node --test <folder>` needs the small `package.json` in this folder (its `main` is `tax.test.mjs`): Node 24 treats a folder argument as a module to load, not as a folder to search. `node --test tests/reference/tax2026/*.test.mjs` also works.

## API (`tax.mjs`; `tax.py` has the same four functions in snake_case)

Filing statuses are the contract's strings: `single`, `marriedFilingJointly`, `headOfHousehold`. Any other status (married filing separately, qualifying surviving spouse, anything else) throws (decision D-44). Amounts are integer cents. Optional last argument `{ year: 2026 | 2025, rounding: 'none' | 'dollars' }`.

| Function | Does | Refuses (throws) |
|---|---|---|
| `taxTableTax(cents, status)` | The tax read from the Tax Table. Whole-dollar result, as printed. | below $0; $100,000 or more |
| `taxComputationWorksheetTax(cents, status)` | The worksheet, for $100,000 or more | below $100,000 |
| `ordinaryTax(cents, status)` | Table below $100,000, worksheet at or above | below $0 |
| `qualifiedDividendsTax({ taxableIncomeCents, qualifiedDividendsCents, capitalGainDistributionsCents, status })` | Worksheet lines 1 to 25, returns `{ tax, lines: { line1 ... line25 } }` | negative or non-integer amounts |

Also exported: `taxTableBand`, `roundToWholeDollarCents`, `YEAR_PARAMS`, `FILING_STATUSES`, `TABLE_LIMIT_CENTS`, `MAX_CENTS` ($100 billion).

**Rounding option.** The IRS lets a filer round every amount to whole dollars, or none (R4 below). `rounding: 'none'` (default) uses amounts exactly as given: an income with cents picks the Tax Table row it falls in, as printed. `rounding: 'dollars'` first rounds every input to a whole dollar, rounds each product and tax on a worksheet line, and chooses Tax Table or worksheet on the rounded income. The two can differ by up to about $6 at a row edge (published rows, married filing jointly: $25,299.50 gives $2,537 un-rounded and $2,543 rounded). Which one the engine follows is a project decision (question 1 in the T-VER-02 report).

## Rules implemented

Source ids and pages are in `tests/sources/SOURCES.md`. "p.N" is the printed page; PUB1040-2026-DFT's PDF page is N + 1.

| Rule | One line | Source and page | Status |
|---|---|---|---|
| R1 | Below $100,000 of taxable income use the Tax Table; at $100,000 or more use the Tax Computation Worksheet. | I1040-2025 p.36; PUB1040-2026-DFT p.13 (table ends at 100,000) and p.14 (worksheet starts "At least $100,000") | 2025 VERIFIED; 2026 draft is consistent |
| R2 | Table rows: 0–5, 5–15, 15–25, 25–50, then $25 wide to $3,000, then $50 wide to $100,000. "At least" inclusive, "but less than" exclusive. 2,062 rows. | PUB1040-2026-DFT pp.2–13; I1040-2025 pp.68–79 | 2026 DRAFT-BASED; 2025 VERIFIED |
| R3 | The tax in a row is the section 1 rate-table tax at the **midpoint** of the row, rounded half up to a whole dollar. | **No IRS document fetched states this sentence.** It reproduces every one of the 2,062 rows × 3 covered columns of PUB1040-2026-DFT (the single and married-filing-separately columns are identical) and of I1040-2025 pp.68–79 (6,186 values each, 12,372 in all; plus the 3,741 + 5,341 exact-half cases of the 2026 and 2025 four-column tables, which all round up). 26 U.S.C. § 3(a)(1) (USC26-S3) says only that table amounts are "computed on the basis of the rates prescribed by section 1". | Reproduction VERIFIED; the wording of the rule is **UNVERIFIED** |
| R4 | Round to whole dollars: drop under 50 cents, raise 50 to 99 cents to the next dollar ($1.39 becomes $1; $2.50 becomes $3). | I1040-2025 p.23 | VERIFIED (2025 text) |
| R5 | Qualified Dividends and Capital Gain Tax Worksheet, lines 1–25, no Schedule D, no Form 2555. Line 3 is Form 1040 line 7a. | I1040-2025 p.38 (final 2025). F1040-2026-DFT: line 3a "Qualified dividends", line 7a "Capital gain or (loss)" (draft form p.1 = PDF p.2) | 2025 VERIFIED; 2026 **DRAFT-BASED** (worksheet not published) |
| R6 | Worksheet lines 6 and 13 are the "maximum zero rate amount" and the "maximum 15% rate amount". 2026: single 49,450 / 545,500; joint 98,900 / 613,700; head of household 66,200 / 579,600. 2025: 48,350 / 533,400; 96,700 / 600,050; 64,750 / 566,700. | 2026: RP-2025-32 p.13 §4.03. 2025: RP-2024-40 p.7 §2.03, equal to I1040-2025 p.38 lines 6 and 13 and to PUB550-2025 p.103 Table 4-4 | 2026 figures final (Rev. Proc.); the line mapping is verified for 2025 and assumed for 2026 |
| R7 | Rate tables, section 1(j): 2026 single (Table 3), joint (Table 1), head of household (Table 2). | RP-2025-32 pp.10–11 (rendered and read) | VERIFIED |
| R8 | 2026 Tax Computation Worksheet rows (percent and subtraction amount): single, joint, head of household. | PUB1040-2026-DFT p.14 (Sections A, B) and p.15 (Section D) | DRAFT-BASED. Cross-checked against R7: every row edge and 600 incomes per status agree exactly |
| R9 | 2025 rate tables and worksheet rows, kept to prove R3 against a final table. | RP-2024-40 pp.5–6; I1040-2025 p.80 | VERIFIED |

Every constant in `tax.mjs` and `tax.py` carries a comment with its source id and page.

## What the tests prove

- Every row of the published 2026 draft Tax Table and of the published 2025 final Tax Table (2,062 rows each) is reproduced for every covered status, at the first cent, the last cent and the middle of the row, and the next row begins exactly at the upper limit. The table data are in `data/` (extracted by `tools/extract_tax_table.py`, two extractors that must agree; rows also spot-checked against rendered pages).
- 40 rows of the 2026 table and 23 of the 2025 table are also copied into the test files as literals, with their pages (first rows, both sides of every bracket edge below $100,000, the $25 to $50 change, the last rows).
- Published worked examples: the Sample Table and its example (2026 draft: married filing jointly, $25,300 → $2,543; 2025 final: $2,562), and the rounding examples ($1.39 → $1, $2.50 → $3). No worked example for the Tax Computation Worksheet or the Qualified Dividends worksheet appears in the instructions or in Pub. 550 (searched).
- The Tax Computation Worksheet (Pub. 1040 / instructions) and the printed Rev. Proc. rate tables are two IRS sources for the same tax; they agree exactly at every edge and at 600 seeded incomes per status and year.
- Worksheet: 15 hand-worked cases (Q1–Q15), each with all 25 lines in both rounding modes, expected values worked by hand and confirmed by a separate calculation over the published table rows. Q13–Q15 are cases where line 23 exceeds line 24 and the final "smaller of" step decides. A separate re-derivation of the section 1(h) stacking rule agrees on 2,400 seeded cases.
- Mutation check (done by hand in a scratch copy, not part of the suite): 22 deliberate bugs in `tax.mjs` or `tax.py` (wrong band point, wrong band width, half-down rounding, wrong constants and limits, a dropped "smaller of", a changed rate, a diverging Python constant) were each caught by the tests or the cross-check. One slipped through at first (dropping the final "smaller of"); cases Q13–Q15 and a seeded regime were added and it is now caught.
- `crosscheck.mjs`: `tax.mjs` and `tax.py` give identical answers on 124,026 seeded calls: all 2,062 bands × 3 statuses × 2 years (also equal to the published value), 2,400 other incomes per status in four configurations, 2,400 worksheet cases per status in four configurations (tax and all 25 lines compared), and 84 calls that must be refused.

## Known difference (for the catalogue, Deliverable 4)

A calculator that computes the exact rate-table tax at the actual income differs from the Tax Table, in **both** directions: the table is higher for incomes in the lower half of a row and lower in the upper half (single, row 25,300–25,350: the table says $2,791; the exact tax is $2,788.00 at $25,300 and $2,793.88 at $25,349). The difference is at most the rate × half the row width + $0.50: $1.75 below $3,000, $3.50 in the 12% bracket, $6.00 in the 22% bracket (my arithmetic from R2 and R3; tested). The standing prompt's "$0 to about $6 lower" is therefore right in size, but the sign depends on where the income sits in its row.

## What is draft-based

- **2026 Tax Table** (all 2,062 rows) and **2026 Tax Computation Worksheet**: PUB1040-2026-DFT, dated Aug 28, 2026, posted 2026-09-16. Settled by: the final Instructions for Form 1040 (2026). Re-run `tools/extract_tax_table.py` on the final table pages and diff against `data/tax_table_2026_draft.json`.
- **2026 Qualified Dividends and Capital Gain Tax Worksheet**: the 2025 final layout with the 2026 amounts from RP-2025-32. Settled by: the same final instructions.
- Rates and capital-gain amounts (RP-2025-32) are final, but state the law "as in effect on October 9, 2025" (§1). Later legislation, if any, is not checked.

## Not covered

- Married filing separately and qualifying surviving spouse (the table's separate and "* surviving spouse" columns are not tested; v1 refuses both).
- Schedule D Tax Worksheet, Foreign Earned Income Tax Worksheet, Form 8615 (child's unearned income), Schedule J, Form 4952, the worksheet's "Yes, Schedule D" branch of line 3, 28% and 25% capital gain rates, and estates and trusts.
- Income above $100 billion (throws). Everything below it is handled: the worksheet's rows run through the top bracket, and every bracket edge of every row is tested. The v1 income ceiling (D-60) is far below any limit here.
- When a taxable income has fractions of a cent, the half-up step at the cent is my choice; the IRS states no rule for it (the forms have no such amounts).
- Credits, deductions, withholding, tax years other than 2025 and 2026.

## Files

| File | What |
|---|---|
| `tax.mjs` | ES module, JSDoc types, no dependencies |
| `tax.py` | Python port, standard library only |
| `tax.test.mjs`, `test_tax.py` | The same cases for each |
| `crosscheck.mjs`, `crosscheck_py.py` | Both implementations over seeded inputs |
| `data/tax_table_2026_draft.json`, `data/tax_table_2025_final.json` | The published tables, row by row, with the PDF page of each row and the source hash |
| `tools/extract_tax_table.py` | How the data files were made (needs `pypdf` and `pymupdf`; not used by the tests) |
| `package.json` | Lets `node --test tests/reference/tax2026/` find the tests |
