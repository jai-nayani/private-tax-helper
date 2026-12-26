# Start here

> **Updated 2026-11-19.** v1 is now an iPhone app with the language model inside it. The model reads the user's documents (the user confirms every value) and explains the result; the IRS rules engine still computes every amount (D-117, D-118). Where this file or the 2026-11-16 note below says browser, web app, optional model or no photo reading, `DECISIONS.md` wins. The proposed iPhone architecture is `IPHONE_PLAN.md` (T-MOB-01).

> **Updated 2026-11-16.** The architect's review and the owner's answers changed parts of this folder. `DECISIONS.md` wins wherever it differs from this file, `BLUEPRINT.md`, `SCOPE.md` or the prompts. The main changes: the only AI in v1 is an optional "explain in plain words" feature, and only if a two-day runtime test passes (D-70, D-82); no photo reading in v1 (D-55); married filing separately and surviving spouse refused (D-44); W-2 tips and overtime refused until the rule is cited (D-45); changes to IRS rules are allowed when recorded (D-50); the three gates below are replaced by gates G1 to G4 in `DECISIONS.md`. This folder is now `docs/` inside the repository, so the spike is at `docs/SPIKE`. Task cards are in `docs/cards/`.

**Private tax-return helper: handoff folder.** Written 2026-11-16 by Claude (Fable 5.2) for the owner and for the models taking over (Opus 5.5 as architect, Codex as implementer, Sonnet 5.5 for smaller tasks). It is meant to be complete without access to the original conversation or its author.

## The project in one minute

An app that helps a person understand and check their US federal tax return for 2026. They upload their W-2 and 1099s; nothing leaves their device; they get the expected refund or amount owed and a plain reason for every line. No sign-in, no cloud model.

The key discovery: **the IRS has published its tax-year-2026 rules and a JavaScript engine as public-domain code.** This folder contains a working spike that runs those rules locally and matches eight hand-calculated returns to the dollar. So the project is not "teach a small model tax law". It is "wrap a proven IRS rule engine with document intake, a scope guard, explanations and a privacy guarantee".

## Five things to know before reading anything else

1. **A deterministic engine computes every number. No language model does arithmetic.** (Models fail badly at this; see `HANDOFF.md`.)
2. **The engine is the IRS's own, unmodified.** We add rules beside it; we do not edit it.
3. **Anything out of scope is named and refused or disclosed. Never guessed.**
4. **The AI model is optional.** It is 2 GB or more; the calculation is under 1 MB. This needs the owner's confirmation.
5. **The builder does not write its own answer key.**

## Prove it to yourself in two minutes

```bash
cd SPIKE
node merge-facts.mjs && node run-cases.mjs     # Node 20+, no install
```

Expected last line: `ALL CASES PASS`.

## Reading order

| If you are | Read, in order |
|---|---|
| **The architect** | this file → `HANDOFF.md` → `BLUEPRINT.md` → `RESEARCH/IRS_ENGINE_NOTES.md` → `RESEARCH/VERIFICATION_LOG.md` → `SCOPE.md` → `DECISIONS.md` → `OPEN_QUESTIONS.md` → `TASKS.md` → `PROMPTS/00_OPUS_ARCHITECT.md` |
| **The implementer** | `AGENTS.md` → `PROMPTS/01_CODEX_IMPLEMENTER.md` → your task card → `RESEARCH/IRS_ENGINE_NOTES.md` → `SPIKE/README.md` |
| **The verifier** | `PROMPTS/02_VERIFIER.md` → `TAX_PRIMER.md` → `SCOPE.md` → `BLUEPRINT.md` section 7 → `RESEARCH/VERIFICATION_LOG.md`. **Not** the engine adapter code. |
| **The owner** | this file → `HANDOFF.md` sections 6 to 8 → `OPEN_QUESTIONS.md` → `TAX_PRIMER.md` |

## Folder map

