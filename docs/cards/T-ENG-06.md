# T-ENG-06: overlay (withholding, total payments, overpayment, amount owed)

Issued and implemented 2026-11-17 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-06  Overlay: withholding, total payments, overpayment, amount owed

Goal: The shipped dictionary computes Form 1040 lines 25a, 25b, 25d, 33, 34 and 37 from the
user's documents, as XML facts of our own (D-51), so the refund and the amount owed include
federal income tax withheld.

Why it matters: upstream /totalPayments leaves out W-2 and 1099 withholding, so its
/totalOwed and /totalRefund are not a return's (IRS_ENGINE_NOTES section 7 rows 2 and 3;
T-ENG-04 classed all three "needs overlay").

Sources: draft 2026 Form 1040 p.2 (F1040-2026-DFT in tests/sources): line 25 withholding from
Forms W-2 (25a), Forms 1099 (25b) and other forms (25c), 25d adds them; 33 adds 25d, 26 and
32c; 34 is 33 minus 24c when positive; 37 is 24c minus 33. I1040-2025 p.23: a filer who rounds
rounds every amount, adds with cents and rounds only the total, dropping under 50 cents and
raising 50 to 99 cents. The line ids are the draft's, as in RESEARCH/FORM_1040_2026_LINES.md;
T-SCOPE-04 confirms them on the final form.

Design:
1. packages/engine/rules-overlay/returnPayments.xml, appended to the shipped dictionary after
   the patches. The build stops if an overlay fact has the path of an upstream fact (that would
   be a patch) and records each overlay module and its hash in the metadata.
2. Inputs the adapter writes: /jobs/*/w2FederalIncomeTaxWithheld (W-2 box 2, per W-2),
   /interestFormsFederalIncomeTaxWithheld (sum of 1099-INT box 4),
   /dividendFormsFederalIncomeTaxWithheld (sum of 1099-DIV box 4). No placeholders, so an
   unwritten one leaves the totals incomplete.
3. Derived: /federalIncomeTaxWithheldW2 (25a, rounded), /federalIncomeTaxWithheld1099 (25b,
   rounded), /federalIncomeTaxWithheldTotal (25d), /returnTotalPayments (33 = 25d + upstream
   /totalPayments, which holds lines 26 and 32 and Social Security withholding, refused in v1),
   /returnOverpayment (34), /returnAmountOwed (37). Line 24c is /totalTax because line 24b is
   zero in v1; line 25c is zero because every form it covers is refused.
4. closure-inputs.json gains the three inputs: its roots become the upstream totals plus
   /returnOverpayment and /returnAmountOwed (128 rows). The adapter gets three rules.
5. The trace (T-ENG-08) reads these facts like any other: our dictionary reader resolves every
   dependency of the overlay down to the adapter's inputs.

Tests (offline, deterministic), in pnpm test:
- build: the overlay is appended once, after the patches; undoing it and the patches gives the
  upstream merge; an overlay fact with an upstream path, or a module without facts, stops the
  build;
- the closure of /returnOverpayment and /returnAmountOwed reaches the three inputs, /totalTax
  and /totalPayments, and nothing unresolved;
- rounding: box 2 amounts adding to x.50 give line 25a of x + 1; x.49 gives x;
- the verifier's fixtures the guard would not refuse: lines 25a, 25b, 33, 34 and 37 equal the
  expected values, except that H51's payments differ by exactly its additional child tax credit
  difference (T-ENG-15);
- line 34 and line 37 are never both above zero.

Done when: the tests pass from a clean checkout with the network blocked.

Do not: change upstream /totalPayments, /totalOwed or /totalRefund (they stay; the output
mapping, T-ENG-10, reads the overlay instead); compute anything in the adapter beyond sums.
```
