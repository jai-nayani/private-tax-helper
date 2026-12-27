# Private tax-return helper

[![Tests](https://github.com/jai-nayani/private-tax-helper/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/jai-nayani/private-tax-helper/actions/workflows/tests.yml)

An iPhone app, in development, that estimates a US taxpayer's 2026 federal income tax from their own
W-2 and 1099 forms, so they can check their return. Everything runs on the phone: the tax rules, the
text recognition and the language model. The app has no network code, no account and no analytics.

It does not file a return, it is not tax advice, and it is not an IRS product. The IRS has not
reviewed or endorsed it.

> **Status: in development, not released.** Tax year 2026 only. Results are estimates to help you
> understand and check a return. Do not use them to file.

## What is unusual about it

- **The rules are the IRS's own.** The calculation runs on the fact graph the IRS published as
  public-domain code for its Tax Withholding Estimator. The IRS files are never edited. Our additions
  sit beside them in an overlay, and three upstream rules are replaced by patches, each with its reason
  and its citation.
- **The language model reads, and never computes.** A small model inside the app proposes the values
  it finds on a form. Each one is checked against the recognised text, and none is used until you
  confirm it. No amount of tax ever comes from the model.
- **It refuses instead of guessing.** A situation outside its scope is named, with the reason, and
  gets no number.
- **The code does not grade itself.** The expected answers come from the IRS's own test data and from
  an independent verifier that never sees the engine's code.

## Measured results

| What was measured | Result | Report or command |
|---|---|---|
| The IRS's own test scenarios | All 86 pass: 522 of 522 return-level assertions match exactly | [T-ENG-02-results.md](docs/reports/T-ENG-02-results.md), `corepack pnpm test:irs` |
| Returns worked by hand by the independent verifier | All 59 in scope match on all 24 amounts, to the dollar; the other 13 are refused | [compute.test.mjs](packages/engine/tests/compute.test.mjs) |
| Reading forms on an iPhone 16 Pro Max | 249 of 256 printed boxes right (97.3%), 7 left empty, none wrong | [the run of December 16](docs/reports/T-MOB-05b/qwen3.5-0.8b-reading-adapter-1797411523.md) |
| Time to read one document, same run | 2.8 seconds at the median, 7.5 at the slowest | the same report |
| Size of the model on the phone | 574 MB, its reading adapter included | the same report |

**What the reading figures do not show.** The 46 documents (48 pages) were synthetic, one phone was
measured, and the same set of documents judged every version of the adapter until one passed. A
separate set, made by someone who has not seen the reader, is still to come
([T-VER-08](docs/TASKS.md)).

**What the hand-worked returns rest on.** The IRS's draft 2026 forms, because the final ones were not
out. They are checked again when the final forms are published.

## Try the engine

The rules engine also runs on the command line, without the app or a phone. This is a married couple,
one of them 65 or older, with a $70,000 and a $60,000 W-2:

```bash
corepack pnpm install
corepack pnpm build:dictionary
corepack pnpm --silent engine-cli < packages/engine-cli/examples/married-one-senior.json
```

It prints 24 amounts, in cents. Among them: a standard deduction of $33,850, the 2026 deduction for
seniors of $6,000, tax of $10,325 and a refund of $3,675. The verifier worked the same return by hand:
[H55.worksheet.md](tests/fixtures/hand/H55.worksheet.md).

## Check it yourself

| Claim | Where to look |
|---|---|
| The built app has no network code | [ios/scripts/check-binary.mjs](ios/scripts/check-binary.mjs), run by every `corepack pnpm ios:build` |
| The screens load only the app's own files | [packages/app/csp.mjs](packages/app/csp.mjs) and [ios/App/NetworkBlock.swift](ios/App/NetworkBlock.swift) |
| The IRS files are unchanged | `corepack pnpm check:vendor` compares [packages/engine/vendor/irs](packages/engine/vendor/irs) with its checksums |
| Every replaced rule has a citation | [packages/engine/rules-patches.json](packages/engine/rules-patches.json) |
| The answers match the IRS's and the verifier's | `corepack pnpm test:irs`, and [compute.test.mjs](packages/engine/tests/compute.test.mjs) in `corepack pnpm test` |
| The tests pass on a machine that is not the maintainer's | [The runs on GitHub](https://github.com/jai-nayani/private-tax-helper/actions/workflows/tests.yml), from [tests.yml](.github/workflows/tests.yml). The iPhone tests run on a Mac only |
| It refuses what it cannot handle | [packages/engine/scope-rules.json](packages/engine/scope-rules.json) and [docs/SCOPE.md](docs/SCOPE.md) |
| How well the model reads | [docs/reports/T-MOB-05b](docs/reports/T-MOB-05b), the runs that failed included |
| Why things are the way they are | [docs/DECISIONS.md](docs/DECISIONS.md), over 100 decisions, each with its reason |
| How it was built | [docs/BUILD_LOG.md](docs/BUILD_LOG.md), milestone by milestone |

## Where it stands

- **Works now:** adding a scan, a photo or a PDF of Forms W-2, 1099-INT and 1099-DIV; reading it with
  the on-device model; confirming each value; the questions about your household, children and other
  dependents; and an estimate of the refund or the amount owed, for a single filer or a married couple
  filing jointly.
- **Next:** head of household, which gets no estimate yet, and the explanation of how each number was
  reached. The engine already records what each amount was computed from, but no screen shows it.
- **Not tested yet:** real tax documents. Every document read so far was synthetic. The full path from
  the first question to an estimate has been tried on the iOS Simulator, not on an iPhone. The model's
  reading was measured on one iPhone 16 Pro Max.

Covered income is wages, interest and dividends, with the standard deduction, the 2026 deduction for
seniors, the child tax credit and the credit for other dependents. The full list is in
[docs/SCOPE.md](docs/SCOPE.md); where it differs from [docs/DECISIONS.md](docs/DECISIONS.md), the
decisions win.

## Privacy

Your documents and numbers stay on your iPhone, and they are gone when you close the app.

- The app contains no network code. A check on every build
  ([ios/scripts/check-binary.mjs](ios/scripts/check-binary.mjs)) fails if any appears.
- The screens run in a web view that loads only the app's own files, under a strict content
  security policy.
- The language model and its runtime ([llama.cpp](ios/vendor/llama.cpp/README.md), whose source
  is in this repository) are built into the app. The app never downloads a model.
- The model is Qwen3.5-0.8B (Apache-2.0) with a small reading adapter trained on synthetic documents
  only. Neither file is in this repository: see [ios/README.md](ios/README.md).

## How it is checked

The expected answers do not come from the code under test. They come from three places:

- **86 IRS test scenarios**, ported from the IRS's own test data (`corepack pnpm test:irs`).
- **72 hand-worked 2026 returns** by an independent verifier, each figure cited to its primary
  source ([tests/sources/SOURCES.md](tests/sources/SOURCES.md)). `corepack pnpm test` compares the
  engine with the 59 that are in scope, and checks that it refuses the other 13.
  `corepack pnpm test:hand` checks the returns themselves.
- **A closure audit** over 300 synthetic households (`corepack pnpm test:audit`).

Every test document is synthetic and marked as such
([tests/documents/README.md](tests/documents/README.md)). The project never uses real tax data
for testing.

## Building

You need Node 24, the version the project is tested with. The tests run offline.

```bash
corepack pnpm install
corepack pnpm test         # unit tests
corepack pnpm typecheck
corepack pnpm app:dev      # the screens in a desktop browser, on 127.0.0.1:8413
```

The iPhone app needs a Mac with Xcode 27 or later:

```bash
corepack pnpm ios:build    # builds the app for a Simulator, then the binary check
corepack pnpm ios:test     # unit and UI tests on a Simulator, then the binary and snapshot checks
```

[AGENTS.md](AGENTS.md) lists every command, and [ios/README.md](ios/README.md) explains how the
app fits together.

## Repository map

| Path | What it is |
|---|---|
| `packages/engine` | The rules engine: the IRS fact graph (in `vendor/irs`, unchanged), our overlay, the scope guard and the trace |
| `packages/engine-worker` | The engine in a Web Worker |
| `packages/engine-cli` | The engine on the command line: a TaxInput in, the result out |
| `packages/reading` | What turns a page's text and the model's proposals into values to confirm, shared by the app and the tools |
| `packages/contracts` | The input and output schema shared by the engine and the screens |
| `packages/app` | The screens (React), which run inside the iPhone app |
| `ios` | The iPhone app: a native shell, document capture and text, and the on-device model |
| `tests` | IRS scenarios, the hand-worked returns, the synthetic documents, the sources they cite |
| `tools` | The closure audit, the IRS scenario port, the benchmark page and the generator of the synthetic documents |
| `docs` | Decisions, scope, task cards and research. [docs/DECISIONS.md](docs/DECISIONS.md) records every decision with its reason |

## How it is built

The project is built with AI coding agents working under written rules
([AGENTS.md](AGENTS.md)): one model plans and reviews each task, another writes the code, and an
independent verifier writes the expected answers without seeing the code. The maintainer makes
the decisions, and each one is recorded in [docs/DECISIONS.md](docs/DECISIONS.md).

## What other projects can reuse

- **The engine on its own.** It takes a household as JSON and returns the amounts as JSON, on top of the
  IRS's fact graph ([packages/engine-cli](packages/engine-cli/README.md),
  [the schema](packages/contracts)).
- **72 returns for tax year 2026, worked by hand**, each with a worksheet that cites the form line or the
  law behind every figure ([tests/fixtures/hand](tests/fixtures/hand)). They can test any tax program.
- **Synthetic W-2s and 1099s** as PDFs, scans and photos, with the right answer for every box, and the
  generator that makes them ([tests/documents](tests/documents/README.md)).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Two rules matter most: never post a real tax
document or real personal data anywhere in this repository, its issues or its pull requests; and
never copy code from AGPL-licensed tax projects. To report a security or privacy problem, see
[SECURITY.md](SECURITY.md). Everyone taking part follows the
[code of conduct](CODE_OF_CONDUCT.md).

## Licence

Copyright 2026 jai-nayani. The project's own code and documents are under the
[Apache License 2.0](LICENSE).

Third-party code keeps its own licence. The IRS rules are in the public domain (CC0 1.0), and
llama.cpp is MIT. [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) lists everything the app
ships.