| Path | What it is |
|---|---|
| `START_HERE.md` | This file |
| `HANDOFF.md` | What happened, what is decided, what is verified, what was wrong, risks, roles, first three days |
| `BLUEPRINT.md` | The end-to-end design: product, principles, system, engine, contracts, intake, explanation, privacy, screens, testing, milestones, roadmap |
| `SCOPE.md` | What v1 covers and refuses, box by box, and how the app tells |
| `DECISIONS.md` | Decision log with status, evidence and what would prove each wrong; also superseded statements |
| `OPEN_QUESTIONS.md` | What only the owner can decide; factual unknowns |
| `TASKS.md` | Backlog with roles, dependencies and acceptance criteria |
| `TAX_PRIMER.md` | How a return works, in plain language, with the 2026 numbers found in the IRS rules |
| `ANTICIPATED_QUESTIONS.md` | Thirty-five likely questions, answered |
| `BUILD_LOG.md` | How the project was built, milestone by milestone, with a tag for each |
| `AGENTS.md` | Standing rules for coding agents; copy to the repo root |
| `PROMPTS/` | Kickoff prompts for architect, implementer and verifier; task-card template with two cards filled in; review checklist; the earlier three-role prompts (superseded, kept for reference) |
| `RESEARCH/REPO_SURVEY.md` | The five repos: what they are, licences, exact paths |
| `RESEARCH/IRS_ENGINE_NOTES.md` | How to run the IRS engine, and every trap found |
| `RESEARCH/VERIFICATION_LOG.md` | What was actually run today, with results, and what was not |
| `RESEARCH/MODEL_RUNTIME.md` | Current state of running Gemma in a browser |
| `RESEARCH/FORM_1040_2026_LINES.md` | Draft 2026 Form 1040 lines mapped to IRS rule names |
| `RESEARCH/LICENSING.md` | Licence readings and working rules |
| `RESEARCH/SOURCES.md` | Every outside source and what it was used for |
| `RESEARCH/generated/` | Machine-generated analysis of the IRS rules: full fact inventory (CSV and JSON), dependency closures, the 118 inputs that affect the tax total, the 128 year-tagged facts, module summary, index of the 86 IRS scenarios |
| `SPIKE/` | The runnable proof, plus the public-domain IRS files it uses (2026 rules, engine bundle, IRS tests and scenarios, rule-format spec, Direct File's 2024 rules for reference) |

## How to read the labels

| Label | Meaning |
|---|---|
| **[VERIFIED]** | Run or read directly on 2026-11-16 |
| **[SOURCED]** | From a web page listed in `RESEARCH/SOURCES.md`; not independently checked |
| **[ASSUMED]** | From general knowledge or memory; must be checked before it becomes a rule |
| **[OPEN]** | Not decided |
| **[IRS CODE]** | A value read from the IRS rule files (what the IRS code says, not a separate check of the law) |

## What is solid and what is not

**Solid:** the engine runs locally and is fast; the eight cases; the dependency analysis; licences; the dividend, withholding and completeness traps; PolicyEngine as a 2026 second opinion.

**Not solid:** the scope tables (from memory); the Form 1040 line list (machine-read from a draft); everything about extraction and models (nothing was run); phone performance; legal position. The IRS's own 86 scenarios have **not** been reproduced yet. That is the first gate.

## The three gates that decide the plan

1. **Day 2:** at least 30 of the IRS's 86 scenarios reproduce exactly through the unmodified rules in JavaScript. If not, port the rules to TypeScript and keep the IRS engine as the checker.
2. **Week 2:** 99.9% agreement with an independent calculator on 5,000 random in-scope households, after known differences are classified. Under 99%, cut scope.
3. **Week 3:** extraction accuracy by tier. Below the bar, ship typed entry and text-layer PDFs only.

## What this folder is not

It is not legal or tax advice, not a finished architecture, and not a guarantee that the IRS rules are correct for filed returns. It is the best current map, with the uncertain parts marked.
