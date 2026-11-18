# T-ENG-12: property tests

Issued and implemented 2026-11-18 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-12  Property tests (BLUEPRINT layer L4)

Goal: Five properties of the return hold for every household, not only the 68 hand fixtures.
Each passes on 1,000 seeded households (TASKS). No answer key is involved: a property compares
the engine with itself (AGENTS.md Never 12).

The five properties (BLUEPRINT 12, L4), stated on the contract's amount fields:
P1 More withholding never lowers the refund. Raising a W-2's box 2, or a 1099's box 4, never
   lowers `refund` and never raises `amountOwed`. Withholding is a payment, so it changes no
   amount before the payments: `totalTax` and everything above it stay the same.
P2 More wages never lowers total income. Raising a W-2's box 1, or adding a W-2, never lowers
   `wages` or `totalIncome`.
P3 Zero taxable income means zero tax. When `taxableIncome` is 0, `taxBeforeCredits` and
   `totalTax` are 0.
P4 Refund and amount owed are never both positive, and `refund − amountOwed =
   totalPayments − totalTax`.
P5 A refused input never yields a number. Whenever the guard refuses, there are no amounts,
   no trace, and the engine is not used: computeReturn, traceReturn, the Worker's handler and
   engine-cli's run(), with any guard that refuses (a random one, and the shipped one).

Read first: BLUEPRINT 12 (L4); D-60, D-101, D-104, D-107, D-108; SCOPE.md section 3;
tools/audit/rounding.mjs roundingHousehold (the v1 household shape).

Design:
1. tests/properties/, beside the other cross-package tests, since P5 covers engine-cli and the
   Worker too. One file per property, so Vitest runs them in parallel.
2. generate.mjs, with the mulberry32 generator of tools/audit/households.mjs:
   - v1Household(seed, scale): a household of the kind v1 accepts, as roundingHousehold
     defines it (single, joint or head of household; up to three W-2s; 1099-INT and 1099-DIV
     with cents; seniors, blindness, children, other dependents, a dependent filer without
     1099s). It has no tips or overtime codes, no box 2a (D-45, D-101) and no box 12 entries.
     Two differences from roundingHousehold, both valid v1 answers: on a joint return a 1099
     may be the spouse's or held jointly, and a senior may answer no to the senior deduction.
     scale "low" keeps income near the standard deduction, so P3's premise often holds.
   - anyTaxInput(seed): any input the contract accepts, including what v1 refuses: every
     filing status, box 12 codes, tips, box 2a, spouse documents. It is for P5.
   Every generated input must pass validateTaxInput.
3. P1 to P4 run on v1 households with a guard that refuses nothing, as the other engine tests
   do until T-ENG-07; once the guard exists they should run through it. P3 counts how often its
   premise held and fails below 300 of the 1,000. P4 needs more than 100 refunds and more than
   100 amounts owed. Each property counts its runs and fails unless there were exactly 1,000. A
   failure names the seed, so it can be rerun. Each property has a time budget of its own
   (PROPERTY_TIMEOUT_MS), because 1,000 full computes take 20 to 45 s. It is a budget, not a
   tolerance on any value.
4. No shrinking: the failure message names the seed, and the seed gives the same input again.

Tests: pnpm test runs the five files.

Mutation check: each property must catch a fault planted in the code it guards. The planted
faults:
- the adapter adds box 2 to job income (P1);
- the adapter wraps box 1 at $100,000 (P2);
- line 16 is read from total income (P3);
- the refund is read from total payments (P4);
- computeReturn ignores refusals when there are notices, traceReturn ignores a single
  refusal, and the Worker builds the trace reader before refusing (P5).

Done when: the five pass with 1,000 runs each, from a clean checkout with the network blocked.

Do not: compare with an expected value of our own; put households v1 refuses into P1 to P4;
skip a household that fails.
```
