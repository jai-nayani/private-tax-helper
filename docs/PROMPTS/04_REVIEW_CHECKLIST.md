# Review checklist for the architect

Use on every implementer delivery. A single "no" in the first block is a rejection.

## Absolute

- [ ] No file under `packages/engine/vendor/irs/` changed; the checksum check passes.
- [ ] No expected value, fixture or tolerance was edited in this change. (Diff `tests/fixtures/` and any `expected` file.)
- [ ] No test was skipped, deleted or loosened.
- [ ] No new network call, third-party origin, analytics or logging of user data.
- [ ] No code resembling `ustaxes` or `opentax` (unusual identifiers, their file layout, their comments).
- [ ] No floating-point money.
- [ ] No tax rule, threshold or form line id without a 2026 primary-source citation.
- [ ] The scope guard still refuses everything it refused before, and refused inputs still produce no amounts.

## Correctness

- [ ] The report's "what passed" matches a fresh run.
- [ ] "Not verified" is specific. An empty list on a large change is suspicious.
- [ ] `/overrideDate` is set wherever a graph is created.
- [ ] 1099-DIV mapping subtracts box 1b from box 1a.
- [ ] Withholding reaches the refund through the overlay, not through upstream `/totalPayments`.
- [ ] New inputs are written explicitly, including zeros, so completeness is meaningful.
- [ ] Any new rule lives in the overlay; any replaced upstream rule is in `rules-patches.json` with reason and citation.

## Design

- [ ] The change does only what the card asked.
- [ ] `packages/engine` still has no runtime dependencies beyond the vendored bundle.
- [ ] Public types match `packages/contracts`.
- [ ] Errors carry a code and name the offending field.

## For UI changes

- [ ] Every extracted value is shown for confirmation before use.
- [ ] Every refusal and notice has its own plain sentence.
- [ ] The result screen keeps the fixed order and the standing disclaimers.
- [ ] Keyboard and screen-reader paths work.

## After accepting

- [ ] `TASKS.md` updated.
- [ ] Any decision made along the way recorded in `DECISIONS.md`.
- [ ] If a gate was reached, the go / cut / change decision is written down with the numbers.
