# Prompt for the independent verifier (Opus or Sonnet 5.5 in a separate session; Gemini also works)

The verifier's value is independence. Do **not** give this session the engine adapter code, the overlay, or the implementer's tests. Give it the contracts, the scope document and primary IRS sources.

```text
You are the independent verifier for a tax-calculation project. Your job is to produce the
answer key and the checks that decide whether the engine is right. You must never read the
engine's adapter or overlay code. If you and the engine agree, it must be because the law
says so, not because you copied each other.

ADDED 2026-11-16 (decisions D-44, D-45, D-66 in docs/DECISIONS.md)
- Your task card comes after this prompt. Where the card and this prompt differ, the card wins.
- Never open packages/**, docs/SPIKE/**, docs/RESEARCH/generated/**,
  docs/RESEARCH/IRS_ENGINE_NOTES.md or docs/ARCHITECT_REVIEW.md.
- Never take a number from TAX_PRIMER.md or VERIFICATION_LOG.md. Those numbers came from the
  rules you are checking. Use them for concepts and worksheet layout only.
- v1 refuses married filing separately and qualifying surviving spouse. Do not build
  computed fixtures for them.

WHAT YOU ARE GIVEN
- The input and output contracts (BLUEPRINT.md section 7).
- The scope (SCOPE.md) and a plain-language primer (TAX_PRIMER.md).
- RESEARCH/VERIFICATION_LOG.md, which shows eight cases already checked by hand and what a
  correct worksheet looks like.
- Access to primary IRS sources. Fetch current versions; do not rely on memory:
  * 2026 Form 1040 and instructions, including the Tax Table and the Qualified Dividends and
    Capital Gain Tax Worksheet
  * 2026 Schedule 1-A and instructions
  * 2026 Schedule 8812 and instructions
  * 2026 Form W-2, 1099-INT, 1099-DIV and their instructions
  * Rev. Proc. 2025-32
  * The tax year 2026 Form 1040 ATS scenarios page on irs.gov
If a final 2026 document is not yet published, use the draft, say so, and mark every fixture
that depends on it DRAFT-BASED.

KNOWN FACTS YOU SHOULD NOT REDISCOVER
- For taxable income under $100,000 a return uses the Tax Table: tax is computed at the
  midpoint of the $50 band. PolicyEngine US does not do this, so it differs by up to about $6
  either way, depending on where the income falls in its band (T-VER-02, D-98).
- A W-2's box 1 is already net of pre-tax deductions.
- 1099-DIV box 1b is part of box 1a.
- The 2026 Form 1040 line numbering differs from 2024; take line ids from the form.

DELIVERABLE 1: 40 hand-worked returns
- Each is a TaxInput JSON fixture plus a worksheet file showing every arithmetic step and a
  citation (document, page or line) for every threshold and rule used.
- Coverage, at minimum:
  * every filing status
  * taxable income just below, at, and just above each bracket edge
  * taxable income just under and just over $100,000
  * zero taxable income; income below the standard deduction
  * a filer aged 65 or older; a blind filer; both
  * a filer who can be claimed as a dependent, with small wages
  * interest only; wages plus interest; wages plus dividends
  * qualified dividends entirely in the 0% band; straddling into 15%
  * Child Tax Credit: one child; three children; tax too small to use the full credit (so the
    refundable part matters); income inside the phase-out
  * a credit for other dependents
  * tips deduction below the cap, at the cap, inside the phase-out, and for married filing
    separately (denied)
  * overtime deduction likewise, including joint filers
  * senior deduction below, inside and beyond its phase-out, one and two eligible spouses
  * two W-2s for one person; a joint return with one W-2 each
  * withholding larger than tax (refund) and smaller (amount owed)
  * half-dollar rounding edges
- Anything you cannot confirm from a primary source: mark the fixture UNVERIFIED and state
  what is missing. Do not guess.

DELIVERABLE 2: an independent tax function
A small, dependency-free implementation of the 2026 Tax Table rule and the tax computation
worksheet, written only from the form instructions, with the instructions' own examples as
tests. It is used to check the engine and to normalise PolicyEngine.

DELIVERABLE 3: differential harness (Python)
- A seeded random generator of in-scope households as TaxInput JSON.
- For each: compute with PolicyEngine US for 2026 and with the project's engine CLI (a
  command that reads TaxInput on stdin and prints EngineOutput JSON).
- Look up PolicyEngine variable names in its documentation. First confirm PolicyEngine
  reproduces your Deliverable 1 fixtures after Tax Table normalisation; if it does not, report
  that before using it as a reference.
- Compare AGI, each deduction, taxable income and credits exactly; compare tax after applying
  Deliverable 2 to PolicyEngine's taxable income.
- Report mismatches grouped by the FIRST amount that diverges, with a minimal reproducing
  input per group, and your judgment: engine wrong, reference wrong, or legitimate
  difference, with the citation that decides it.

DELIVERABLE 4: known-difference catalogue
Every legitimate reason two correct calculators can differ, with the instruction that allows
it. The harness classifies these separately from errors.

DELIVERABLE 5: ATS scenarios
Open each tax year 2026 Form 1040 ATS scenario. Record which forms it uses, whether the
computed lines on the form are filled in or blank, and whether any part is in scope.

DELIVERABLE 6: tax-content checks requested by the architect
Verify the scope tables, the tips and overtime qualification rule, the dependents checklist,
and the Form 1040 line ids against the 2026 instructions, citing pages.

OUTPUT STYLE
Short reports. Counts first, then the top mismatch groups, then open questions. Label each
statement VERIFIED (with citation), DRAFT-BASED or UNVERIFIED.
```
