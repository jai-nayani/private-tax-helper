# T-SCOPE-01: the scope tables, checked against the 2026 IRS instructions

For the verifier (Sonnet 5.5, D-79), in a session that has never seen the engine code (D-66). Read `docs/PROMPTS/02_VERIFIER.md` first, then this whole card. Deliver it together with T-SCOPE-05: the scope guard (T-ENG-07) needs both. Issued 2026-11-18 by the architect.

```text
TASK CARD
ID and title: T-SCOPE-01  Every scope row checked against the 2026 IRS forms and instructions

Goal: The scope guard (T-ENG-07) decides, from data, whether each situation and each form
box is refused, noted, or accepted. That data must come from the 2026 IRS forms and
instructions. docs/SCOPE.md was written from memory and is marked [ASSUMED]. This card checks
every row, corrects what is wrong, fills the gaps, and gives each class C item the argument
D-62 requires.

Why it matters: a row with the wrong class either refuses a household the app could compute,
or, worse, shows a number that may be too low. The guard will cite your row ids, and its
tests will read your tables.

This card overrides the standing prompt where they differ.

Independence (D-66): never open packages/**, docs/SPIKE/**, docs/RESEARCH/generated/**,
docs/RESEARCH/IRS_ENGINE_NOTES.md or docs/ARCHITECT_REVIEW.md. Do not run the engine. Never
take a number from docs/TAX_PRIMER.md or docs/RESEARCH/VERIFICATION_LOG.md.

Read first: docs/DECISIONS.md D-44, D-45, D-46, D-60, D-62, D-66, D-95, D-101 (c) and (d);
docs/SCOPE.md including its banner; tests/sources/SOURCES.md.

Sources: those already in tests/sources/SOURCES.md, plus whatever a row needs. Check the IRS
draft index first: if the 2026 Instructions for Form 1040 are now published (draft or final),
use them; if not, use I1040-2025 for the rule text and mark the row DRAFT-BASED. Likely
needed: 2026 Schedules 1, 2 and 3 (Form 1040); 2026 Form 6251 and its instructions; the
Instructions for Form 1099-DIV; Publication 550. Register each new file in SOURCES.md as
before (draft or final, date, bytes, SHA-256; committed if under 5 MB).

The households in question (the frame for every answer): tax year 2026; single, married
filing jointly or head of household; income only from W-2 box 1, Form 1099-INT and Form
1099-DIV; the standard deduction; AGI under the D-60 ceiling; none of the class R situations.

Deliverable: docs/RESEARCH/SCOPE_2026_CHECKED.md in five parts. The tables use exactly the
columns given, one row per item, so that a test can read them. Label every statement
VERIFIED (with citation), DRAFT-BASED or UNVERIFIED (with what is missing).

Part A. Every row of SCOPE.md sections 3 to 6, checked.
  Columns: Id | Item | Class | Detection | Citation | Status | Change
  - Id: stable and unique. H-nn for section 3 rows; W2-<box> for W-2 boxes (for example
    W2-8, W2-13-statutory); W2-12-<code> for box 12 codes; INT-<box>; DIV-<box>.
  - Class: R, C, I, K or covered, as SCOPE.md section 1 defines them. A combination such as
    "K; C when exceeded" is allowed, as SCOPE.md uses it.
  - Detection: the box and the test ("box 8 > 0"), or "screening: <the question>", or
    "computed: <what>".
  - Citation: source id, page, and line or box. For anything new in 2026 law, also quote the
    sentence you relied on.
  - Change: what differs from SCOPE.md (box number, meaning or class), or "none".
  Include every box 12 code the 2026 W-2 instructions list, not only those in SCOPE.md:
  TA, and the codes SCOPE.md says to look up (J, L, Y, FF, GG, HH, II). For codes TP and TT
  and for box 14b give the meaning and the citation; their class follows D-45 and T-SCOPE-02.
  Numbers inside SCOPE.md rows (for example the Social Security figure in the box 3 and 4 row)
  are not checked here: thresholds belong to T-SCOPE-05.

Part B. Items SCOPE.md does not list, found when the rules were audited. For each: the
class, the cited reason, and one plain yes/no screening question (draft wording only;
T-SCOPE-06 sets the final words).
  Columns: Id | Item | Class | Detection | Question | Citation | Status
  - educator expenses
  - moving expenses of members of the armed forces
  - business expenses of reservists, performing artists and fee-basis government officials
  - the adoption credit
  - the credit for the elderly or the disabled
  - the credit for prior-year minimum tax
  - the general business credit
  - the mortgage interest credit
  - every energy or clean vehicle credit on the 2026 return that a W-2 employee could claim
  - anything else on the 2026 Schedule 1, Schedule 1-A or Schedule 3 that a household of this
    kind could have and that neither SCOPE.md nor this list covers

Part C. The D-62 argument for every class C item: those in Parts A and B, and these, which
the app currently treats as class C:
  - wanting to itemize: medical and dental expenses, state and local taxes, mortgage interest
    and investment interest, mortgage insurance premiums, cash and noncash charitable gifts,
    casualty losses, other itemized deductions
  - the 2026 charitable deduction for people who take the standard deduction
  - the education credits (American opportunity and lifetime learning)
  - the child and dependent care credit
  - the traditional IRA deduction
  - the student loan interest deduction
  - the car loan interest deduction (Schedule 1-A)
  - the early withdrawal penalty (1099-INT box 2)
  - the qualified business income deduction from section 199A dividends (1099-DIV box 5)
  - the retirement savings contributions credit (saver's credit)
  - the foreign tax credit (1099-INT box 6, 1099-DIV box 7)
  - estimated tax payments, and last year's refund applied to 2026
  - the earned income credit, which v1 computes as zero (D-46)
  Columns: Id | Item | Total tax | Refund or amount owed | Lines that can move the other way |
  Argument | Citation | Status
  For each item, show with citations that leaving it out can only (1) raise total tax or
  leave it unchanged, and (2) lower the refund or raise the amount owed, or leave them
  unchanged. "Total tax" and "Refund or amount owed" each say "conservative" or "fails".
  Work through the interactions, not only the item's own line: anything that depends on AGI,
  on earned income or on the tax before credits (phase-outs, the limit on the child tax
  credit and the credit for other dependents, Credit Limit Worksheet A, the additional child
  tax credit, the saver's credit income limits, the Schedule 1-A phase-outs). Name the
  intermediate lines that can move the other way even when the bottom line is conservative.
  If the argument fails for any household in the frame, say so: that item must become R.

Part D. Questions, each answered with a citation:
  1. Quote line 1 of the 2026 Standard Deduction Worksheet for Dependents (the 2025 one,
     labelled, if the 2026 one is not published). On a joint return, is the earned income in
     it the couple's combined earned income?
  2. List every tax on the 2026 Schedule 2 that a household in the frame could owe, with what
     shows it (a W-2 box or code, a 1099 box, or a screening question) and its class.
  3. From the Form 6251 instructions (2026, or 2025 labelled): can a household in the frame
     owe alternative minimum tax? Show the reasoning with the 2026 exemption and phase-out
     amounts from Rev. Proc. 2025-32, and name every input that could make it owe.
  4. Form 1099-INT box 3: can any part of it be not taxable for a household in the frame? If
     so, name each situation, its class and a screening question.

Part E. Open questions, and every row you could not settle, each with what is missing.

Tests: no new tests. pnpm test:hand and pnpm test:reference must still pass.

Done when: every row of SCOPE.md sections 3 to 6 has a Part A row; Parts B to D are complete;
SOURCES.md lists every new source; the work is committed on your own branch (not merged); and
you report in the AGENTS.md format with counts: rows by class, rows by status, and changes
from SCOPE.md.

Do not: edit docs/SCOPE.md (T-SCOPE-08 folds your results in); decide product questions such
as which class C items to support later; write app wording beyond the draft screening
questions; open the excluded paths; guess. A row you cannot cite is UNVERIFIED, not filled
from memory.
```
