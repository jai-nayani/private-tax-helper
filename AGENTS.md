# Standing rules for every coding agent on this project

This copy at the repository root is the one to follow (`docs/AGENTS.md` is the original). These rules apply to every task unless the owner says otherwise in writing.

## What this project is

An iPhone app that helps a US taxpayer understand and check their federal return for tax year 2026, from their own W-2s and 1099s (D-117). It computes with the IRS's published rules, and reads documents and explains results with a language model shipped inside the app. Everything runs on the user's device. It does not file, is not tax advice, and is not an IRS product. Full context: `docs/START_HERE.md`.

## Never

1. **Never send, log or persist a user's tax data anywhere off the device.** No backend, no analytics, no error reporting service, no third-party script, font or image.
2. **Never let a language model compute a tax amount or act as the source of a tax rule.** Numbers come from the rules engine only.
3. **Never copy code, tests, fixtures or text from `ustaxes/ustaxes` or `filedcom/opentax`.** They are AGPL. You may read them to understand a problem, then write your own solution without looking. You may run them as separate programs for comparison.
4. **Never edit an expected value to make a test pass.** If a test fails, fix the code, or stop and report the disagreement with the citation.
5. **Never modify a file under `packages/engine/vendor/irs/`.** They must stay byte-identical to upstream and match `SHA256SUMS`. Changes to behaviour go in the overlay or, with the architect's approval, in `rules-patches.json`.
6. **Never weaken a check to get green**: no skipped tests, loosened tolerances, widened types, `any`, or try/catch that swallows errors.
7. **Never guess a tax rule, a form line number or a threshold.** If you cannot cite the 2026 IRS form, its instructions, or Rev. Proc. 2025-32, stop and report.
8. **Never produce a number for an input the scope guard refuses.**
9. **Never use floating-point arithmetic for money.** Integer cents in our code; decimal strings at the engine boundary.
10. **Never imply IRS endorsement** in code, copy or comments.
11. **Never commit real tax documents or real personal data.** Test data is synthetic and obviously fake.
12. **Never write your own answer key.** Expected values come from IRS files or from the verifier.
13. **Never open the owner's real tax documents.** Only the owner runs them through the app, on the owner's machine (D-80). If you find one in the repository, stop and tell the owner without opening it.
14. **Never let a model see more than its role allows**, and never show model text that fails the guards in `docs/DECISIONS.md` D-81. The reading model sees only the document page it reads, and its values reach the engine only after the user confirms each one; the explaining model sees only the trace (D-118). The model and its runtime ship with the app; nothing is fetched from a model host (D-117).

## Always

1. Work on one task card at a time. If the card is ambiguous, ask before building.
2. Read `docs/RESEARCH/IRS_ENGINE_NOTES.md` before touching the engine.
3. Set `/overrideDate` to `2026-12-31` in every graph. The only exception is the IRS scenario port (T-ENG-02), which sets it from each scenario's own `DateRun` cell as the IRS test code does (D-68).
4. Map 1099-DIV as ordinary = box 1a − box 1b, qualified = box 1b.
5. Read engine values with `result.get.toString()`; pass money in as strings.
6. Add a test with every behaviour change. Tests are deterministic and run offline.
7. Keep `packages/engine` free of runtime dependencies other than the vendored IRS bundle.
8. Cite the primary source in the description of every rule you add.
9. Report in the fixed format below. Say plainly what you did not verify.
10. Take form line ids only from `docs/RESEARCH/FORM_1040_2026_LINES.md` once verified, never from IRS rule descriptions (they cite older numbering) and never from memory.
11. `docs/DECISIONS.md` wins over every other document. Task cards are in `docs/cards/`, or, since D-124, in the implementer's prompt. If a card contradicts `docs/DECISIONS.md` or this file, stop and ask.
12. Compare money as integer cents or as exact decimal strings, in tests too. Never `parseFloat` a money value.

## Report format (end of every task)

```
TASK: <id and title>
RESULT: done | partly done | blocked
WHAT PASSED: <tests and counts>
WHAT FAILED: <test, first diverging value, expected, actual>
NOT VERIFIED: <what and why>
FILES: <added / changed>
RULES ADDED OR CHANGED: <fact path, citation>
QUESTIONS FOR THE ARCHITECT: <numbered>
```

## Commands

