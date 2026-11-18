# T-SCOPE-04: the 2026 Form 1040 line ids, from the form

For the verifier (Sonnet 5.5, D-79), in a session that has never seen the engine code (D-66). Read `docs/PROMPTS/02_VERIFIER.md` first, then this whole card. Issued 2026-11-18 by the architect.

```text
TASK CARD
ID and title: T-SCOPE-04  Every 2026 Form 1040 line the app names, read from the form

Goal: The app will name form lines on the result and "why" screens and in "compare with my
return" (T-APP-06, T-APP-10, T-EXP-01). AGENTS.md Always 10 allows line ids only from a
verified list. docs/RESEARCH/FORM_1040_2026_LINES.md was machine-read from a draft and has
16 ASSUMED entries.

This card overrides the standing prompt where they differ. Independence (D-66) as in
T-SCOPE-01. For independence, write your own list from the form first, and only then open
docs/RESEARCH/FORM_1040_2026_LINES.md to compare (it names engine facts; ignore that column).

Sources: the final 2026 Form 1040 if published, else F1040-2026-DFT (registered); the 2026
Schedules 1, 1-A, 2, 3 and 8812 as each line needs.

Deliverable: docs/RESEARCH/FORM_1040_2026_LINES_CHECKED.md:
  1. One row per line of Form 1040 pages 1 and 2: Line | Label as printed | Page | Source
     (source id and PDF page) | Status (VERIFIED from the final form, or DRAFT-BASED).
  2. Then a comparison with FORM_1040_2026_LINES.md: each line where the id or meaning
     differs, and each ASSUMED entry, resolved or not, with the reason.
  3. The lines of Schedule 1-A and Schedule 8812 that feed Form 1040 (the Schedule 1-A
     deduction, the child tax credit and credit for other dependents, and the additional
     child tax credit), with the same columns and the Form 1040 line each one feeds.

Done when: every line of the form has a row; every ASSUMED entry is resolved or named as
still open; the work is committed on your own branch (not merged); report in the AGENTS.md
format. Repeat this card when the final form is published, if it was not.

Do not: edit FORM_1040_2026_LINES.md (the architect folds your results in); guess.
```
