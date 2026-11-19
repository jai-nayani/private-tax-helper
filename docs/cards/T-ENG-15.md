# T-ENG-15: Schedule 8812 Part II-B from W-2 boxes 4 and 6

Issued and implemented 2026-11-19 by Claude, who is both architect and implementer (D-91), after D-113 decided "patch, not refuse". It gets the D-91 safeguards: own branch, a clean offline run, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-15  The additional child tax credit with three or more children: Schedule
8812 line 21 from W-2 boxes 4 and 6

Goal: With three or more children, Schedule 8812 Part II-B can give a larger additional child
tax credit than Part II-A. Line 21 is the Social Security and Medicare tax withheld, "Form(s)
W-2, boxes 4 and 6", both spouses' on a joint return (SCH8812-2026 p.2, final). Upstream
estimates it as 6.2% and 1.45% of earned income (box 1). A pre-tax deferral lowers box 1 but
not boxes 4 and 6, so upstream shows the credit low: H51 gives 1,725 where the verifier's
worksheet gives 1,929 (DEPENDENTS_2026.md B.1, which confirms H51). Until this lands, the
guard lets such households through with no notice (D-113).

Read first: AGENTS.md; docs/RESEARCH/IRS_ENGINE_NOTES.md sections 7 (rows 9 and 16) and 10;
D-50, D-53, D-60, D-95, D-97, D-99, D-103, D-113; DEPENDENTS_2026.md Part B.1;
rules-patches.json (P-01, P-02); rules-overlay/returnPayments.xml.

Design:
1. Overlay members /jobs/*/w2SocialSecurityTaxWithheld (box 4) and
   /jobs/*/w2MedicareTaxWithheld (box 6), written by the adapter from each W-2, in cents as
   decimal strings, as box 2 is (T-ENG-06).
2. Patch P-03 replaces /withheldFICA, whose only reader is /additionalMedicareTaxAndFICA
   (line 21): the two collection sums added with their cents and rounded once, as a filer who
   rounds writes line 21 (D-97; the verifier's work() rounds the same total). Upstream's
   estimate facts (/socialSecurityTaxesWithheld, /medicareTaxesWithheld) leave the closure.
3. Nothing else in Part II-B changes. Additional Medicare Tax on line 21 is zero for every
   household the guard lets through (D-60, D-95); line 22 is zero (self-employment refused);
   line 24 subtracts the earned income credit, which D-53 switches off. Excess Social Security
   tax (Schedule 3 line 11, class C, W2-4/excess) is also not subtracted, so the credit line can
   read high while the refund stays a bound (T-SCOPE-01 Part C, Lemma L4).
4. closure-inputs.json gains the two input rows; the T-ENG-04 classification, the T-ENG-05
   rounding audit and every "known gap" for H51 are updated, not loosened.

Tests: H51's 24 amounts equal the verifier's (the known gap removed); every hand fixture in
scope still matches; a patch test that box 4 and box 6 with cents are added and rounded once,
that both spouses' W-2s count, and that box 1 no longer moves line 21; the rounding audit with
no Part II-B exception; check:closure-inputs, audit:closure and audit:rounding regenerate their
reports with no unexplained change.

Done when: the tests pass from a clean checkout with the network blocked.

Do not: compute the earned income credit (D-46); change any expected value; edit the vendored
files (the patch goes through rules-patches.json, D-99).
```