```
corepack pnpm install
corepack pnpm test              # offline unit tests; builds the dictionary first
corepack pnpm typecheck         # strict TypeScript checks: engine and contracts
corepack pnpm generate:contracts  # regenerate packages/contracts/src/types.ts from the schema
corepack pnpm check:vendor      # payload checksums against the spike manifest
corepack pnpm build:dictionary  # deterministic dictionary and metadata
corepack pnpm snapshot:engine   # regenerate labelled engine snapshot (Node 24)
corepack pnpm test:irs          # IRS UAT scenarios, return-level assertions (gate G1)
corepack pnpm test:irs:withholding  # IRS UAT scenarios, withholding assertions (reported, not gating)
corepack pnpm test:audit      # T-ENG-04 closure audit checks over 300 synthetic households
corepack pnpm test:reference  # verifier's independent tax function (T-VER-02): Node, Python, cross-check
corepack pnpm test:hand       # verifier's hand-worked 2026 returns (T-VER-01): shape, identities, sources
corepack pnpm audit:closure   # T-ENG-04 closure audit; rewrites docs/reports/T-ENG-04-audit.md
corepack pnpm audit:rounding  # T-ENG-05 rounding audit against the verifier's whole-dollar return; rewrites docs/reports/T-ENG-05-rounding.md
corepack pnpm check:closure-inputs  # T-ENG-14: closure inputs of the shipped dictionary against closure-inputs.json
corepack pnpm --silent engine-cli < input.json  # T-ENG-10: TaxInput on stdin, EngineOutput on stdout (--lines: one per line)
corepack pnpm build:worker    # T-ENG-11: the engine Worker as browser modules, in packages/engine-worker/dist
corepack pnpm perf            # T-ENG-11: benchmark page on 127.0.0.1:8411 with the app's CSP (--host, --port, --results, --exit-after)
corepack pnpm app:dev         # T-APP-01: development server on 127.0.0.1:8413 (no CSP)
corepack pnpm app:build       # T-APP-01: the static app, in packages/app/dist
corepack pnpm app:preview     # T-APP-01: build, then serve it on 127.0.0.1:8412 with the app's CSP
corepack pnpm ios:web         # T-MOB-02: assemble the iPhone app's web files into ios/web (ios:web:benchmark adds the Debug-only benchmark)
corepack pnpm ios:web:g-rt    # T-MOB-05b: ios:web with the G-RT measurement set added (Debug builds only; run ios:web again before a Release build)
corepack pnpm g-rt:score      # T-MOB-05b: judge saved G-RT results (node tools/g-rt/score.mjs <result.json>...) against the five criteria; writes docs/reports/T-MOB-05b/
corepack pnpm ios:build       # T-MOB-02: ios:web, then build the iPhone app for a Simulator (Xcode 27), then the binary check
corepack pnpm ios:test        # T-MOB-02: the Swift and UI tests on a Simulator, the benchmark inside the app included (not in pnpm test), then the binary check and, T-MOB-09, the app-switcher snapshot check
corepack pnpm ios:text-report  # T-MOB-03: the document-set test alone on a Simulator; writes docs/reports/T-MOB-03-text.md, then the binary check
corepack pnpm ios:llama        # T-MOB-05a: build llama.cpp v1.1.1 from ios/vendor/llama.cpp into ios/Frameworks (needs Apple's Metal Toolchain; a second run does nothing); ios:build, ios:test and ios:text-report run it first
corepack pnpm ios:model-test   # T-MOB-05a: the two model suites alone on a Simulator (Qwen3.5-0.8B on the CPU; needs the model files in ios/models), then the binary check
# T-MOB-05d: a Debug app launched with -g-rt -g-rt-adapter runs G-RT with the reading adapter (ios/models/qwen3.5-0.8b-reading-d130m.gguf, built here, not fetched) on option A only: the adapter is attached for reading from text, never for explaining or a picture
node ios/scripts/fetch-models.mjs <model id>  # T-MOB-05a: fetch the model files pinned in ios/models/models.json, by hand only (a download; never from a test or a build)
node ios/scripts/check-binary.mjs [app]  # T-MOB-04: no network code in a built .app (default: the Simulator Debug build)
corepack pnpm documents:generate  # T-INT-07: rewrite the synthetic documents in tests/documents/dev (macOS with Xcode for the images; --pdf-only without)
corepack pnpm notices            # rewrite THIRD_PARTY_NOTICES.md from the licence files of everything the app ships (a test fails when it is out of date)
```

## Known traps (each cost time to find)

- `graph.explainAndSolve()` on a top-level fact may never return.
- `String(result)` throws; results are Scala.js objects.
- Totals report `complete = false` while any input still sits on its placeholder.
- Upstream `/totalPayments`, `/totalOwed` and `/totalRefund` ignore W-2 withholding.
- Upstream adds ordinary and qualified dividends.
- Upstream overtime input is total overtime pay, not the premium; W-2 code TT is the premium.
- Child credit inputs are counts, not people.
- PolicyEngine does not apply the Tax Table, so it differs by a few dollars under $100,000 of taxable income.
- The engine bundle is an ES module; Node needs `.mjs` or `"type": "module"`.
- `TaxInput.screening` is required (D-112) and the hand fixtures have none: send a fixture as `withNoScreening(fixture.input)` (`tests/support/screening.mjs`), never by editing the fixture.
- llama.cpp v1.1.1 deprecates `llama_decode` and the `llama_batch_*` calls; with Swift warnings as errors, use `llama_batch_ext_*` and `llama_process` (D-128 c).
- The Simulator's Metal driver crashes llama.cpp: on the Simulator the model runs on the CPU only, and only an iPhone measures the GPU (D-128 e).
- `xcrun devicectl device process launch` reads an app argument such as `-model-smoke` as its own options unless it comes after `--`.
- `xcrun devicectl device install app` breaks off over Wi-Fi for the Debug app with its model (about 700 MB); install over the cable.
- A photo's words in reading order break its lines apart when the page is tilted (2 to 6.5 degrees in `tests/documents/dev`). Give a model the levelled text of `GateRun.pageText` (`lines-gaps-level`), not the words in order (D-129).
