# T-ENG-04: estimator assumptions audit (gate G1b)

Issued and implemented 2026-11-17 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-04  Estimator assumptions audit (gate G1b)

Goal: Every fact in the closure of the v1 totals is classified as fine, handled by adapter,
needs overlay, needs patch or refused, with the evidence for each, and the number of patches
is known.

Why it matters: G1 showed that the bundle reproduces the IRS's own estimator scenarios. Those
are mid-year estimates. G1b asks whether each formula the v1 totals use still holds for a
finished 2026 return fed the way D-50 feeds it (each W-2 as a job that ran all year and ended
on 2026-12-31). D-50 allows patches but wants about ten at most.

Read first:
- AGENTS.md; docs/DECISIONS.md D-44 to D-53, D-60, D-62; docs/SCOPE.md sections 1 to 6
- docs/RESEARCH/IRS_ENGINE_NOTES.md sections 4 to 7
- docs/RESEARCH/generated/fact_inventory.json and liability_inputs.md (the 2026-11-16 inventory)

Definitions:
- Closure: every fact /totalTax, /totalOwed or /totalRefund depends on, directly or not,
  read from packages/engine/dist/dictionary.xml by our own parser (no XML library). Relative
  paths, <Filter> conditions, filtered collections, IndexOf item references, Day sub-fields
  and enum options must all resolve to declared facts; an unresolved path is an error.
- fine: the formula as written is a completed-year formula. Law figures are not judged here;
  gate G2 (the verifier's fixtures) checks them.
- handled by adapter: correct only because of how the adapter writes inputs.
- needs overlay: replaced by our own fact (D-51).
- needs patch: an upstream fact must be replaced (D-50), with a 2026 citation.
- refused: matters only for households the scope guard refuses.

Steps:
1. Graph reader: tools/audit/dictionary-graph.mjs. Cross-check against the old inventory:
   same 1,012 facts with the same module, kind and tax-year tag; every old dependency that
   names a declared fact is also an edge. Explain every input the old list lacks.
2. Input plan: tools/audit/v1-input-plan.json gives each closure input a role (live,
   candidate, pinned with a value and a basis, absent). It is a working plan for this audit;
   T-ENG-14 turns it into the reviewed closure-inputs.json.
3. Synthetic households (tools/audit/households.mjs): seeded, deterministic, obviously fake;
   money from integer cents. Every pinned input is written so totals are complete.
4. Audit (tools/audit/audit.mjs): static live set; 300 households; varying facts; effective
   facts (varying, reaching a total through varying facts); gates (constant facts with a
   varying dependency); masked facts (varying, reaching the totals only through a gate).
5. Manual classification (tools/audit/classification.json) for every effective fact, every
   gate, every hard-coded zero and every tax-year tag other than 2026. Each group states why,
   and where a citation is still needed, a check with the card that owns it.
6. Automatic classification for the rest: inputs from the plan; masked facts from the gates
   above them; constant facts from the pinned inputs and gates below them; facts with no
   inputs are law figures (fine).
7. Sensitivity: change each pinned input to another valid value in 24 households and record
   which v1 amounts move.
8. Report: `corepack pnpm audit:closure` writes docs/reports/T-ENG-04-audit.md and
   docs/RESEARCH/generated/v1_closure_audit.json, with no timestamps.
9. Extend docs/RESEARCH/IRS_ENGINE_NOTES.md section 7 with the findings.

Tests (offline, deterministic):
- packages/engine/tests/closure-audit.test.mjs, in `pnpm test`: parser and path resolution;
  agreement with the old inventory; closure counts; empty collections; a household with no
  W-2; pins that must not matter and pins that must; the plan names exactly the closure
  inputs; classification.json uses the five classes and names each closure fact once
- packages/engine/tests/closure-audit.audit.mjs, in `pnpm test:audit` (300 households; kept
  out of `pnpm test` because sharing the CPU pushed the vendor test past its timeout): plan
  coverage; completeness; job income equals box 1; no amount fails to evaluate; every fact
  has one of the five classes and the classes match the committed audit file; the patch list
  and the overlay list

Done when: every closure fact has a class, the patch count is known, the tests pass from a
clean checkout with the network blocked, and the architect records gate G1b in
docs/DECISIONS.md.

Do not: modify vendor files; write a patch (patches need a 2026 citation and their own card);
take any number from the engine as an expected value.
```
