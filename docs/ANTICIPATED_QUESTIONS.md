# Questions the next model is likely to ask, answered

The previous assistant is not available. These are its answers in advance.

## About the approach

**1. Why not let the local model calculate the tax, with the rules in its prompt?**
Tested by others: frontier models given every input completed under a third of benchmark returns correctly (TaxCalcBench, 2025), failing on tax tables, arithmetic and eligibility. A 2 to 4 billion parameter model will be worse. A deterministic engine is exact, testable and takes milliseconds.

**2. Why the IRS withholding estimator rather than Direct File, which actually prepared returns?**
Direct File is 2024 law, archived, and predates the 2025 changes (tips, overtime, senior deduction, new amounts). The estimator is 2026, maintained, and uses the newer engine. Direct File remains the reference for return-shaped modelling.

**3. The estimator is not a return calculator. Is that a fatal flaw?**
No, as far as tested. The liability part (income to total tax) does not depend on the withholding, W-4 or pension-form modules at all, and a W-2 can be fed as a job that has ended. What is missing (withholding, refund) is a handful of added rules. The risk is unlisted assumptions; see `RESEARCH/IRS_ENGINE_NOTES.md` section 7 and task T-ENG-04.

**4. Why not rewrite the rules in TypeScript and drop the 7.7 MB bundle?**
The bundle is 833 KB gzipped, loads in under a second, and is the code the IRS runs. A rewrite would need the same test effort plus the risk of translation errors. Rewrite only if the Day-2 gate fails.

**5. Why keep the IRS files byte-identical?**
So the IRS's own tests keep applying, so upstream updates are a file swap, and so anyone can verify what is shipped from the checksums.

**6. Why is the model optional when the owner asked for a small local model?**
Because the model download is 2 GB or more, the web runtimes are in flux, and the two jobs first assigned to the model have cheaper exact alternatives: text PDFs can be parsed by code, and explanations can be generated from the engine's trace. The owner must confirm this (question O-3). His stated openness to much smaller models supports it.

**7. What does "refuse" versus "conservative with notice" buy?**
A clear test for any unsupported item: could ignoring it make the tax shown too low? If yes, refuse. If it can only make it too high, show the number and name the missing benefit. It avoids both silent errors and refusing almost everyone.

## About the engine

**8. How do I run it?** `cd SPIKE && node merge-facts.mjs && node run-cases.mjs`. Node 20 or newer, no install.

**9. How do I set and read values?** `RESEARCH/IRS_ENGINE_NOTES.md` section 3. Money in as strings; read with `result.get.toString()`.

**10. Why is everything "incomplete"?** Inputs left on their placeholder make every dependent fact incomplete. Write explicit zeros.

**11. Why did the refund ignore my withholding?** Upstream `/totalPayments` excludes W-2 withholding by design. Add it in the overlay.

**12. Why is my dividend case 5,000 too high?** You wrote box 1a to `/ordinaryDividendsIncome`. Write box 1a minus box 1b.

**13. Why does PolicyEngine disagree by three dollars?** Tax Table midpoint rounding under $100,000.

**14. Can I add or change a rule?** Add: yes, in an overlay module. Change: avoid; if unavoidable, replace the fact through the patch list with a citation.

**15. Where are the 2026 numbers?** `RESEARCH/generated/tax_year_tagged_facts.md` (128 facts), summarised in `IRS_ENGINE_NOTES.md` section 8 and `TAX_PRIMER.md`.

**16. Which inputs exist?** `RESEARCH/generated/liability_inputs.md` (118 that affect the totals).

**17. How do collections work?** `graph.addToCollection('/jobs', uuid)`, then paths like `/jobs/#<uuid>/yearToDateIncome`. Declarations use `*`. Views such as `/jobsAssignedToSelf` alias `/jobs`.

**18. Does it run in a browser?** The same bundle runs on the IRS's live site. This project has only run it in Node. Task T-ENG-11.

**19. What about `explainAndSolve`?** It did not return in 120 seconds on `/totalTax`. Build the trace from the XML instead.

## About tests

**20. What is the answer key?** Three layers: the IRS's own 86 scenarios with about 980 assertions (baseline for the unmodified rules); hand-worked fixtures by the verifier; a differential run against PolicyEngine with Tax Table normalisation.

**21. Are the IRS ATS scenarios an answer key?** Unclear. The one that was read had blank computed lines. Check (T-VER-05).

**22. Can the IRS scenarios test W-2 returns?** Not directly; they are paycheck-shaped. They prove the engine port is faithful. Return-shaped correctness comes from the other two layers.

**23. What tolerance is acceptable?** None on taxable income, deductions and credits. On tax versus PolicyEngine, the Tax Table band. Against hand fixtures, exact.

## About scope and tax content

**24. Are the scope tables authoritative?** No. They were written from memory of form layouts and are labelled ASSUMED. Verify every row (T-SCOPE-01).

**25. How do tips and overtime get from the W-2 to the deduction?** Not established. Box 12 TP is cash tips reported to the employer; TT is qualified overtime; box 14b holds a tipped-occupation code. The exact qualification rule must come from the 2026 Schedule 1-A instructions (T-SCOPE-02).

**26. How are dependents handled?** The engine wants counts. A checklist per person produces them (T-SCOPE-03). Direct File's 2024 logic is a reference, not a source of 2026 rules.

**27. Is the earned income credit in v1?** No. It is flagged prominently as not calculated. The rules support it with a count input; adding it is mostly the eligibility checklist.

**28. Are the Form 1040 line numbers right?** They were machine-read from a draft. Verify against the final form.

## About the product

**29. Is there a competitor?** UsTaxes (free, in-browser, no AI, through 2025). The difference here is upload, explanation and 2026 IRS rules.

**30. Will it produce a Form 1040?** Not in v1. A worksheet view mirrors the line numbers.

**31. Is it legal to offer?** Not researched. Positioning (no filing, no advice, no IRS branding) reduces exposure; a professional should review before public launch.

**32. What is the single most important next step?** The Day-2 gate, T-ENG-02.

**33. What would make you abandon the IRS engine?** Failing that gate, or finding an assumption that corrupts results and cannot be fixed by overlay or a small recorded patch.

**34. What did the previous assistant get wrong?** `HANDOFF.md` section 6. Assume the list is incomplete.

**35. What if the owner asks for more forms?** Check `BLUEPRINT.md` section 16: many are already inputs to the IRS rules. Each still needs scope rules, intake, fixtures and a differential pass.
