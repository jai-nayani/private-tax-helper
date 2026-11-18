# Hand-worked 2026 returns (T-VER-01): the answer key

72 synthetic households (`H01` to `H72`; `H69` to `H72` were added for T-SCOPE-02), each with the inputs, the amounts a correctly prepared 2026 federal return shows, and a worksheet that derives every amount from the IRS documents in `tests/sources/`. Read `INDEX.md` first (coverage by row A to G, what is not covered and why).

```bash
node tests/fixtures/hand/check.mjs          # validates every file; exit 1 on any problem
node tests/fixtures/hand/tools/build.mjs    # regenerates Hnn.json, Hnn.worksheet.md and INDEX.md from tools/spec.mjs
```

## What is here

| File | What |
|---|---|
| `Hnn.json` | The fixture of the card: `fixtureId`, `title`, `tags`, `status`, `unverified`, `sources`, `input` (the contract shape, money in integer cents), `expected` (24 amounts in integer cents plus `formLines`). |
| `Hnn.worksheet.md` | The household in two sentences, the documents, every arithmetic step with its source and page, the second route through `tests/reference/tax2026`, the statements the card requires (no earned income credit, no class R or class C item, income ceiling), the sentences relied on for 2026 law, and what is draft-based. |
| `INDEX.md` | Fixtures against coverage rows A to G, status counts, rows not covered. |
| `check.mjs` | The checker (Node built-ins and `tests/reference/tax2026` only). |
| `tools/rules.mjs`, `spec.mjs`, `quotes.mjs`, `build.mjs` | How the fixtures were produced: the rules as code with their citations, the 72 household definitions, the quoted sentences, and the generator. The generator refuses to write a fixture unless its taxable income is the targeted one, its tax equals `tests/reference/tax2026`, and its earned income credit argument holds. |

Extra fields beyond the card, all optional for a reader: `coverageRows` (A to G), `earnedIncomeCredit` (`eligible: false` and the test that proves it: `investmentIncome`, `incomeAtOrAboveLimit`, `claimedAsDependent`, `ageOver64`), and `alternatives` (rounding fixtures only: the other result the instructions permit).

## Conventions

- **Whole-dollar filer (D-97).** Every amount is rounded to a whole dollar; a line that adds several amounts adds them with their cents and rounds only the total (I1040-2025 p.23). Rounding fixtures H64 to H66 also give the not-rounded result under `alternatives`.
- **Form lines** are the lines of the **draft** Form 1040 (2026) and Schedule 1-A (2026): wages 1a, interest 2b, dividends 3b, AGI 11a and 11b, standard deduction 12e, additional deductions 13a (Schedule 1-A line 44), taxable income 15, tax 16, credits 19, total tax 24a (24c adds line 24b, Form 1062, always zero here), withholding 25a and 25b, additional child tax credit 28, total payments 33, refund 34, amount owed 37.
- **Every fixture is DRAFT-BASED, none is VERIFIED.** The 2026 Form 1040 is a draft; the 2026 Instructions for Form 1040 and for Schedule 1-A are not published, so rounding text, the dependent standard deduction worksheet, the earned income credit rules and the Schedule 1-A rules come from the final 2025 instructions with 2026 amounts from Rev. Proc. 2025-32; the 2026 Tax Table and Tax Computation Worksheet are the draft Publication 1040 (D-98). Each worksheet ends with the list and the document that settles each item (T-VER-09 for the instructions).
- **Tags.** `newLaw` marks every fixture where the senior, tips or overtime deduction applies (22 fixtures; a filer who is 65 or older with a valid SSN gets the senior deduction, so those fixtures carry it too). `scopePending` marks W-2 codes TP and TT (v1 refuses them until D-45 is lifted) and 1099-DIV box 2a.
- **Everyone** has a valid SSN and is a U.S. citizen (so Schedule 3-A line 32b is zero). Head of household and every dependent are assumed to qualify. All people, employers and payers are fictional; the JSON carries no names.
- **Independence (D-66).** Nothing in this folder was produced with, or compared to, the engine, the spike, PolicyEngine or any tax software. The check recomputes every expected value with code written separately from the generator, and takes the tax from `tests/reference/tax2026` in `rounding: 'dollars'` mode.
