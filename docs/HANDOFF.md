# Handoff

Written 2026-11-16 by Claude (Fable 5.2) at the owner's request, so that another model can continue without access to this conversation or to me. If something here conflicts with `BLUEPRINT.md`, the blueprint is newer in design detail; this file is the record of what happened and why.

Labels: **[VERIFIED]** run or read today; **[SOURCED]** from a cited page; **[ASSUMED]** general knowledge, unchecked; **[OPEN]** undecided.

## 1. The situation in five sentences

The owner wants a privacy-first app that helps people with their US federal tax return: upload documents, nothing leaves the device, get the result and a plain explanation. He has about a month, works solo with AI coding agents, and loses access to this assistant after today. During the conversation we found that the IRS has published its tax-year-2026 rules and a JavaScript engine as public-domain code, and I ran them successfully on eight hand-checked returns. That removes the hardest part of the project (writing and proving tax rules) and turns the job into adapting, guarding, testing and building the product around a proven core. This folder contains the working spike, the research, a blueprint, a task list and prompts for the models taking over.

## 2. The owner's brief

Dictated by voice, so some words were mis-transcribed. Meaning, in his terms:

- Build an app available to users that helps them with their tax returns.
- "I don't want them to have AI go into their personal information"; not a wrapper to Claude or ChatGPT, "because private information must stay then and there".
- Build on a free model like Gemma, about 4 billion parameters "or even less"; he "wouldn't mind" a much smaller model. It should have the latest information.
- The app is simple: no sign-in, an upload button, the user uploads tax documents.
- "The insight must be able to clearly articulate and check for each and every tax document that the user has uploaded."
- It must help the user understand "how and what and why" their return is what it is, and show the end result.
- "I want him to be safe and confident while he's filing."
- First ask: possible in "a day or a week"? Then: "at least in a month?"
- He needs to learn how tax returns work (see `TAX_PRIMER.md`).

Tools he has: Codex, Cursor, Gemini subscriptions; offered to add Grok for a month (advised against). Later plan: **Opus 5.5 at extra-high effort as architect; Codex ("GPT 6.1 Sol", extra high) as implementer of Opus's plan; Sonnet 5.5 occasionally.** Reason given: context window and usage limits. He said this assistant becomes unavailable tomorrow, so today is the only day for questions back to me.

His final instruction: "Go and don't miss anything - add the tiniest and the minute details."

## 3. What happened, in order

1. **Feasibility.** I said yes, with one design change: the small model cannot be the thing that calculates tax. Evidence: TaxCalcBench (frontier models under a third correct). Proposed split: model reads documents and rewords; plain code calculates.
2. **Month estimate.** 75% for a simple-filer version, with a week-by-week outline.
3. **Plan.** Build the answer key first; three independent checks (IRS scenarios, PolicyEngine, hand cases); give each AI tool a separate seat so builder and tester differ; skip Grok.
4. **The owner supplied five repos.** I cloned them. Found the IRS Tax Withholding Estimator holds tax-year-2026 rules as XML with a prebuilt JavaScript engine, CC0. Ran it. Wrote a three-prompt file (`PROMPTS/LEGACY_three_role_prompts.md`).
5. **Handoff requested.** I described the folder and listed defaults; he said go.
6. **Today's checks (this folder).** Dependency analysis of the rules; eight verification cases; PolicyEngine comparison; 2026 form line list; model-runtime status; browser support. Several earlier statements turned out wrong or incomplete; see section 6.

A turn-by-turn record of that conversation exists; the maintainer keeps it out of this repository.

## 4. What is decided

See `DECISIONS.md`. The ones that shape everything:

