# T-VER-02: independent 2026 tax function

For the verifier (Sonnet 5.5, decision D-79), in a session that has never seen the engine code. Paste the block in `docs/PROMPTS/02_VERIFIER.md` first, then this whole card. Do this card before T-VER-01. Issued 2026-11-16 by the architect.

```text
TASK CARD
ID and title: T-VER-02  Independent 2026 tax function, written only from IRS primary sources

Goal: A small, dependency-free function that returns the 2026 federal income tax for a given
taxable income and filing status, exactly as a filed return would compute it, with every rule
cited and every published example reproduced.

Why it matters: It is the yardstick for the engine's tax line, the second route for the
hand-worked returns in T-VER-01, and the way the differential test corrects PolicyEngine for
the Tax Table. It is only useful if it shares nothing with the engine.

This card overrides the standing prompt where they differ.

Independence rules (decision D-66):
- Never open packages/**, docs/SPIKE/**, docs/RESEARCH/generated/**,
  docs/RESEARCH/IRS_ENGINE_NOTES.md or docs/ARCHITECT_REVIEW.md. Do not run the engine or the
  spike.
- Never take a number from docs/TAX_PRIMER.md or docs/RESEARCH/VERIFICATION_LOG.md. They came
  from the rules being checked.
- Do not write a rate, bracket edge, band width or rounding rule from memory. Each one comes
  from a primary source you have open, with a citation.

Read first:
- docs/DECISIONS.md: D-44, D-58, D-60, D-65, D-66
- docs/SCOPE.md: the banner at the top and section 2

Primary sources to fetch (use the current version; record what you used):
- Rev. Proc. 2025-32 (2026 rate tables)
- 2026 Form 1040 instructions: the Tax Table, the Tax Computation Worksheet, the Qualified
  Dividends and Capital Gain Tax Worksheet, and the rounding instructions
- If a 2026 document exists only as a draft, use the draft and mark what depends on it
  DRAFT-BASED. If the 2026 Tax Table is not published at all, use the 2025 Form 1040
  instructions to learn how the table is built (band widths, which point in the band is
  taxed, how the result is rounded) and apply that construction to the 2026 rates. Say so.
Record every source in tests/sources/SOURCES.md: an id, title, URL, revision or publication
date, draft or final, the date you fetched it, and the SHA-256 of the file. Save the files
under tests/sources/files/. Do not commit a file larger than 5 MB; list its hash anyway.

Scope:
- Filing statuses: single, married filing jointly, head of household. (v1 refuses the other
  two.)
- Taxable income from zero up to the highest amount a household under the v1 income ceiling
  can have. The ceiling is in D-60. Make the function correct above that too if the sources
  make it easy, and say where you stopped.

Build, all under tests/reference/tax2026/:
1. tax.mjs: an ES module with no dependencies and JSDoc types. All money is integer cents.
   No floating-point arithmetic on money: use integer arithmetic and state the rounding rule
   you implement and its citation. Export:
   - taxTableTax(taxableIncomeCents, status): the tax a person reads from the Tax Table. It
     must reproduce every band of the table, including the narrow bands at the bottom of the
     table if the 2026 table has them, and must refuse (throw) outside the table's range.
   - taxComputationWorksheetTax(taxableIncomeCents, status): the worksheet used above the
     Tax Table's range.
   - ordinaryTax(taxableIncomeCents, status): chooses between the two as the instructions
     direct.
   - qualifiedDividendsTax({ taxableIncomeCents, qualifiedDividendsCents,
     capitalGainDistributionsCents, status }): the Qualified Dividends and Capital Gain Tax
     Worksheet, one named step per worksheet line, returning the tax and the value of every
     line.
2. tax.test.mjs, run with Node's built-in runner (`node --test`). It must contain:
   - every worked example in the instructions that these functions can reproduce;
   - at least 20 rows per filing status copied from the published 2026 Tax Table, each with
     its page: the first rows, the last row, the rows on both sides of every bracket edge,
     and others spread across the table. If the 2026 table is not published, test the
     construction rule against at least 20 rows per status of the published 2025 table using
     the 2025 rates, and mark the 2026 results DRAFT-BASED.
3. tax.py: the same four functions in Python (standard library only, integers only), with
   test_tax.py holding the same cases.
4. crosscheck.mjs: runs both implementations over every Tax Table band and over at least
   2,000 other taxable incomes per status, including qualified-dividend cases, and exits with
   an error on the first difference. The inputs are generated from a fixed seed.
5. README.md in that folder: each rule the code implements, in one line, with its source id
   and page; what is DRAFT-BASED; what is not covered.

Do not:
- Derive the Tax Table from the engine's behaviour, or "check" a result by running the engine.
- Smooth over a disagreement between two sources. Report it.
- Guess a missing figure. Mark it UNVERIFIED and say what document would settle it.

Acceptance criteria:
- `node --test tests/reference/tax2026/` passes.
- `python3 -m unittest discover tests/reference/tax2026` passes.
- `node tests/reference/tax2026/crosscheck.mjs` reports zero differences.
- Every constant in tax.mjs and tax.py has a comment naming the source id and page.
- tests/sources/SOURCES.md lists each source used, with draft or final.

Out of scope for this card: credits, deductions, withholding, the hand-worked returns
(T-VER-01), anything about the engine.

Where to work: a git branch named `t-ver-02`, created from `main`. Write only under
tests/reference/ and tests/sources/. Commit there. Do not push and do not merge. If you cannot
write files, output each file in full in a fenced block headed by its path.

If blocked (for example a source cannot be fetched): stop, name the document and the URL you
tried, and ask the owner to supply the file. Do not continue from memory.

Report (end with this, nothing after it):
TASK: T-VER-02
RESULT: done | partly done | blocked
WHAT PASSED: <test counts for Node, Python and the cross-check>
SOURCES USED: <id, title, draft or final, date>
DRAFT-BASED: <what, and which document will settle it>
UNVERIFIED: <what, and why>
DISAGREEMENTS WITH PROJECT DOCUMENTS: <anything in docs/ that a primary source contradicts>
FILES: <added>
QUESTIONS FOR THE ARCHITECT: <numbered>

Size: M
```
