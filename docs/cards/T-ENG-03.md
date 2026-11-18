# T-ENG-03: adapter (TaxInput to fact writes)

Issued and implemented 2026-11-17 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-03  Adapter (Option A): TaxInput to fact writes

Goal: One function turns a validated TaxInput (packages/contracts) into an engine graph by
writing every row of packages/engine/closure-inputs.json, so every total is complete.

Read first: D-50, D-53, D-58, D-96, D-99, D-100, D-101; closure-inputs.json; IRS_ENGINE_NOTES
sections 3, 5 and 6; packages/contracts.

Design:
1. src/adapter.ts exports graphForTaxInput(engine, input) and writeTaxInput(graph, input).
   They walk closure-inputs.json row by row: an input row uses the rule coded for its path, a
   fixed row writes its value (once per W-2 for /jobs/* members), an empty row writes an empty
   collection (add one item, delete it), an absent row writes nothing. At load, the module
   checks that it has a rule for every input row and no rule for anything else.
2. Each W-2 becomes one /jobs item with an id derived from its position; the result maps W-2
   ids to job ids, for the trace (T-ENG-08).
3. Money goes in as decimal strings made from integer cents by string operations (D-58,
   src/money.ts). A negative, fractional or unsafe amount stops the write.
4. The adapter does not validate the contract. packages/engine has no runtime dependency
   (AGENTS.md Always 7), so it imports only the contract's types; the caller (Worker, CLI)
   runs validateTaxInput first. Where the adapter relies on a rule, it checks it: 1099-DIV
   box 1b above box 1a stops the write.
5. Not here: refusals (T-ENG-07), withholding and refund (T-ENG-06), the missing-field list
   (T-ENG-09), EngineOutput (T-ENG-10).

Tests (offline, deterministic), in pnpm test:
- the adapter's rules cover exactly the input rows of the table;
- spike cases A, B, C, E-correct and G written as TaxInput give the provisional V-01 values
  (D-65). D (tips) and F (overtime) cannot be written while D-45 holds: a W-2 with code TP or
  TT gives zero tips and overtime. E-naive is the wrong mapping by design;
- every closure input and the three totals are complete for every hand fixture and every
  spike TaxInput, including one with no W-2;
- for each hand fixture the guard would not refuse for codes TP or TT or 1099-DIV box 2a,
  wages, interest, dividends, total income and AGI equal the verifier's expected values;
- D-96 (b): spouse answers reach the engine only on a joint return; the senior election needs
  the answer and a valid SSN (D-101 b); W-2 owners map to self and spouse;
- bad money and box 1b above box 1a stop the write with the field named.

Done when: the tests pass from a clean checkout with the network blocked.

Do not: compute any tax amount in the adapter; read a fact back to decide what to write;
refuse anything.
```
