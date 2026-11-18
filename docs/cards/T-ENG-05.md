# T-ENG-05: rounding audit and fix

Issued and done 2026-11-18 by Claude, who is architect, implementer and, for this card, auditor (D-91). The auditor role only requires a session that never writes fixtures, and this one never has. It gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-05  Rounding: where the engine rounds, where a whole-dollar filer rounds,
and the fix where they differ

Goal: For every household v1 accepts, the 24 amounts equal those of a filer who rounds to
whole dollars (D-97), not just on the 59 hand fixtures. Settle it before the differential
harness (T-VER-03, D-104).

Sources: I1040-2025 p.23: a filer may round off cents; one who rounds must round all amounts;
when two or more amounts are added to figure a line, include cents when adding and round only
the total. D-97 makes the whole-dollar filer the convention. The verifier's whole-dollar
return is tests/fixtures/hand/tools/rules.mjs work() (T-VER-01), written without the engine
(D-66). It is the yardstick here: expected values come from it, never from the engine.

Findings that set the design (scratch probes, 3,000 seeded households, before any change):
- /incomeTotal (line 9) adds lines 1a, 2b and 3b with their cents and rounds once. A
  whole-dollar filer adds lines that are already whole, so total income and AGI were a
  dollar off in 724 of 3,000 households, taxable income in 33 and tax in 7.
- Every other cents path in the closure of the amounts starts from one sum and is rounded
  later (earned income into Schedule 8812 line 19 and the dependent standard deduction;
  withholding into lines 25a and 25b), and rounding once at the end gives what rounding
  first gives.
- Schedule 8812 line 20 (15% of line 19) can have cents. The engine rounds it, as D-97
  requires of every amount; the verifier's work() and check.mjs do not (397 households
  differ). That is a question for the verifier, not an engine change.

Design (as built; the first draft also had a patch rounding /jobsIncomeTotal, dropped once a
test showed it changes no amount):
1. Where the adapter writes a Form 1040 line, it writes the line as the whole-dollar filer
   does: /taxExemptInterestIncome (2a), /taxableInterestIncome (2b) and
   /qualifiedDividendsIncome (3a) are the rounded sum of their boxes; /ordinaryDividendsIncome
   is line 3b minus line 3a, both rounded (AGENTS.md Always 4), so /totalOrdinaryDividends is
   line 3b exactly. The adapter rounds with integer cents (money.ts), nothing else.
   - That leaves W-2 box 1 as the only line with cents. A single sum rounded once later (line 9
     at /incomeTotal, Schedule 8812 line 19, the deduction) gives what rounding it first gives,
     so line 1a needs no patch; the output mapping rounds it for display (D-104).
   - Lines 25a and 25b are already rounded by the overlay (T-ENG-06).
   - Patch P-02, found by the audit: /phaseOutAmountSeniorDeduction rounds Schedule 1-A line 40
     (6% of the excess) before line 41 subtracts it from $6,000; upstream rounded only the
     deduction, a dollar high when line 40 ends in exactly 50 cents (SCH1A-2026-DFT p.4).
2. The output mapping keeps its rounding (D-104): line 16 can still carry cents (Tax
   Computation Worksheet, qualified dividends worksheet), and so can the dependent standard
   deduction.
3. tools/audit/rounding.mjs: the static inventory (every Round, Floor, Ceiling and
   StepwiseMultiply in the closure of the 24 amounts; every cents-carrying input and its
   consumers) and the differential (seeded v1 households with cents, engine against work()),
   written to docs/reports/T-ENG-05-rounding.md by `pnpm audit:rounding`, byte-identical on
   rerun.
4. Households where the two disagree only because of the verifier's open question (line 20
   with cents) or T-ENG-15 (Schedule 8812 Part II-B) are compared on every amount except the
   additional child tax credit, total payments, refund and amount owed, and counted in the
   report. They are never given a tolerance.

Tests (offline, deterministic):
- pnpm test: P-02 (the replacement against the upstream formula; fixtures H53, H54 and H56;
  a senior whose line 40 ends in 50 cents, with and without the patch); the adapter writes
  whole-dollar lines (added with cents, rounded once; line 3b = rounded box 1a total); the T-ENG-10
  case (wages 30,000.50, interest 100.50); 240 seeded households: all 24 amounts equal work(),
  except the classified ones above, which match on the other 20; every fact that can still
  hold cents has a reviewed note; the hand fixtures' line checks skip only line 1a of H64 and
  H65, which compute.test.mjs checks through the output mapping.
- pnpm test:audit: P-01 and P-02 each audited alone against upstream over the T-ENG-04
  households; P-02 changes an amount only where a senior is over the threshold, and lowers the
  deduction by exactly a dollar.
- test:irs still 86 of 86.

Done when: the tests pass from a clean checkout with the network blocked, and the report is
written.

Do not: edit a fixture or the verifier's tools; take an expected value from the engine; change
the engine's ACTC rounding before the verifier answers; touch Schedule 8812 Part II-B
(T-ENG-15).
```
