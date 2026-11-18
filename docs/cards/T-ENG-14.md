# T-ENG-14: closure inputs table

Issued and implemented 2026-11-17 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-14  packages/engine/closure-inputs.json (D-53)

Goal: Every writable input behind the v1 totals has one reviewed row saying where its value
comes from: a TaxInput field (T-INT-01), a fixed value, or nothing because its collection is
empty. Every fixed value states its direction of error. A test fails when the closure has an
input the table does not list.

Why it matters: the adapter (T-ENG-03) writes exactly this table, and the scope guard (T-ENG-07)
must refuse every household for which a fixed value is wrong in the unsafe direction. Totals
are complete only when every input is written (IRS_ENGINE_NOTES section 6).

Read first: D-46, D-50, D-53, D-60, D-62, D-94, D-96, D-99, D-100; SCOPE.md; the T-ENG-04 input
plan (tools/audit/v1-input-plan.json) and its sensitivity results
(docs/RESEARCH/generated/v1_closure_audit.json); packages/contracts.

Row kinds:
- input: written from TaxInput. Names the contract fields it reads and the rule in words.
- fixed: a value written for every household. Basis: policy (a decision), device (how a W-2 is
  fed as a job, D-50), refused (the guard refuses any household where it is wrong),
  conservative (class C: the true value can differ, and the difference can only raise the tax
  or lower the refund, D-62), unclassified (not in SCOPE.md; conservative until T-SCOPE-01
  classifies it). Direction: none or conservative. Refused, conservative and unclassified rows
  name what shows the item applies (trigger), so the guard and the notices can act on it.
- empty: a collection written empty by adding one item and deleting it (D-96 a).
- absent: a member of an empty collection; nothing is written.
- Candidate rows (tips, overtime, capital gain distributions) are fixed at zero now and name
  the contract field and the card that would make them inputs. While the guard refuses TP, TT
  and box 2a above zero (D-45, SCOPE.md section 6), zero is their true value.

Citations: input mappings cite the forms and the 2025 Form 1040 instructions in tests/sources.
Each conservative row needs the verifier's cited argument (D-62); until T-SCOPE-01 delivers
it, the row says so in "pending". Nothing is guessed.

Steps:
1. scripts/closure-inputs.mjs: lists the closure inputs of the shipped dictionary with their
   types (our own reader, tools/audit/dictionary-graph.mjs), compares them with the table,
   and drafts rows for unlisted inputs into a separate file for review. It never overwrites
   the table.
2. Draft all 125 rows from the T-ENG-04 plan, then review each by hand.
3. Tests.

Tests (offline, deterministic), in pnpm test:
- the table lists exactly the closure inputs, each once, with the dictionary's type;
- every row has the fields its kind requires; fixed values are accepted by the engine;
- every contract field a row names exists in packages/contracts;
- the table agrees with the T-ENG-04 plan (same fixed values; live, candidate and absent rows
  in the same roles), so the audit and the adapter cannot drift apart;
- a device or policy row with direction none either moved no amount in the T-ENG-04
  sensitivity run or explains why its fixed value is exact;
- the tool reports an input added to the closure and a row whose input left it.

Done when: 125 rows, each reviewed; the tests pass from a clean checkout with the network
blocked; TASKS and DECISIONS updated.

Do not: change the T-ENG-04 plan or its report; take a number from the engine as a rule;
write the adapter (T-ENG-03).
```
