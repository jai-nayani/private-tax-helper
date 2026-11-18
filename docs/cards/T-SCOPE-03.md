# T-SCOPE-03: the dependents checklist, and three Schedule 8812 questions

For the verifier (Sonnet 5.5, D-79), in a session that has never seen the engine code (D-66). Read `docs/PROMPTS/02_VERIFIER.md` first, then this whole card. Issued 2026-11-18 by the architect.

```text
TASK CARD
ID and title: T-SCOPE-03  Dependents checklist and three Schedule 8812 questions, from the
2026 instructions

Goal: The app asks plain yes/no questions about each child or relative, and passes on only
counts: children for the child tax credit, and other dependents (D-17, D-59, BLUEPRINT 12
screen 6). The questions must come from the 2026 instructions, not from memory. Three open
questions about the engine wait on the same instructions; T-ENG-15 is decided from your
answer to the first.

This card overrides the standing prompt where they differ. Independence (D-66) as in
T-SCOPE-01. The owner reviews the checklist text after you deliver it.

Read first: docs/DECISIONS.md D-07, D-17, D-59, D-62, D-66, D-101 (c); your own
tests/fixtures/hand/H51 and its worksheet; docs/RESEARCH/THRESHOLDS_2026.md (T-SCOPE-05).

Sources: SCH8812-2026 and SCH8812-INSTR-2026-DFT (already registered); the 2026 Instructions
for Form 1040 if published, else I1040-2025, labelled (the "Dependents" section and the
qualifying child and qualifying relative tests); Publication 501 if needed. Register any new
file in tests/sources/SOURCES.md as before.

The households in question: as in T-SCOPE-01 (single, joint or head of household; W-2,
1099-INT and 1099-DIV income; standard deduction; under the D-60 ceiling).

Deliverable: docs/RESEARCH/DEPENDENTS_2026.md in three parts. Label every statement VERIFIED
(with citation), DRAFT-BASED or UNVERIFIED (with what is missing).

Part A. The checklist, asked once per person the user names.
  Columns: Id | Question | Answer that continues | Otherwise | Citation | Status
  - Ids DC-01, DC-02 ... in the order asked. One idea per question, in plain words, answerable
    by the user without a worksheet.
  - Every path ends in exactly one of: "counts for the child tax credit", "counts for the
    credit for other dependents", or "does not count", with the reason in one sentence.
  - Cover every test that decides whether the person is a dependent at all, as a qualifying
    child or as a qualifying relative (relationship, age, residence, support, a joint return,
    citizenship or residence, the qualifying relative's gross income, cited by its T-SCOPE-05
    id), and the identification number each credit needs.
  - List separately the situations where the app must refuse rather than ask, each with its
    class R reason: for example a child whom more than one person could claim (the
    tie-breaker rules), or a dependent who is also someone else's dependent.

Part B. Questions, each answered with a citation:
  1. Schedule 8812 Part II-B (three or more qualifying children): which amounts it takes,
     with their 2026 line numbers; where each comes from for a household in the frame (which
     W-2 boxes, for each spouse on a joint return); whether Additional Medicare Tax or the
     earned income credit enters; and when Part II-B gives more than Part II-A. Check H51
     against the cited text. If H51's worksheet needs a change, make it as its own commit with
     the citation and say so in the report (never silently).
  2. Credit Limit Worksheet A (2026), line 4: what it holds, and whether it can be anything
     but zero for a household in the frame.
  3. The identification rules: which filers must have a Social Security number valid for
     employment for the child tax credit, and by when; what a joint return needs when one
     spouse has an ITIN instead; what the credit for other dependents needs instead; and the
     yes/no questions the app should ask the filers about this (draft wording).
  4. Schedule 3-A (your T-SCOPE-01 row B-18): who must reduce the refunded part of the
     additional child tax credit, what "qualified alien" means and where it is defined, and
     one set of filer questions (draft wording) that settles both this and question 3, so the
     app asks once.

Part C. Open questions, and anything you could not settle, each with what is missing.

Done when: Parts A to C are complete; pnpm test:hand and pnpm test:reference still pass; the
work is committed on your own branch (not merged); and you report in the AGENTS.md format,
with the number of checklist questions and the count of statements by status.

Do not: decide the screen design or the final wording (T-APP-04 and T-SCOPE-06 do); open the
excluded paths; guess. A test you cannot cite is UNVERIFIED.
```
