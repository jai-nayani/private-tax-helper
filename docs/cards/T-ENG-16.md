# T-ENG-16: standard deduction of a filer who can be claimed as a dependent (patch P-01)

Issued and implemented 2026-11-17 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-16  Standard deduction of a filer who can be claimed as a dependent (P-01)

Goal: The shipped dictionary limits the standard deduction of a filer who can be claimed as a
dependent by earned income + $450, as the law says, instead of total income + $450. The
vendored IRS files stay byte-identical.

Why it matters: T-ENG-04 found that /minimumStandardDeduction adds /incomeTotal. A dependent
filer with interest or dividends gets a larger deduction than the law allows, and so too little
tax. The verifier's H68 shows it: wages $9,000, interest $1,200, dividends $700; the return's
standard deduction is $9,450 and its tax $146. This is also the first patch, so the card builds
the mechanism D-50 and BLUEPRINT 6.1 step 4 describe.

Sources (all in tests/sources/, hashes in SOURCES.md):
- Rev. Proc. 2025-32 (final) p.18, section 3.14(2): for 2026 the standard deduction of an
  individual who may be claimed as a dependent cannot exceed the greater of $1,350 or the sum
  of $450 and the individual's earned income.
- Instructions for Form 1040 (2025, final) p.35, Standard Deduction Worksheet for Dependents:
  used when someone can claim you, or your spouse if filing jointly; its footnote says earned
  income is generally Form 1040 line 1z plus Schedule 1 lines 3, 6, 8r, 8t and 8u, minus
  Schedule 1 line 15. The 2026 instructions are not published (T-VER-09).
- Upstream /earnedIncomeTotal is earned self-employment income plus job income, for the
  primary filer and, on a joint return only, the spouse. In v1 self-employment is refused, so
  it is the sum of W-2 box 1, which is line 1z with lines 1b to 1i zero.

Steps:
1. packages/engine/rules-patches.json lists each patch: id, card, path, upstream module, the
   SHA-256 of the upstream fact's exact text, the replacement file, the change, the reason, the
   citations, the tests and the verifier's fixtures that exercise it.
2. packages/engine/rules-patches/P-01-minimumStandardDeduction.xml: a module holding one
   fact, the upstream formula with /earnedIncomeTotal in place of /incomeTotal. Its
   description cites the sources.
3. scripts/build-dictionary.mjs writes dist/dictionary.upstream.xml (the unmodified merge,
   byte-identical to the spike merge) and dist/dictionary.xml (the upstream merge with every
   patch applied). For each patch the build requires exactly one upstream fact with the path,
   whose text hashes to the recorded SHA-256, and a replacement holding exactly one fact with
   the same path; anything else stops the build. A comment marks each replaced fact. The
   metadata gives both hashes and each patch with its hashes and citation.
4. Readers: the product, the spike cases and test:irs read the shipped dictionary. The T-ENG-04
   audit reads the upstream one, because it audits the IRS rules and its G1b record must stay
   reproducible.
5. Record: IRS_ENGINE_NOTES section 7 row 15 and section 10, the engine README, TASKS, and a
   decision for the mechanism.

Tests (offline, deterministic):
- packages/engine/tests/patches.test.mjs, in pnpm test: the build rejects a wrong upstream
  hash, a missing or duplicated upstream fact, a replacement for another path, a replacement
  with two facts and two patches for one path; undoing each swap gives the upstream merge byte
  for byte; the closure of the totals has the same 741 facts and 125 inputs; on the verifier's
  dependent-filer fixtures (H34 to H38, H68) /agi, /standardDeduction, /totalDeductions,
  /taxableIncome and /totalTax equal the expected values, and on the upstream dictionary H68
  does not while H34 to H38 do.
- packages/engine/tests/patches.audit.mjs, in pnpm test:audit: the 300 synthetic households
  on both dictionaries. Every v1 amount is identical unless the filer is treated as a dependent
  and has income other than earned income; where they differ, the shipped standard deduction is
  lower and taxable income and total tax are not lower.

Done when: every suite passes from a clean checkout with the network blocked, test:irs still
passes 86 of 86 on the shipped dictionary, and the closure audit regenerates the same JSON.

Do not: edit vendor files; take an expected value from the engine; change any other fact.
```
