# Open questions

> **Answered 2026-11-16.** O-1 to O-12 are decided in `DECISIONS.md` (D-40 to D-49, refined in round 2 by D-70 to D-80). The name and domain (O-10) have a placeholder until week 4 (D-78). Still open: how many hours a week the owner can give. A-1 to A-12 are decided in D-50 to D-61. The factual unknowns U-1 to U-15 below are still open and assigned in `TASKS.md`.

## For the owner

Each has a recommended answer so that silence does not block work. Answer O-1 to O-6 on day 1 if possible.

| # | Question | Why it matters | Recommended answer |
|---|---|---|---|
| O-1 | Who is the first user: yourself and friends, or the public? | Sets how much legal and support work precedes launch | Private trial in January with people you know; public later |
| O-2 | Will the app be open source? | A privacy claim is far more credible when the code is public; it also changes the licensing constraints | Yes, publish the source. Decide the licence with a lawyer. |
| O-3 | Is it acceptable that the app works fully **without** any AI model, with models as an optional download? | The model is 2 GB or more, the calculation does not need it, and text PDFs can be read exactly by code. This changes the pitch from "a small AI reads your documents" to "nothing leaves your device; AI is an optional helper". | Yes |
| O-4 | If a model is offered, where do its files come from: your own site (strict "nothing but this site" policy, you pay for bandwidth) or a public model host (cheaper; the host sees that someone downloaded a model, never tax data)? | Privacy wording and hosting cost | Your own site if affordable; otherwise the public host with a plain statement |
| O-5 | Free or paid? | Affects legal classification questions and hosting choices | Free for the first season |
| O-6 | What disclaimer wording are you comfortable with? | Shown with every result | Start from `SCOPE.md` section 8; have a professional review before public launch |
| O-7 | Is "understand and check", with no filing and no filled-in official form, acceptable for v1? | A filled Form 1040 PDF looks like return preparation | Yes; add a line-by-line worksheet view that mirrors the form's line numbers |
| O-8 | Should v1 refuse above an income ceiling (200,000; 250,000 joint)? | Avoids untested high-income rules | Yes |
| O-9 | Is English-only acceptable for v1? | Spanish doubles the copy work | Yes |
| O-10 | Product name and domain | Needed for hosting and the service worker scope | Your call |
| O-11 | Will you use your own 2025 and 2026 documents as private test material? | Real layouts are the best extraction test | Yes, on your own machine only; never commit them |
| O-12 | Do you want the earned income credit in v1? | It is worth thousands to low-income users; without it they see a prominent "not calculated" notice | Add it right after v1 unless the schedule allows earlier |

## For the architect

Listed in `BLUEPRINT.md` section 17 (A-1 to A-12).

## Factual unknowns to look up (assigned in `TASKS.md`)

| # | Unknown | Task |
|---|---|---|
| U-1 | Exact rule turning W-2 box 12 TP, TT and box 14b into qualified tips and overtime | T-SCOPE-02 |
| U-2 | Meaning and handling of W-2 box 12 code TA | T-SCOPE-01 |
| U-3 | Dependent checklist for the 2026 child credit, including identification-number rules | T-SCOPE-03 |
| U-4 | Final 2026 Form 1040 line ids; what line 24b (Form 1062) and Schedule 3-A are | T-SCOPE-04 |
| U-5 | Unearned-income threshold for a filer who can be claimed as a dependent | T-SCOPE-05 |
| U-6 | The 2026 figure for the IRS fact tagged 2025 (`/odcDependentGrossIncomeThreshold`, 5,200) | T-SCOPE-05 |
| U-7 | Whether upstream rounding matches the form's whole-dollar conventions | T-ENG-05 |
| U-8 | Whether the IRS ATS scenarios contain computed answers | T-VER-05 |
| U-9 | Whether capital gain distributions (1099-DIV box 2a) compute correctly through `/longTermCapitalGainsIncome` | T-VER-01 fixtures |
| U-10 | Phone performance of the engine and of any model | T-ENG-11, T-RT-01 |
| U-11 | Gemma licence terms for hosting weights | T-LCH-05 |
| U-12 | 2027 filing-season opening date and filing deadline | T-SCOPE-05 |
| U-13 | Why the engine reports 1,013 paths when the files define 1,012 facts | **Answered 2026-11-17** in the T-ENG-01 review: the extra path is the graph root `/`. All 1,012 `<Fact>` paths in the merged dictionary are present in the engine, none missing. |
| U-14 | Why `explainAndSolve('/totalTax')` did not return | optional |
| U-15 | Whether Direct File's 2024 XML loads in the 3.1 engine | optional |