- **D-10** A deterministic engine computes every number.
- **D-11** The engine is the IRS Fact Graph with the IRS's 2026 rules.
- **D-12, D-13** Keep the IRS files unmodified; feed each W-2 as an ended job; add our own return-level rules as an overlay.
- **D-07** Out-of-scope items are named and refused or disclosed.
- **D-20** The model is optional (recommended; needs the owner's yes because it changes the pitch).
- **D-31** The implementer does not write its own answer key.

## 5. What has been verified

| Claim | Evidence | Where |
|---|---|---|
| The IRS 2026 rules load and compute in plain JavaScript with no server | `node run-cases.mjs`: 8 of 8 pass | `SPIKE/`, V-01 |
| Load about 0.8 s, compute tens of ms; under 1 MB gzipped | measured | V-01, `IRS_ENGINE_NOTES.md` |
| Standard deduction, brackets, Tax Table rounding, child credit, tips, overtime and senior deductions match hand calculations on these cases | cases A to G | V-01 |
| A W-2 can be fed to the unmodified rules as an ended job | cases B, C, D, F, G | V-01 |
| The tax totals do not depend on the withholding, W-4 or pension-form modules; 36 pay-period facts are reached only through `/jobs/*/income` | static dependency analysis | V-03 |
| Upstream adds ordinary and qualified dividends | case E-naive versus E-correct; `income.xml` 606 to 607 | V-01 |
| Upstream `/totalPayments` excludes W-2 withholding | fact description | `IRS_ENGINE_NOTES.md` |
| PolicyEngine US 2.138.1 handles 2026 and differs only by Tax Table rounding ($3 to $6) on four cases | run | V-02 |
| Licences: three IRS repos CC0; ustaxes and opentax AGPL | licence files | `LICENSING.md` |
| UsTaxes has no 2026 yet; OpenTax 2026 is partial | repo contents | `REPO_SURVEY.md` |

## 6. What I got wrong or had to revise during the conversation

Stated plainly so the next model does not inherit the errors.

| # | What I said | What is true | Impact |
|---|---|---|---|
| 1 | Model download "roughly 0.5 to 1.5 GB" | About 2 GB for Google's web build of Gemma 4 E2B; about 3.2 GB as ONNX with all encoders | The model cannot be a hard dependency, especially on phones |
| 2 | Listed MediaPipe as a normal option | Its web LLM API is maintenance-only; Google's replacement (LiteRT-LM web) is text-only for now | Image reading in a browser means Transformers.js today |
| 3 | IRS ATS scenarios are "filled-in sample returns" and an authoritative answer key | The one scenario machine-read had blank computed lines; they look like input sets | Do not count on them as expected values until opened and checked |
| 4 | "Write the engine as worksheets in code" | Unnecessary: the IRS published the rules | Plan changed |
| 5 | Legacy Prompt 1 says to remove estimator modules and rewire | The unmodified rules already accept a W-2 as an ended job; the withholding modules are simply unreachable | Less work, less risk; legacy prompt is superseded |
| 6 | Shared contract had a `dependents` array feeding the engine | The engine takes counts; eligibility is not in these rules | A checklist is needed |
| 7 | Gate: "99.9% dollar-exact agreement" with PolicyEngine | Impossible below $100,000 without Tax Table normalisation | Gate reworded |
| 8 | Contract amounts as dollar numbers | Use integer cents | Schema change |
| 9 | Early claim that Safari and Firefox WebGPU support was limited | Safari 26 supports it including on iOS; Firefox on Windows and Apple-silicon macOS | Wider reach than first stated |
| 10 | Said the rules had "about 1,013 facts" and that the UAT file has expected values for annual totals | 1,012 by parsing (engine reports 1,013 paths); the expected values are in `UatScenariosSpec.scala` (about 980 assertions) as well as the sheet | Minor |
| 11 | In the one-week scope I listed 1099-DIV as easy | Capital gain distributions (box 2a), section 199A dividends (box 5) and foreign tax (box 7) are common on real 1099-DIVs and each needs a decision | See `SCOPE.md` section 6 |

## 7. Confidence, and what would change it

| Statement | Confidence | Would be proven wrong by |
|---|---|---|
| The IRS engine and rules can be the shipping calculation core for the v1 scope | 85% | Day-2 gate failing; the assumptions audit finding a rule that cannot be corrected by overlay or small patch |
| A v1 with typed entry, text-layer PDF reading, template explanations and the full scope guard ships in about a month of part-time work | 80% | Week-2 differential agreement under 99% after scope cuts; PDF layouts too varied for anchor-based parsing |
| The same v1 **plus** an on-device vision model that reads phone photos well, on phones | 40% | The runtime spike: load time, memory, or box accuracy under 95% |
| The scope tables in `SCOPE.md` are right as written | 60% | They are from memory of form layouts; expect corrections when checked against 2026 instructions |
| Results will match a correctly prepared return to the dollar for in-scope users | 75% after gates L1 to L5 pass | Rounding conventions (T-ENG-05) or an unlisted estimator assumption |

## 8. Risks, ranked

1. **Unlisted estimator assumptions.** The rules were built to predict a year in progress. Fourteen differences are listed in `IRS_ENGINE_NOTES.md` section 7; there are surely more. Mitigation: T-ENG-04 audit, hand fixtures, differential tests.
2. **Scope realism.** Real 1099-DIVs and W-2s often contain something outside v1. If most users hit a refusal the product fails. Mitigation: measure refusal rate on real documents in January; widen scope using inputs the rules already support.
3. **Dependents.** The largest dollar effects (child credit, earned income credit) depend on eligibility the engine does not decide. Mitigation: careful checklist from the 2026 instructions; prominent notice for the earned income credit until supported.
4. **Final forms.** Line numbers and some instructions come from drafts. Mitigation: January re-verification task.
5. **Extraction variety.** Employer PDFs differ. Mitigation: typed entry always works; confirm screen; cross-checks.
6. **Model tier.** Heavy, moving target. Mitigation: optional by design.
7. **Legal.** Not researched. Mitigation: positioning, disclaimers, a professional review before public launch.
8. **Upstream changes.** The IRS repo is actively maintained and carries a draft disclaimer. Mitigation: pinned commit, checksums, re-pull procedure.
9. **Agent failure modes.** Coding agents paste from AGPL repos, edit expected values, or "fix" a failing test by weakening it. Mitigation: `AGENTS.md`, review checklist, independent verifier.

## 9. Roles and workflow from here

| Role | Who | Does | Must not |
|---|---|---|---|
| Owner | the human | Decides product, scope, legal, money; relays between tools | |
| Architect | Opus 5.5, extra high | Challenges this blueprint, finalises architecture and decisions, writes task cards, reviews implementer output | Write production code in bulk |
| Verifier | Opus or Sonnet 5.5 (or Gemini) | Writes hand fixtures, the independent Tax Table function, the differential harness; judges mismatches from primary sources | Read the engine's adapter code before writing expected values |
| Implementer | Codex | Implements one task card at a time; reports in the fixed format | Write expected values; edit fixtures; copy from AGPL repos |
| Small tasks | Sonnet 5.5 | Labels, templates, copy, converters, synthetic documents | |

Loop: architect issues a task card → implementer delivers with a phase report → verifier or architect reviews against the checklist → gate → next card. Prompts for each seat are in `PROMPTS/`.

## 10. First three days (suggested)

- **Day 1.** Owner answers `OPEN_QUESTIONS.md` O-1 to O-6. Architect reads the folder in the order in `START_HERE.md`, runs the spike, writes its disagreements, and issues T-SET-01 and T-ENG-01.
- **Day 2.** Implementer ports the IRS scenario mapping (T-ENG-02). **Gate: 30 or more of the 86 IRS scenarios reproduce exactly.** In parallel the verifier starts hand fixtures and someone runs the runtime spike (T-RT-01).
- **Day 3.** Assumptions audit (T-ENG-04) and scope-table verification (T-SCOPE-01) begin; contracts frozen.

## 11. What only the owner can decide

`OPEN_QUESTIONS.md`. The two that block design: whether the model is optional (O-3), and whether the app will be open source (O-2).

## 12. Things I did not do

Listed in `RESEARCH/VERIFICATION_LOG.md` V-05. The important ones: the IRS's own 86 scenarios were not reproduced; nothing was run in a browser; no model was run; no extraction was tested; the scope tables were not checked against 2026 instructions; no legal review.
