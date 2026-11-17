# T-VER-01: hand-worked returns (the answer key)

For the verifier (Sonnet 5.5, decision D-79), in a session that has never seen the engine code. Paste the block in `docs/PROMPTS/02_VERIFIER.md` first, then this whole card. Do T-VER-02 first. Issued 2026-11-16 by the architect.

```text
TASK CARD
ID and title: T-VER-01  About 40 hand-worked 2026 returns with worksheets and citations

Goal: A set of synthetic households, each with its inputs, the amounts a correctly prepared
2026 federal return would show, and a worksheet that derives every amount from cited IRS
primary sources.

Why it matters: These fixtures are the project's answer key. The engine is right when it
matches them, so they must owe nothing to the engine. A fixture that cannot be traced to a
primary source is worse than no fixture.

This card overrides the standing prompt where they differ. In particular, the coverage list
below replaces the one in the standing prompt.

Independence rules (decision D-66):
- Never open packages/**, docs/SPIKE/**, docs/RESEARCH/generated/**,
  docs/RESEARCH/IRS_ENGINE_NOTES.md or docs/ARCHITECT_REVIEW.md. Do not run the engine or the
  spike, and do not look at its results.
- Never take a number from docs/TAX_PRIMER.md or docs/RESEARCH/VERIFICATION_LOG.md. Use them
  for concepts and for the look of a worksheet only.
- Every threshold, rate, limit and rule in a worksheet is cited to a primary source you have
  open: source id, page or section, and line. For anything new in 2026 law, also quote the
  sentence you relied on.

Read first:
- docs/DECISIONS.md: D-44, D-45, D-46, D-58, D-60, D-62, D-65, D-66
- docs/SCOPE.md, including the banner at the top
- tests/reference/tax2026/README.md and tests/sources/SOURCES.md (your own output from
  T-VER-02)

Primary sources to fetch, in addition to those already in tests/sources/SOURCES.md:
- 2026 Form 1040 and its instructions (standard deduction chart and worksheets, the
  dependent's standard deduction worksheet, rounding, line instructions)
- 2026 Schedule 1-A and instructions (tips, overtime, senior deduction)
- 2026 Schedule 8812 and instructions (child tax credit, credit for other dependents,
  additional child tax credit, Parts II-A and II-B)
- 2026 Schedule B instructions
- 2026 Form W-2, Form 1099-INT and Form 1099-DIV and their instructions
- Rev. Proc. 2025-32
Add each to tests/sources/SOURCES.md as in T-VER-02 (draft or final, date, SHA-256). If a
final 2026 document is not published, use the draft and mark every fixture that depends on it
DRAFT-BASED.

Which households are allowed (every fixture must satisfy all of these):
- Tax year 2026, federal only, standard deduction.
- Filing status single, married filing jointly, or head of household. For head of household,
  assume the person qualifies and say so.
- Income only from Form W-2 box 1, Form 1099-INT and Form 1099-DIV.
- Below the v1 income ceiling in D-60, with room to spare: AGI, each person's Medicare wages,
  and no Additional Medicare Tax withheld.
- None of the "refuse" (R) situations in docs/SCOPE.md applies.
- None of the "conservative" (C) situations in docs/SCOPE.md applies. In particular the
  household must NOT be eligible for the earned income credit, because v1 does not compute
  it. Each worksheet states in one line why the household is not eligible, with the citation.
- All people, employers and payers are obviously fictional. No real names or numbers.
- Use whole-dollar inputs, except in the rounding fixtures.

Coverage. One fixture may cover several rows. Aim for about 40; go above that if the list
needs it. Do not drop a row silently: list any you could not cover.
 A. The tax line (use your T-VER-02 function as a second route, and for taxable income in
    the Tax Table's range also cite the printed table row if it is published)
    - for each of the three filing statuses: taxable income just below, exactly at, and just
      above each bracket edge that a household under the ceiling can reach
    - taxable income just below and just above the top of the Tax Table, for each status
    - the lowest rows of the Tax Table; zero taxable income; income below the standard
      deduction with tax withheld
 B. The person
    - age 65 or older; blind; both; a joint return with one spouse 65 or older
    - a filer who can be claimed as a dependent, with small wages, on each branch of the
      dependent's standard deduction worksheet
 C. Income
    - interest only, using 1099-INT boxes 1 and 3; wages with interest that includes
      tax-exempt interest (box 8)
    - wages with dividends none of which are qualified
    - qualified dividends entirely in the 0% band; straddling into 15%; with taxable income
      above the Tax Table's range
    - two fixtures with 1099-DIV box 2a capital gain distributions and no other capital
      gains. Tag these `scopePending`: they settle whether v1 can support box 2a.
 D. Credits
    - Child Tax Credit with one child; with three children
    - tax too small to use the whole credit, so the refundable additional child tax credit
      matters (Schedule 8812 Part II-A)
    - three or more children where Part II-B gives a larger refundable amount than Part II-A,
      with W-2 boxes 4 and 6 that are not simply a fixed percentage of box 1. If no in-scope
      household can reach this, explain why with the citation instead.
    - credit for other dependents alone; together with the Child Tax Credit
 E. Deductions new for 2026 (tag every one of these `newLaw`)
    - senior deduction: below, inside and beyond its phase-out; a joint return with one
      eligible spouse and with two
    - qualified tips: below the cap, at the cap, and inside the phase-out
    - qualified overtime: below the cap, at the cap, and on a joint return
    - tips and overtime on the same return
    Tips and overtime fixtures must show exactly how W-2 box 12 codes TP and TT and box 14b
    lead to the deductible amount, quoting the Schedule 1-A instructions. v1 refuses these
    codes until that rule is cited (D-45), so also tag them `scopePending`.
 F. Payments
    - withholding larger than the tax (refund) and smaller (amount owed)
    - federal withholding on a 1099 (box 4)
    - two W-2s for one person; a joint return with one W-2 each
 G. Rounding: three fixtures with cents in the inputs, placed so that the form's rounding
    instructions decide the result. Quote those instructions. If the instructions permit
    more than one correct result, give each and say which choice produces it.

Files, all under tests/fixtures/hand/:
1. One JSON file per fixture, Hnn.json:
   {
     "fixtureId": "H01",
     "title": "<one line>",
     "tags": ["single", "bracket-edge", ...],        // include newLaw / scopePending when they apply
     "status": "VERIFIED" | "DRAFT-BASED" | "UNVERIFIED",
     "unverified": ["<what is missing>", ...],
     "sources": ["<source ids from tests/sources/SOURCES.md>"],
     "input": { ... },
     "expected": { ... }
   }
   "input" follows this shape. All money is integer cents.
     schemaVersion: 1, taxYear: 2026,
     filingStatus: "single" | "marriedFilingJointly" | "headOfHousehold",
     primary: { age65OrOlder, blind, claimedOnAnotherReturn, hasValidSsn,
                seniorDeductionEligible? }   // booleans
     spouse: the same fields; present only on a joint return
     dependents: { childTaxCreditChildren: <count>, otherDependents: <count> }
     w2s: [ { id, owner: "primary" | "spouse", box1Wages, box2FederalWithheld, box3SsWages,
              box4SsWithheld, box5MedicareWages, box6MedicareWithheld, box7SsTips?,
              box12: [ { code, amount } ], box13: { statutoryEmployee, retirementPlan,
              thirdPartySickPay }, box14b?, tipsQualify?, overtimeQualifies? } ]
     f1099Int: [ { id, owner: "primary" | "spouse" | "joint", box1Interest,
                   box3TreasuryInterest?, box4FederalWithheld?, box8TaxExemptInterest? } ]
     f1099Div: [ { id, owner, box1aOrdinary, box1bQualified, box2aCapGainDistributions?,
                   box4FederalWithheld?, box12ExemptInterestDividends? } ]
   These box numbers come from the project's draft contract and are not yet checked. If the
   2026 form numbers a box differently, use the 2026 form in your worksheet and report the
   difference; keep the field names above.
   "expected" holds the amounts a correct return shows, in integer cents:
     wages, taxableInterest, taxExemptInterest, ordinaryDividends (the total, which includes
     the qualified part), qualifiedDividends, capitalGainDistributions, totalIncome,
     adjustments, agi, standardDeduction (including the additions for age and blindness),
     tipsDeduction, overtimeDeduction, seniorDeduction, totalDeductions, taxableIncome,
     taxBeforeCredits, nonrefundableChildAndDependentCredits, totalTax, withholdingW2,
     withholding1099, additionalChildTaxCredit, totalPayments, refund, amountOwed
   plus "formLines": for each amount, the 2026 form or schedule and line number where it
   appears, read from the form itself. Leave a line id out, and say so, if you could not
   confirm it.
2. One worksheet per fixture, Hnn.worksheet.md: the household in two sentences; then every
   arithmetic step from the documents to the refund or amount owed, in order, each step with
   its citation; then the one-line statements required above (not eligible for the earned
   income credit, no class C item applies).
3. INDEX.md: a table of fixtures against the coverage rows A to G, the status of each, and
   the rows not covered with the reason.

Checks to run on your own work before reporting:
- Recompute each fixture's tax with tests/reference/tax2026 and confirm it equals the
  worksheet's figure.
- A script (tests/fixtures/hand/check.mjs, Node built-ins only) that validates every JSON
  file against the shape above, checks that all money values are integers, that refund and
  amountOwed are never both positive, that totalPayments minus totalTax equals refund minus
  amountOwed, and that every source id exists in SOURCES.md.

Do not:
- Write a figure you cannot cite. Mark the fixture UNVERIFIED and say what is missing.
- Use the engine, the spike, PolicyEngine or any tax software to obtain or confirm an
  expected value. PolicyEngine comes later, in a separate task, and is itself under test.
- Build fixtures for married filing separately or qualifying surviving spouse.
- Settle a doubtful point by choosing the answer you expect the software to give.

Acceptance criteria:
- `node tests/fixtures/hand/check.mjs` passes.
- Every row of the coverage list is covered or listed in INDEX.md with a reason.
- Every fixture is VERIFIED, DRAFT-BASED or UNVERIFIED, and each DRAFT-BASED one names the
  document that will settle it.
- Every `newLaw` worksheet quotes the sentences it relies on.

Out of scope for this card: comparing with the engine, the differential harness, the
dependents and head of household checklists, the scope tables.

Where to work: a git branch named `t-ver-01`, created from your T-VER-02 branch. Write only
under tests/fixtures/hand/ and tests/sources/. Commit there. Do not push and do not merge. If
you cannot write files, output each file in full in a fenced block headed by its path.

If blocked: deliver the fixtures you can fully cite, and list the rest with the document you
need. A smaller set that is fully cited is better than 40 with guesses.

Report (end with this, nothing after it):
TASK: T-VER-01
RESULT: done | partly done | blocked
COUNTS: <fixtures by status: VERIFIED, DRAFT-BASED, UNVERIFIED; how many newLaw; how many scopePending>
COVERAGE GAPS: <rows not covered, and why>
SOURCES USED: <id, title, draft or final, date>
DISAGREEMENTS WITH PROJECT DOCUMENTS: <any box number, rule or class in docs/SCOPE.md or docs/DECISIONS.md that a primary source contradicts>
NOT VERIFIED: <what, and why>
FILES: <added>
QUESTIONS FOR THE ARCHITECT: <numbered>

Size: L
```

## Addendum, 2026-11-17 (after the T-VER-02 review)

These points win over the card where they differ.

1. **Branch.** T-VER-02 is merged into `main` (merge `57b7685`). Create `t-ver-01` from `main`, not from the T-VER-02 branch.
2. **Rounding (D-97).** Every fixture's expected values follow a filer who rounds to whole dollars. Use the reference function's `rounding: 'dollars'` mode as the second route. Where a line adds several amounts, add them with their cents and round only the total (I1040-2025 p.23). In row G, give each result the instructions permit, and mark the whole-dollar one as the expected value.
3. **Draft sources (D-98).** The 2026 Tax Table and Tax Computation Worksheet are the draft Publication 1040 (2026). A fixture whose tax depends on them is DRAFT-BASED, settled by the final 2026 Instructions for Form 1040 (T-VER-09).
4. **Running the reference function.** `corepack pnpm test:reference` runs its Node tests, Python tests and cross-check. Vitest no longer picks up `tests/reference/`.
