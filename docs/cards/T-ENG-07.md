# T-ENG-07: the scope guard

Issued and implemented 2026-11-18 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-07  The scope guard, from the verifier's checked scope tables, as data

Goal: Replace the interim guard, which refuses every input (D-104), with the real one. For
each TaxInput it gives the class R refusals (no amount is produced), the class C notices
(the result is a bound, D-62), the class K checks and the standing class I statements. The
rules are data (BLUEPRINT 6.7: scope-rules.json), one per row of the verifier's
docs/RESEARCH/SCOPE_2026_CHECKED.md, with the decisions in D-111.

Read first: BLUEPRINT 6.7; D-07, D-44, D-45, D-46, D-60, D-62, D-95, D-101, D-104, D-107,
D-111; SCOPE_2026_CHECKED.md Parts A to D; THRESHOLDS_2026.md; closure-inputs.json.

Finding that sets the design: TaxInput holds no screening answers, but about half of the
rows are detected by a screening question (self-employment, sales, Marketplace coverage, the
wish to itemize ...). Without the answers the guard cannot refuse those households, and the
class C notices that make the result a bound cannot reach EngineOutput. So:

Design:
1. Contract: TaxInput gains a required `screening` object, one boolean per screening
   question (true: the situation applies, or the user is not sure), named in camelCase, each
   described with the verifier's row id. A missing answer is reported as missing (D-107).
   The question wording is T-SCOPE-06's and the screen is T-APP-02's; the keys change with a
   decision when they do. W-2 box 14a is not in the contract, so railroad retirement (W2-14a)
   becomes a screening question too.
2. packages/engine/scope-rules.json: one rule per verifier row of Parts A and B and of the
   D.4 table, plus the D-44 filing statuses and D-101 (c). A rule has the row id, its class,
   what detects it (a box above zero, a box 12 code, a box 13 checkbox, a filing status, a
   screening answer, or a named computed check), the finding's code, what and why, and the
   closure inputs it guards. A row the guard cannot act on says why: covered (the engine
   computes it), informational with nothing to detect, covered by another row, or only an
   intake matter (a corrected form, T-INT-08).
3. The computed checks, in code, each tested: the income ceiling (D-60, D-95, D-111 c), with
   AGI computed from the documents as the engine computes it; the child's unearned income
   (H-05: under 19 or a student under 24, not filing jointly, unearned income above 2,700);
   the earned income credit (H-17: a class C notice when it may apply, otherwise an
   informational statement that it is not calculated, D-46); excess elective deferrals
   (W2-12-D); the Social Security and Medicare checks (W2-3, W2-4, W2-5); the saver's credit
   (H-19c: retirement codes and AGI within its limit); the child tax credit without a valid
   SSN (D-101 c).
4. Class K and C findings are notices; class R are refusals. D-111 keeps codes Q and II and
   box 11 as R.

Tests (offline, deterministic), in pnpm test:
- every row id of the verifier's Part A, Part B and D.4 tables has exactly one rule, of the
  verifier's class except where D-111 decides otherwise;
- one test per rule: a household with only that item gives exactly that finding, and a
  refusal gives no amounts and never uses the engine;
- every closure input whose basis is refused, conservative or unclassified is guarded by a
  rule;
- every screening key has a rule, and every screening rule a key;
- the 59 hand fixtures not tagged scopePending, with every screening answer "no", pass the
  guard and give the verifier's 24 amounts; the 9 scopePending fixtures are refused;
- the guard's AGI equals the engine's on every hand fixture and on 1,000 seeded households;
- the tests that relied on the interim guard (engine, engine-cli, Worker, P5) now use the
  real one.

Done when: the tests pass from a clean checkout with the network blocked, and a refused input
never produces amounts.

Do not: compute a tax amount in the guard (only the comparisons the rows name); relax a class
the verifier gave without a decision; take a threshold from anywhere but THRESHOLDS_2026.md,
the verifier's rows or their citations.
```
