# Contracts package (T-INT-01)

What goes into the engine (`TaxInput`), what comes out (`EngineOutput`), and how an amount
was reached (`TraceNode`, T-ENG-08). No runtime dependencies. Not reviewed or endorsed by the IRS.

- `schemas/contracts.schema.json` is the single source (JSON Schema 2020-12 keywords, a
  subset). Every box comes from the 2026 Form W-2 and the Rev. January 2024 Forms 1099-INT and
  1099-DIV; `docs/cards/T-INT-01.md` lists the sources and what is left out on purpose.
- `src/types.ts` is generated from the schema: run `corepack pnpm generate:contracts` after
  changing it. A test fails when the two differ.
- `src/validate.ts` is our own validator for the keywords the schema uses. It never compiles
  code, so it runs under the app's Content-Security-Policy, and it refuses a schema that uses any
  other keyword. `validateTaxInput` adds the two rules the schema cannot state: unique
  document ids, and 1099-DIV box 1b not more than box 1a.
- `checkTaxInput` (T-ENG-09, D-107) says whether a TaxInput is valid, incomplete or invalid.
  Incomplete means the only errors are required fields that are absent (`missing: true` on
  the error); their JSON Pointers become `EngineOutput.missing`. Anything wrong in what is
  present makes it invalid. An unanswered field is absent, never null.
- `src/w2-codes.ts` lists the 2026 W-2 box 12 codes with their citation.
- `TaxInput.screening` holds the answers to the screening questions (D-112): 51 booleans, true
  when the situation applies or the user is not sure, each described with the verifier's row
  ids. `SCREENING_KEYS` (`src/screening.ts`) lists them in the schema's order. The question
  wording is T-SCOPE-06's.

Money is integer cents (D-58). Amounts carry the names the verifier's fixtures use, so the
G2 harness compares them directly. The schema accepts all five filing statuses and any
box 12 code shape on purpose: refusing them is the scope guard's job (T-ENG-07), with its own
sentence for the user.

Tests: `tests/contracts.test.mjs` (in `pnpm test`) checks each validator keyword, all 68 hand
fixtures, one negative case per rule and the generated types; `tests/samples.ts` is compiled by
`pnpm typecheck`, including lines that must fail to compile.
