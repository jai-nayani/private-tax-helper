# Review of T-VER-01 (hand-worked 2026 returns)

Reviewed 2026-11-17 by the architect (Claude). Delivery: commit `6f1f8ef` on branch `claude/t-ver-01-f0a936`, from the verifier session (Sonnet 5.5, D-79). **Accepted** and merged into main (`ee0dc34`) on the owner's go-ahead.

## What was delivered

67 fixtures (`H01` to `H67`), each a JSON file and a worksheet, plus `INDEX.md`, `README.md`, `check.mjs`, the generator under `tools/`, and ten new IRS sources. Status: 0 VERIFIED, 67 DRAFT-BASED, 0 UNVERIFIED. 18 tagged `newLaw`, 9 tagged `scopePending` (W-2 codes TP and TT, 1099-DIV box 2a). Every coverage row A to G is covered; the gaps listed in `INDEX.md` are all above the D-60 ceiling or in refused filing statuses.

## What was checked

| Check | Result |
|---|---|
| Acceptance command, from a clean clone with the network blocked | `node tests/fixtures/hand/check.mjs` exits 0: 67 fixtures, 18 source ids checked against their SHA-256. |
| Reproducibility | Regenerating with `tools/build.mjs` gives byte-identical files. |
| Write scope | All 152 files are under `tests/fixtures/hand/` and `tests/sources/`. No file is above 5 MB. |
| Source register | The hash of every file in `tests/sources/files/` appears in `SOURCES.md`. |
| Independence (D-66 and the brief) | 97 tool calls, no subagents. Files opened: the verifier prompt, the card, `SCOPE.md`, selected lines of `DECISIONS.md`, and IRS documents. One `grep` over `DECISIONS.md` printed the first 80 characters of the D-94, D-95, D-96 and G1b rows. Those snippets name three fact paths and say nothing that bears on an expected value. Nothing under `packages/`, `tools/`, `docs/SPIKE/`, `docs/RESEARCH/` or `docs/reports/` was opened, and no tax software was run. |
| Method | The expected values come from the verifier's own generator (`tools/rules.mjs`), and `check.mjs` recomputes them with separately written code and takes the tax from `tests/reference/tax2026` in whole-dollar mode. Acceptable: it is still independent of the engine, and every worksheet shows each step with its citation. A bug shared by the generator and the checker would pass, so the architect reworked a sample by hand (next row). |
| Hand rework of 7 fixtures from the primary sources | All match. H37 (dependent, blind, capped deduction, $2 tax), H45 (qualified dividends across the 0% and 15% bands; the whole-dollar rounding of line 18 gives $5,841), H51 (three children; Part II-B lifts the refundable credit from $1,725 to $1,929), H53 (senior deduction $6,000 − 6% × $25,000 = $4,500), H56 (two seniors on a joint return, each phased out, $6,000 in all), H58 (tips at the $25,000 cap), H65 (the published $25,300 example, $2,543). |
| Citation spot check | The dependent standard deduction sentence quoted in H34 to H38 is in Rev. Proc. 2025-32 p.18, §3.14(2), checked by the architect. |

## Answers to the verifier's questions

1. **`totalTax`.** Form 1040 line 24a. Line 24b (Form 1062) is zero for every v1 household, so 24a and 24c are equal; the line ids are settled by T-SCOPE-04.
2. **`newLaw` on plain age-65 fixtures.** Correct. A filer of 65 or older with a valid SSN gets the senior deduction, which is 2026 law, so D-48 (Gemini review) applies to those fixtures too.
3. **`box14b` and `seniorDeductionEligible`.** Accepted as the fixtures' input shape: `box14b` is a list of the occupation codes as printed (strings, so leading zeros survive), and `seniorDeductionEligible` is the user's own answer (D-63). The contract (T-INT-01) must validate these fixtures; any renaming is a mechanical migration that never touches an expected value.
4. **H51.** Acceptable as a computed fixture, not explain-only.
5. **67 fixtures.** Keep all 67. No smaller gate subset.
6. **`test:hand`.** Added to the root `package.json` when the branch is merged.

## Disagreements reported by the verifier

- The draft 2026 Form 1040 renumbers lines: Schedule 1-A on line 13a, new lines 12f and 24b, total tax on 24a with 24c = 24a + 24b, Schedule 3-A on line 32b. These go to T-SCOPE-04 (`RESEARCH/FORM_1040_2026_LINES.md`).
- W-2 box 14 is split into 14a and 14b in 2026; `SCOPE.md` already has this.

## Follow-up requested from the verifier

One more fixture: a single filer who can be claimed as a dependent, with wages and taxable interest (or dividends) below the Form 8615 threshold, so that the dependent standard deduction worksheet is exercised with unearned income present. Rows H34 to H38 have wages only. This is a coverage request; the verifier is told nothing about the engine.

## What this review means for the engine (not shared with the verifier)

- Rev. Proc. 2025-32 §3.14(2), final, gives the 2026 citation T-ENG-16 was waiting for: the dependent's limit uses earned income. The engine's `/minimumStandardDeduction` uses total income, so T-ENG-16 is a patch, not a reclassification.
- H51 is the Schedule 8812 Part II-B case T-ENG-15 is about. G2 will show whether the engine's estimate from box 1 matches it.

## Not verified by this review

- 60 of the 67 fixtures were checked only by the verifier's checker, not reworked by hand.
- Every fixture is DRAFT-BASED: the 2026 Form 1040 is a draft, and the 2026 instructions for Form 1040 and Schedule 1-A are not published (T-VER-09).
- The mapping of W-2 codes TP, TT and box 14b to Schedule 1-A rests on the 2026 form headings and W-2 instructions; those fixtures stay `scopePending` until T-SCOPE-02.
- Gemini's review of the 18 `newLaw` fixtures (D-48, T-VER-07) has not happened.

## Addition: H68 (reviewed 2026-11-17)

Requested above and delivered as commit `eea8fa5` on the same branch; merged into main.

- **Household.** Single filer who can be claimed as a dependent: W-2 box 1 $9,000, 1099-INT box 1 $1,200, 1099-DIV box 1a $700 (none qualified). Unearned income $1,900, under the Form 8615 threshold.
- **Reworked by hand.** Standard deduction = the greater of $1,350 and $9,000 + $450, which is $9,450, under the $16,100 basic amount (Rev. Proc. 2025-32 §3.14(2)). Taxable income $10,900 − $9,450 = $1,450. Tax Table row $1,450 to $1,475, midpoint $1,462.50 at 10%, is $146. Withholding $200, refund $54. All match the fixture.
- **Checks.** `check.mjs` passes on 68 fixtures from a clean clone with the network blocked; regenerating gives identical files; H01 to H67 are unchanged; only `tests/fixtures/hand/` changed. The checker now also fails a dependent filer with unearned income above $2,700. The verifier's 3 tool calls for this addition touched nothing outside its allowed files.
- **Not verified.** The 2026 Form 8615 threshold text (the $2,700 is from the 2025 instructions; the 2026 instructions are unpublished).

