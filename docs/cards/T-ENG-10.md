# T-ENG-10: output mapping and engine-cli

Issued and implemented 2026-11-18 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-10  Output mapping (computeReturn) and engine-cli

Goal: One function turns a validated TaxInput into the contract's EngineOutput, with the 24
amounts each rounded as a whole-dollar filer rounds them (D-97, D-102). A command-line program
reads TaxInput JSON on stdin and writes EngineOutput JSON on stdout, for the differential
harness (T-VER-03).

Read first: D-44 to D-46, D-53, D-97, D-99 to D-103; packages/contracts (Amounts, Finding,
EngineInfo, EngineOutput); BLUEPRINT 6.5 to 6.7; closure-inputs.json; RESEARCH/
FORM_1040_2026_LINES.md; tests/fixtures/hand/README.md (field names and lines).

Design:
1. packages/engine/src/compute.ts: computeReturn(engine, input, info, guard = scopeGuard).
   It runs the guard first. Any refusal gives status "refused" with no amounts, and the engine
   is not touched (AGENTS.md Never 8). Otherwise the adapter builds the graph and each amount
   is read from one fact, as a decimal string, turned into integer cents by string operations,
   and rounded half up to whole dollars (I1040-2025 p.23: drop under 50 cents, raise 50 to 99
   cents). A fact that is incomplete or not a non-negative two-decimal amount stops the call
   with an EngineError naming it. The status "incomplete" and the missing list belong to
   T-ENG-09; with a validated TaxInput the adapter writes every closure input, so an
   incomplete amount here is a defect.
2. Amount to fact, one fact each:
     wages /jobsIncomeTotal (line 1a); taxableInterest /taxableInterestIncome (2b);
     taxExemptInterest /taxExemptInterestIncome (2a); ordinaryDividends /totalOrdinaryDividends
     (3b, new overlay fact); qualifiedDividends /qualifiedDividendsIncome (3a);
     capitalGainDistributions /longTermCapitalGainsIncome (7a; zero for every household the
     guard lets through while box 2a is refused, D-101); totalIncome /incomeTotal (9);
     adjustments /adjustmentsToIncome (10); agi /agi (11a); standardDeduction /standardDeduction
     (12e); tipsDeduction /qualifiedTipDeduction; overtimeDeduction
     /overtimeCompensationDeduction; seniorDeduction /seniorDeduction; totalDeductions
     /totalDeductions (14); taxableIncome /taxableIncome (15); taxBeforeCredits
     /tentativeTaxFromTaxableIncome (16); nonrefundableChildAndDependentCredits /totalCtcAndOdc
     (19); totalTax /totalTax (24a); withholdingW2 and withholding1099, totalPayments, refund
     and amountOwed from the T-ENG-06 overlay (25a, 25b, 33, 34, 37); additionalChildTaxCredit
     /additionalCtc (28).
   Line ids are the draft form's (T-SCOPE-04); they are not in the contract.
3. rules-overlay/incomeLines.xml: /totalOrdinaryDividends = /ordinaryDividendsIncome +
   /qualifiedDividendsIncome, which is the 1099-DIV box 1a total (line 3b), because the adapter
   writes box 1a minus box 1b to the first (AGENTS.md Always 4). It keeps the cents like the
   other income lines.
4. assumedZero: the closure-inputs.json rows whose basis is refused, conservative or
   unclassified (statements about the household the user was not asked). Device rows (how a
   W-2 is fed) and policy rows (decisions shown as notices, D-46) are not listed. Empty when
   the engine did not run.
5. src/scope-guard.ts holds the guard until T-ENG-07 builds it: it refuses every input with
   SCOPE-GUARD-PENDING. So until then the program prints no amounts for any input. Tests of
   the amounts pass a guard of their own that refuses nothing and only use the fixtures the
   verifier did not tag scopePending.
6. engineInfoFromMeta(meta, appVersion) fills EngineInfo from dist/dictionary.meta.json.
7. packages/engine-cli: src/run.ts (no I/O: text in, text out, exit code) and
   bin/engine-cli.mjs (stdin, the built dictionary, stdout). It validates the TaxInput with
   packages/contracts first (exit 2 naming each field on failure) and validates its own
   EngineOutput before printing. --lines reads one TaxInput per line and writes one
   EngineOutput per line, loading the engine once. Root script: pnpm engine-cli.

Tests (offline, deterministic), in pnpm test:
- money: decimal to cents and half-up rounding, including 0.49, 0.50 and bad formats;
- every amount fact lies in the closure of the closure-inputs roots, so the adapter writes all
  their inputs;
- the 59 fixtures the verifier did not tag scopePending, with a guard that refuses nothing:
  status ok, the output validates against the contract, and all 24 amounts equal the expected
  values, except H51's additional child tax credit, total payments and refund, which differ by
  exactly the T-ENG-15 gap. This covers the rounding fixtures H64 to H66 and H45 line 16;
- identities on those outputs: total payments = withholding + additional child tax credit;
  refund minus amount owed = total payments minus total tax; never both above zero;
- a refusing guard: status refused, no amounts, nothing assumed, the engine never touched;
  the shipped guard refuses every one of the 68 fixtures;
- an incomplete amount and a bad engine value stop with the fact named;
- the program: a fixture on stdin gives a valid refused EngineOutput and exit 0; bad JSON and
  a TaxInput the contract rejects give exit 2 and name the problem; --lines gives one output
  per line; run() with a guard that refuses nothing gives the fixture's amounts.

Done when: the tests pass from a clean checkout with the network blocked.

Do not: compute any amount outside the engine (rounding a line is the only change, D-97);
show upstream /totalOwed or /totalRefund; build the scope guard (T-ENG-07) or the missing
list (T-ENG-09); fix the engine's rounding of totals (T-ENG-05).
```
