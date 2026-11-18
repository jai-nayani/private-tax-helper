# T-INT-01: contracts (types and JSON Schemas)

Issued and implemented 2026-11-17 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-INT-01  packages/contracts: types and JSON Schemas

Goal: One checked definition of what goes into the engine (TaxInput) and what comes out
(EngineOutput), with every box taken from the 2026 forms rather than from memory, that
validates all of the verifier's fixtures.

Why it matters: the adapter (T-ENG-03), the scope guard (T-ENG-07), typed entry (T-INT-02), the
confirm screen and the G2 harness all exchange these shapes. Blueprint section 7 drafted them
from memory and marked every box [ASSUMED].

Order: TASKS lists T-SCOPE-01 first. The contract does not wait for it (D-100): it carries every
amount and checkbox printed on the federal part of the 2026 forms, so the guard can see each one.
T-SCOPE-01 decides how each box is handled, which is the guard's job (T-ENG-07), not the
contract's.

Sources (tests/sources/, hashes in SOURCES.md):
- Form W-2 (2026), final; General Instructions for Forms W-2 and W-3 (2026), final: box 12
  reference guide (p.32) and box 14b (p.24: up to two three-digit codes, "000" for a
  nonqualifying occupation).
- Form 1099-INT (Rev. January 2024) and Form 1099-DIV (Rev. January 2024), the revisions in
  force; the draft 2026 1099-INT instructions keep the same box numbers. 1099-DIV recipient
  instructions p.5: box 1b is the portion of box 1a that may be eligible for reduced rates.

Design:
1. packages/contracts/schemas/contracts.schema.json is the single source. Its $defs hold
   Cents, FilingStatus, Owner, Filer, Dependents, W2 (with box 12 and 13 parts), F1099Int,
   F1099Div, Provenance, TaxInput, Amounts, Finding, EngineInfo and EngineOutput.
2. Our own validator (src/validate.ts) for the keywords the schema uses. It refuses a schema
   that uses any other keyword, so no constraint can be ignored silently. No dependency: the
   usual validators compile schemas with new Function, which the app's Content-Security-Policy
   forbids (D-22).
3. src/types.ts is generated from the schema by scripts/generate-types.mjs; a test fails if it
   is out of date.
4. Rules the schema states: integer cents from 0 to the largest safe integer (D-58); a spouse
   exactly on a joint return; documents owned by the spouse or jointly only on a joint return;
   the senior-deduction answer exactly when the filer is 65 or older; W-2 boxes 1 to 6, 12 and
   13 required (D-60 reads boxes 5 and 6); at most four box 12 entries, codes of one or two
   capital letters; box 14b at most two three-digit codes; nothing beyond the listed fields.
   EngineOutput: amounts only when the status is ok; a refused output has at least one refusal
   and no amounts (AGENTS.md Never 8); refusals have class refuse and notices never do.
5. Rules the schema cannot state, checked in code by validateTaxInput: document ids are unique;
   1099-DIV box 1b is not more than box 1a.
6. Amounts use the 24 names in the verifier's fixtures, so G2 compares them without renaming.
7. The 2026 box 12 codes are exported as a list with their citation. The schema accepts any
   code shape, so the guard can refuse an unknown code with its own sentence (SCOPE.md 4).

Left out on purpose, each to the card that decides it: form-line ids (T-SCOPE-04, T-ENG-10);
the trace (T-ENG-08); screening answers (T-SCOPE-06); estimated tax payments (SCOPE.md 3, not
decided); identifiers, account numbers, state and local boxes, W-2 box 14a and the free-text
1099 fields (privacy and federal-only); the corrected and year marks of a document (intake refuses those,
T-INT-08).

Tests (offline, deterministic), in pnpm test:
- each validator keyword, and refusal of an unsupported keyword or a broken $ref;
- all 68 hand fixtures: input is a valid TaxInput, expected (without formLines) a valid Amounts;
- one negative case per rule in 4 and 5;
- EngineOutput status rules;
- generated types are current; a TypeScript sample of each root type compiles (typecheck).

Done when: the suites pass from a clean checkout with the network blocked.

Do not: edit a fixture; add a runtime dependency; put a tax rule in the contract beyond the
cited form facts above.
```
