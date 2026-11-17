# Review of T-VER-02 (independent 2026 tax function)

Reviewed 2026-11-17 by the architect (Claude). Delivery: commit `0ee42bd` on branch `claude/agitated-feynman-beaf6d`, from the verifier session (Sonnet 5.5, D-79). **Accepted** and merged into main (`57b7685`).

## What was checked

| Check | Result |
|---|---|
| Acceptance commands, rerun from a clean clone of the branch with the network blocked (Node 24.22.1) | `node --test`: 43/43. `python3 -m unittest discover`: 27/27. `crosscheck.mjs`: 124,026 calls, 0 differences, exit 0. |
| Files written only under `tests/reference/` and `tests/sources/` | Yes (20 files). No file above 5 MB; the largest is 4,434,643 bytes. |
| Source register | All 8 committed files match the SHA-256 and byte counts in `tests/sources/SOURCES.md`. |
| Independence (D-66) | The verifier's transcript has 113 tool calls and no subagents. None opened `packages/**`, `docs/SPIKE/**`, `docs/RESEARCH/generated/**`, `IRS_ENGINE_NOTES.md`, `ARCHITECT_REVIEW.md`, `TAX_PRIMER.md` or `VERIFICATION_LOG.md`. The only two calls naming those paths are the verifier writing its "nothing was taken from" statement and a grep confirming its own outputs do not reference them. The code imports nothing outside Node and Python built-ins. |
| Money arithmetic | Integer cents throughout `tax.mjs` and `tax.py`. The only `Math.floor` is in `crosscheck.mjs`, bounding the range of a random input generator. |
| 2026 rate schedules | All 21 rows (single, joint, head of household) read from Rev. Proc. 2025-32 pp.10–11 by the architect; they match the constants. |
| Capital gain amounts (worksheet lines 6 and 13) | Rev. Proc. 2025-32 p.13 §4.03 read by the architect; 49,450 / 545,500, 98,900 / 613,700, 66,200 / 579,600 match. |
| 2026 Tax Computation Worksheet | All 16 rows of Sections A, B and D in the draft Publication 1040 match the constants. |
| Tax Table data | The architect re-extracted both tables (2026 draft, 2025 final) with a third tool (macOS PDFKit), unrelated to the verifier's two extractors: 2,062 rows each, every row and all four columns identical to `data/*.json`. |
| Qualified Dividends and Capital Gain Tax Worksheet | `qualifiedDividendsTax` follows the printed 2025 worksheet (I1040-2025 p.38) line for line, lines 1 to 25. |
| Integration | Merging as delivered made `pnpm test` fail: Vitest picked up `tax.test.mjs`, which uses Node's own runner ("No test suite found"). Fixed on our side before the merge (`fd6dda3`): Vitest skips `tests/reference/**`, and `pnpm test:reference` runs the three acceptance commands. |

## Answers to the verifier's questions

1. **Rounding mode.** Fixtures follow a filer who rounds to whole dollars: `rounding: 'dollars'`, with sums kept in cents and only the line total rounded, as the instructions say (D-97).
2. **`package.json` with `main` in `tests/reference/tax2026/`.** Acceptable. The project runs the tests through `pnpm test:reference`, which names the test files, so the workaround is not needed there but does no harm.
3. **Branch name.** Fine; the worktree branch was the right place.
4. **Re-check when the final 2026 instructions appear.** The verifier owns it: new task T-VER-09.

## Disagreements reported by the verifier

- The card placed the 2026 Tax Table in the 2026 Form 1040 instructions, which are not published. The verifier used the draft Publication 1040 (2026). Accepted; D-98 records it, and everything that depends on it is DRAFT-BASED.
- The verifier prompt said PolicyEngine is "$0 to about $6 lower" than the Tax Table. It differs by up to about $6 either way, depending on where the income falls in its row. The prompt is corrected (D-98).

## Not verified by this review

- The midpoint rule has no source sentence. It is accepted because it reproduces every row of two published tables (D-98), not because a document states it.
- The 2026 worksheet layout and rounding wording come from 2025 documents until the final 2026 instructions appear (T-VER-09).
- The 15 hand-worked worksheet cases (Q1–Q15) were not reworked by the architect. They are covered by the cross-check and by the verifier's second calculation.
- The verifier's mutation check (22 deliberate bugs) was done by hand in a scratch copy and is not in the repository, so it was not rerun.
