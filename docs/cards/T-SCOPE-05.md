# T-SCOPE-05: the remaining thresholds, with sources

For the verifier (Sonnet 5.5, D-79), in the same session as T-SCOPE-01 and under the same rules (D-66). Read `docs/PROMPTS/02_VERIFIER.md` first, then this whole card. Issued 2026-11-18 by the architect.

```text
TASK CARD
ID and title: T-SCOPE-05  The thresholds the scope guard and the checklists need, each cited

Goal: The D-60 income ceiling (and D-95) and several checks need amounts that nobody has cited
yet. Each must come from a primary source. D-60 takes effect only when this card is done.

This card overrides the standing prompt where they differ. Independence (D-66) as in
T-SCOPE-01.

Read first: docs/DECISIONS.md D-60 and D-95; docs/SCOPE.md section 3 (the ceiling and the
dependent filer rows) and section 4 (boxes 3 to 6).

Deliverable: docs/RESEARCH/THRESHOLDS_2026.md, one table, one row per threshold:
  Columns: Id | Threshold | Value | Applies to | Citation | Status | Note
Label each VERIFIED (with citation), DRAFT-BASED or UNVERIFIED (with what is missing). For a
statutory amount that is not indexed for inflation, say so and cite the Code section as well
as the form instructions.

  TH-01 Additional Medicare Tax (Form 8959): the threshold for each filing status (single,
        head of household, married filing jointly, and married filing separately for
        completeness). On a joint return, is the threshold compared with the couple's combined
        Medicare wages (D-95)? Quote the sentence.
  TH-02 Additional Medicare Tax withholding: the rule an employer follows (the wages above
        which it must withhold, whether per employer or in total, and the rate), and the
        regular employee Medicare rate, so the app can tell from boxes 5 and 6 whether
        Additional Medicare Tax was withheld.
  TH-03 Net investment income tax (Form 8960): the threshold for each filing status, and what
        "modified adjusted gross income" adds to AGI for a household with only wages,
        interest and dividends.
  TH-04 The 2026 Social Security wage base, from the Social Security Administration's own
        announcement, and the employee rate. The rule for the credit for excess Social
        Security tax when one person had more than one employer: where it goes on the return,
        and the cases in which it does not apply.
  TH-05 The 2026 amounts that decide whether a dependent's unearned income is taxed at the
        parents' rate (Form 8615), with the age, student and earned income tests.
  TH-06 The 2026 gross income limit for a qualifying relative.
  TH-07 The due date of 2026 returns, and the opening date of the filing season if the IRS
        has announced it (UNVERIFIED if not).

Done when: every row has a value, a citation and a status, SOURCES.md lists every new source,
and the work is committed on the same branch as T-SCOPE-01, reported together with it.

Do not: set the ceiling (D-60 is the architect's); use a figure from SCOPE.md, TAX_PRIMER.md
or VERIFICATION_LOG.md; guess.
```
