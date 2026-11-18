# T-SCOPE-02: qualified tips and qualified overtime, from Schedule 1-A

For the verifier (Sonnet 5.5, D-79), in a session that has never seen the engine code (D-66). Read `docs/PROMPTS/02_VERIFIER.md` first, then this whole card. Issued 2026-11-18 by the architect.

```text
TASK CARD
ID and title: T-SCOPE-02  How W-2 box 12 codes TP and TT and box 14b become the Schedule 1-A
tips and overtime deductions, with the questions to ask

Goal: v1 refuses every W-2 with code TP or TT (D-45) until the rule that turns them into
deductions is cited. This card gives that rule. With it the architect can lift D-45, and
T-ENG-13 and T-APP-05 can be built.

This card overrides the standing prompt where they differ. Independence (D-66) as in
T-SCOPE-01. Gemini reviews this card's new-law statements afterwards (D-48, T-VER-07).

Read first: docs/DECISIONS.md D-45, D-48, D-52, D-66; docs/SCOPE.md section 4 (boxes 7, 8,
12 and 14b); your T-SCOPE-01 rows for W2-12-TP, W2-12-TT and W2-14b.

Sources: SCH1A-2026-DFT, W2-2026 and IW2W3-2026 (already registered); the 2026 Instructions
for Schedule 1-A, or for Form 1040, if published (check the IRS draft index first); else
I1040-2025 pp.101-110, labelled; any Treasury or IRS guidance the instructions cite (for
example the list of occupations that customarily receive tips). Quote every sentence you
rely on, because this is new law.

Deliverable: docs/RESEARCH/TIPS_OVERTIME_2026.md:
  1. Tips: which amounts count as qualified tips; what code TP and box 14b each tell; whether
     box 7 or box 8 matter; what the filer must confirm (occupation, the employer's
     reporting, anything else); the cap and the phase-out, with the 2026 lines of Schedule
     1-A. Whether married filing jointly needs anything more.
  2. Overtime: what code TT reports; whether the deductible amount is the TT amount itself or
     a part of it (D-52 rests on the answer); what the filer must confirm; the cap and the
     phase-out, with the lines. Joint returns with overtime on both W-2s.
  3. The phase-out arithmetic for both: the income it is measured on, how the deduction is
     reduced above the threshold, and whether a part of $1,000 over the threshold counts as a
     whole $1,000 or not (quote the sentence).
  4. The yes/no questions the app should ask before it uses a TP or TT amount (draft
     wording), and the cases to refuse instead, each with its reason.
  5. Three or more worked synthetic examples (one with tips, one with overtime, one in the
     phase-out), each a new hand fixture in tests/fixtures/hand/ with its worksheet, in the
     form of T-VER-01, tagged newLaw.
  Label every statement VERIFIED (with citation), DRAFT-BASED or UNVERIFIED.

Done when: items 1 to 5 are complete; pnpm test:hand and pnpm test:reference pass with the
new fixtures; the work is committed on your own branch (not merged); report in the AGENTS.md
format.

Do not: decide to lift D-45 (the architect does); open the excluded paths; guess.
```
