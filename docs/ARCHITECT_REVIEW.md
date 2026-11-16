# Architect review

Opus 5.5, 2026-11-16. Waiting on the owner's reply. Decisions here go into `DECISIONS.md` with status "Architect" in step 3.

**Spike:** `node merge-facts.mjs && node run-cases.mjs` → `ALL CASES PASS` (Node 24.22.1, dictionary load 272 ms). [VERIFIED]

**Note:** the kickoff's owner-answers section was blank, so O-1 to O-12 are unanswered (see Q10).

## a. Disagreements with the blueprint

**1. "Unmodified, zero patches" is the wrong goal (P2, 6.1, D-12).** Keep Option A and byte-identical vendor files, but drop "target: zero patches". The estimator approximates amounts that a return takes from documents. A new example [VERIFIED by reading]: the refundable child credit for three or more children (`/maximumActc`) uses Schedule 8812 lines 21 to 23. The rules build those lines from `/withheldFICA` = statutory rate × box-1 earned income (`taxCalculations.xml` 2300 to 2400), not from W-2 boxes 4 and 6. The income ceiling does not cover it (engine notes item 9 assumed it did). The affected case looks narrow: three or more children, earned income under roughly $5,100 and no earned income credit [ASSUMED, my arithmetic; added after the review]. A zero-patch target pushes toward workarounds like "overtime total = 3 × TT", which put invented numbers into the user's trace. **Instead:** every divergence is patched (recorded, cited, tested), refused, or shown to be conservative. The assumptions audit (T-ENG-04) decides whether Option A holds up, so it moves onto the week-1 critical path.

**2. "Explicit zeros" are not neutral (6.6, D-16).** For some inputs, the value we write is a statement about the user. The rules compute the earned income credit from `/eitcQualifyingChildren` and the age-25 flags, and add it to `/totalRefundableCredits` [VERIFIED: `credits.xml` 23, `eitc.xml`]. Writing the user's true age would silently put an unverified credit into the refund. Writing `false` is conservative, but we must disclose it. `/wantsStandardDeduction` must be `true`. **Instead:** a reviewed `closure-inputs.json` gives each of the 118 inputs its value, its source and its direction of error. A test fails if upstream adds an input that is not in the table.

**3. Refuse versus conservative (P3).** Keep both classes, with three changes. (i) Every class C item needs a cited argument, reviewed by the verifier, that ignoring it can only raise tax. (ii) A class C result is worded as a bound ("at most $X owed"). An overstated tax makes the user's correct return look wrong. (iii) The app checks arithmetic, not eligibility, so head of household needs a checklist like the one for dependents (risk 2).

**4. No model in v1 (P4, D-20).** I agree the model should be optional, and go further: no model and no OCR in v1. The runtime spike (T-RT-01) leaves week 1 because nothing in v1 depends on it (Q1).

**5. Gates.**
- *Day 2, "30 of 86 scenarios".* The IRS suite has 957 live assertions. 435 are withholding or W-4 outputs we never ship. Of the 522 return-level assertions, 22 are `assertOffset`, meaning a known difference between the IRS engine and its spreadsheet [VERIFIED by count]. A faithful port should reproduce 100%, so a shortfall measures our port, not the rules. **New gate (end of week 1):** every return-level assertion in each ported scenario reproduces exactly, offsets included. Withholding assertions are reported but do not gate. A TypeScript port of the 651-fact closure is not a realistic fallback within a month. Narrowing scope is.
- *Week 2, "99.9% of 5,000".* That tolerates five unexplained errors. **Instead:** zero unexplained mismatch classes. Sampling is stratified so each feature, bracket edge and phase-out is hit at least 50 times. A feature with an unresolved class is refused.
- *Week 3, extraction.* Scoring a parser on documents we generated ourselves proves little, and the confirm screen catches extraction errors. **Gate on:** every value shown for confirmation, a holdout set made by a different seat, and real documents in January.

**6. Four-week plan.** About 60 tasks, for one part-time owner relaying between three tools. **Instead:** a thin vertical slice by the end of week 2. It covers typed W-2 and 1099-INT entry, single and joint filers, the standard deduction, withholding, the refund, the scope guard and the result and "why" screens, offline in a browser. Then widen to 1099-DIV, child credits, the senior deduction, tips and overtime, and PDF text. Code complete in mid-December; private trial once final forms and real W-2s exist (late January or early February 2027). "Compare with my return" moves into v1. It is a few fields and a diff, and without it there is nothing to check (Q4).

