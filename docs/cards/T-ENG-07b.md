# T-ENG-07b: two scope guard rows corrected (code S, and box 4 with tips)

Issued and implemented 2026-11-18 by Claude, who is both architect and implementer (D-91), after the review of T-SCOPE-02 (D-114) found two rows of the shipped guard (D-112) wrong. Same safeguards as T-ENG-07: own branch, a clean offline run, self-review, a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-07b  The SIMPLE plan limit (code S), and W2-4 with box 7 tips and code A

Goal: (1) The guard checks code S only against the 24,500 limit of all elective deferrals,
but a SIMPLE plan has its own limit, generally 17,000 (W-2 p.7; the verifier's row W2-12-S;
N2025-67 p.2), with a catch-up of 4,000 at 50 or over. An excess is income to add to wages, so
letting it through errs on the unsafe side. (2) W2-4 compares box 4 with 6.2% of box 3 alone;
box 4 includes the tax on box 7 tips and leaves out the uncollected tax shown with code A
(IW2W3-2026 pp.19 and 20; TIPS_OVERTIME_2026.md D.3).

Read first: D-112, D-114; SCOPE_2026_CHECKED.md rows W2-4, W2-12-D, W2-12-S; TIPS_OVERTIME_2026.md
Part D; N2025-67 p.2; IW2W3-2026 pp.19 to 22.

Do: two rules under row W2-12-D (W2-12-D/simple refuses code S above 17,000, or above 21,000
for a filer 65 or older; W2-12-D/simplecatchup is the check between); W2-4 compares box 4 plus
code A with 6.2% of boxes 3 and 7. Code S still counts toward the 24,500.

Tests: each new rule fired alone and quiet at its boundary; box 4 with tips and with code A;
the list of refusing rules pinned, so no refusal can be relaxed unseen; a mutation check.

Do not: refuse a code D amount as a SIMPLE excess (the W-2 cannot tell a SIMPLE 401(k) from
another 401(k): IW2W3-2026 p.21, code D); take a limit from anywhere but the cited sources.
```
