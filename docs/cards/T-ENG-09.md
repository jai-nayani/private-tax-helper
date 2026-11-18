# T-ENG-09: missing fields

Issued and implemented 2026-11-18 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-09  Missing fields: the status "incomplete" and its list of TaxInput fields

Goal: While the user is still answering, the app can ask for a result and be told, without a
number, which TaxInput fields are still needed. TASKS: "Removing any required field yields
exactly that field in `missing`".

Read first: BLUEPRINT 6.6; D-96, D-102, D-104; packages/contracts (schema, validate.ts);
packages/engine-cli/src/run.ts; the T-ENG-10 report (a missing filingStatus gave a spurious
"/spouse is required").

Findings that set the design:
- A valid TaxInput leaves no gap in the engine. The adapter writes every input of the closure
  of the 24 amounts from TaxInput or as a fixed value (D-96, D-102; pnpm check:closure-inputs),
  and every amount was complete for the 68 hand fixtures, 300 audit households (T-ENG-04) and
  4,970 rounding households (T-ENG-05). So what is still needed can only be a TaxInput field
  that is absent, and it is found before the engine, from the contract. BLUEPRINT 6.6's
  "map the incomplete inputs back to TaxInput field names" is that mapping.
- An incomplete amount for a valid TaxInput is therefore a defect in the adapter or the table,
  never a question for the user: it keeps stopping with EngineError INCOMPLETE (exit 1).
- The schema's two conditions test a field without requiring it, so when the tested field is
  itself absent the condition holds vacuously: a missing filingStatus asked for a spouse, and a
  missing age65OrOlder asked for the senior deduction answer.

Design:
1. Schema. Each condition requires the field it tests, and the two branches become two
   conditions, so neither applies while the tested field is absent:
   - TaxInput: filingStatus present and joint: spouse required. filingStatus present and not
     joint: no spouse, and every document's owner is the primary filer.
   - Filer: age65OrOlder present and true: seniorDeductionEligible required. Present and false:
     absent.
   What a complete TaxInput must satisfy does not change.
2. Validator. An absent required field is reported with `missing: true` on its
   ValidationError; nothing else carries it, so classification never reads message text.
   validateTaxInput also runs its two cross-checks (unique document ids, box 1b not over box 1a)
   on a partial input, once every value present has its schema type, skipping a document
   whose id or boxes are absent.
3. checkTaxInput(value) in packages/contracts gives one of:
   - valid, with the TaxInput;
   - incomplete, with `missing`: the JSON Pointers of the absent fields, in the order the
     validator meets them, when those are the only errors;
   - invalid, with every error (absent fields included), when anything present is wrong.
   An unanswered field is absent; null is never a value (the schema has no null type).
4. Engine. incompleteReturn(missing, info) builds the EngineOutput: status "incomplete",
   `missing`, no amounts, no refusals, no notices, nothing assumed. The scope guard is not run
   on a partial input (it is defined on a TaxInput); either way no amount is given (AGENTS.md
   Never 8). The real guard (T-ENG-07) may revisit that order.
5. engine-cli: incomplete prints that EngineOutput (exit 0) without loading the engine; invalid
   stays BAD_TAX_INPUT (exit 2).

Tests (offline, deterministic), in pnpm test:
- through engine-cli's run(), for every hand fixture input and the contract's sample TaxInput
  (which has provenance): remove each field present, one at a time, at every depth. Either the
  input stays valid (an optional field), or the output is status "incomplete" with `missing`
  exactly that field's pointer, and the engine is never loaded. Every name in a `required` list
  of a definition reachable from TaxInput, and both conditional ones, is hit at least once;
- removing several fields lists each; an empty object lists the eight top-level fields;
- the two conditions with the tested field absent, present and true, present and false;
- a partial input with anything wrong present (a negative amount, a null, a repeated document
  id, box 1b over box 1a) is invalid, and its errors include the missing ones;
- incompleteReturn's output validates against the contract; the program prints it with exit 0;
- the existing contract tests, unchanged.

Done when: the tests pass from a clean checkout with the network blocked.

Do not: run the engine on a partial input; fill an absent field with a default; report a field
the user gave as missing; match on error message text.
```