**7. Ceiling on the wrong amount (A-11).** Additional Medicare Tax depends on Medicare wages (box 5), which often exceed box 1. Employers withhold the extra 0.9% regardless of filing status [ASSUMED; verifier cites the Form 8959 instructions]. **Also refuse** when any person's box 5 total is above the threshold, or when box 6 exceeds 1.45% of box 5.

**8. The pre-filled T-ENG-01 card treats engine output as expected values.** Its intermediate values come from `expected-output.txt`, the engine's own output. Only the hand-worked V-01 figures are expected values. The rest are labelled regression snapshots.

**9. Minor.** The "eight hand-checked returns" are seven plus a deliberate trap. All but one are in the 10–12% brackets, and all have `complete = false`. The 184,500 wage base needs a Social Security Administration source.

## b. Three risks the folder does not list

1. **Correlated error between "independent" seats.** The author, the architect and the likely verifier are all Claude models reading new 2026 law from draft instructions. A shared misreading would pass every gate. PolicyEngine's handling of the new provisions is untested (V-02 skipped them). **Mitigation:** fixtures quote their source sentence; a non-Claude model checks the new-law fixtures; a human preparer spot-checks ten (Q8, Q9).
2. **False reassurance.** The app redoes the arithmetic from the user's own answers. If someone wrongly claims head of household, an ineligible child, or tips, the app agrees with their wrong return, and that agreement reads as validation. **Mitigation:** eligibility checklists from the 2026 instructions; the result screen names which answers were the user's own and unchecked.
3. **Claims we cannot back.** Upstream calls the code draft, "not official IRS tools", and says taxpayers must not use it to estimate withholding [VERIFIED: `README.upstream.md`]. Copy built on "the IRS's own rules" suggests IRS backing. Also, "nothing leaves your device" is false against browser extensions, which CSP cannot restrict. **Mitigation:** the copy says "built on public-domain IRS code; not endorsed by the IRS" and "this app sends nothing"; we recommend a private window; both go to legal review.

## c. Decisions A-1 to A-12

| # | Decision |
|---|---|
| A-1 | Option A: each W-2 is an ended job. Patches are allowed and expected. |
| A-2 | Overlay written as XML facts. |
| A-3 | Patch `/jobs/*/deductibleOvertimeCompensation` to read TT directly once T-SCOPE-02 cites Schedule 1-A. Until then, codes TP and TT are refused. |
| A-4 | Explicit values from the reviewed `closure-inputs.json`, not blanket zeros. |
| A-5 | React, TypeScript and Vite. No component library, no external fonts. |
| A-6 | Extraction tiers 0 and 1 only. |
| A-7 | No model rewording in v1. |
| A-8 | Ship all 43 modules byte-identical. |
| A-9 | Integer cents as safe integers. Decimal strings made by string formatting, never float division. |
| A-10 | Checklists produce counts. Add a filing-status checklist for head of household. |
| A-11 | Refuse above the ceiling on AGI, box 5 or box 6. Thresholds apply only once cited. |
| A-12 | Engine runs in a Web Worker. |

## d. Questions for the owner

1. Should v1 ship with no AI model at all? *Recommended: yes; reconsider after launch.*
2. Will the code be open source? *Recommended: yes, under a permissive licence such as Apache-2.0, confirmed by a lawyer.*
3. Is a private trial in late January or early February 2027, with code complete in mid-December, acceptable? *Recommended: yes.*
4. Should "Compare with my return" move into v1? *Recommended: yes.*
5. Should v1 refuse married filing separately and qualifying surviving spouse? *Recommended: yes; both are rare and add rules to verify.*
6. Should v1 refuse codes TP and TT until the qualification rule is cited, which I expect in week 1? *Recommended: yes.*
7. Should the earned income credit stay out of v1, with a prominent notice (O-12)? *Recommended: yes; it is the first addition after v1.*
8. Is there budget for a human preparer to spot-check ten fixtures and the disclaimer? *Recommended: yes, a few hours.*
9. Should Gemini verify the new-2026-law fixtures? *Recommended: yes.*
10. Should the folder's recommended answers to O-1 to O-12 apply, except where questions 1, 5 and 7 differ? *Recommended: yes.*
