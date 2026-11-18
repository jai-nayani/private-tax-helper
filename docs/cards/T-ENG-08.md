# T-ENG-08: trace

Issued and implemented 2026-11-18 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-08  Trace: how the engine reached an amount

Goal: For any of the 24 output amounts, a tree of the facts the engine actually used, with
their values, built from our own reading of the dictionary. It is what the "why" view
(T-EXP-03), the templates (T-EXP-02) and the optional model (D-81: the model sees only the
trace) read. It never shows estimator machinery, and never a number for a refused input.

Read first: BLUEPRINT 6.9; D-50, D-81, D-96 (d), D-101, D-104, D-105; closure-inputs.json;
tools/audit/dictionary-graph.mjs; IRS_ENGINE_NOTES (explainAndSolve trap).

Findings that set the design:
- The engine's own graph.explain('/agi') returns a full tree, but took 4.3 s for one mid-level
  fact and shares no subtrees; explainAndSolve('/totalTax') never returned in the spike. Not
  usable in a Worker.
- getCollectionIds works on filtered collections (/jobsAssignedToSelf).
- D-96 (d): some self-employment lines throw "Division by zero" when read on their own, so the
  trace reads only facts on the branch the engine took.

Design:
1. Our dictionary reader moves from tools/audit/dictionary-graph.mjs into
   packages/engine/src/dictionary-graph.ts (TypeScript, no Node built-ins, so it runs in the
   Worker). tools/audit/dictionary-graph.mjs keeps only what reads files and re-exports the
   rest, so there is one reader. Proof that nothing changed: every test that uses it, and
   `pnpm audit:closure` rewrites docs/reports/T-ENG-04-audit.md byte for byte.
2. src/trace.ts. traceReturn(engine, dictionary, input, field, { depth = 3 }, guard =
   scopeGuard) runs the guard first, like computeReturn: a refusal gives no trace. Otherwise
   it builds the graph with the adapter and returns the tree for the amount's fact
   (AMOUNT_FACTS). traceGraph(graph, dictionary, path, options) is the same walk on a graph.
3. The walk follows the formula of each fact, with collection items resolved to their ids:
   - Switch: each case's condition is evaluated in order from the values of its facts (Not,
     All, Any, comparisons, IsComplete; a sum or difference inside a comparison is worked out
     exactly, only to choose the branch, as Schedule SE line 4c needs; anything else stops the
     walk with an error). The
     condition facts up to the first true case, and the facts of that case's result, are the
     children. Facts on other branches are never read. When the case's result is one fact or
     a constant, its value must equal the fact's value, or the walk stops: a check that the
     trace took the engine's branch.
   - CollectionSum over a collection or a filtered view: one child per item.
   - Constants are children of kind "constant", with their text.
   - A writable fact is a leaf: kind "input" with the TaxInput fields it is written from
     (closure-inputs.json; for W-2 members, the W-2's own position), or kind "fixed" with its
     basis. A fact not in the table stops the walk. A fixed row of basis "device" (how a W-2
     is fed, D-50) is left out: it is not a fact about the household.
   - /jobs/*/income is a leaf of kind "input" from that W-2's box 1: under the D-50 device the
     engine's job income equals box 1 (T-ENG-04, 300 households), and its formula (pay
     periods, projections) is estimator machinery the user never sees.
   - Each fact is expanded once and shared; depth only limits the tree that is returned
     (truncated marks a cut).
4. A node for one of the 24 amounts also carries the amount as the output shows it (the
   field and the rounded cents, D-104), so text built from the trace can quote it.
5. The trace carries no document text: paths, values, TaxInput field pointers by position.
   TraceNode joins packages/contracts (schema, generated type, validator).

Tests (offline, deterministic), in pnpm test:
- the reader: the existing tests that use it, unchanged; byte-identical T-ENG-04 report;
- case C as a TaxInput: the trace of /totalTax to depth 3 equals a reviewed snapshot,
  labelled as a regression snapshot (D-65);
- every one of the 24 amounts for every hand fixture and the spike TaxInputs: the walk
  completes on every taken branch; every node validates against the contract; no fixed row
  of basis "device" appears, and the only /jobs/* members are income, withholding and the
  refused tips and overtime members (fixed at zero); every input's fields name TaxInput
  fields; each amount node's rounded value equals computeReturn's; no document id or name
  appears;
- conditions on a made-up dictionary: sums, differences, enumerations, numbers written
  differently, Not, All, Any; a later case is never read; an unknown condition stops;
- refused input gives no trace and never touches the engine;
- the Switch check stops a walk that takes the wrong branch (a dictionary with one condition
  inverted).

Done when: the tests pass from a clean checkout with the network blocked.

Do not: call graph.explain or explainAndSolve; read a fact on a branch the engine did not
take; put document text (names, ids typed by the user) in the trace; write labels or form
lines (T-EXP-01).
```
