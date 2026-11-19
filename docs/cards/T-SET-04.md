# T-SET-04: The test suite holds up on a busy machine

Issued and done 2026-11-19 by Claude (D-91), after the owner's "Yes, fix them". Decision: D-121.

```text
TASK CARD
ID and title: T-SET-04  pnpm test steady on a busy machine

Goal: After Xcode was installed, `pnpm test` on main passed all 1,699 tests but exited 1:
Vitest's messages to its workers timed out ("Timeout calling onTaskUpdate"), and the vendor
test's two dictionary builds passed Vitest's default 5 s limit. Make the run steady without
skipping, loosening or re-timing any test.

Design:
1. The five long property tests (1,000 households each, 20 to 70 s) await a yield every 25
   households, so their worker can answer Vitest. No household, assertion or limit changes.
2. vitest.config.mjs runs three groups in turn: the vendor test alone, then the other unit
   files, then the property tests. The same files and tests run.

Tests: the same 28 files and 1,699 tests; a fault planted after 20 pauses is still caught;
untouched main and the fix compared under the same machine load.

Do not: raise a time limit, skip a test or catch an error to get green (AGENTS.md Never 6).
```
