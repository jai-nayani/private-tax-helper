# Private tax-return helper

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

## Check it yourself

| Claim | Where to look |
|---|---|
| The built app has no network code | [ios/scripts/check-binary.mjs](ios/scripts/check-binary.mjs), run by every `corepack pnpm ios:build` |
| The screens load only the app's own files | [packages/app/csp.mjs](packages/app/csp.mjs) and [ios/App/NetworkBlock.swift](ios/App/NetworkBlock.swift) |
| The IRS files are unchanged | `corepack pnpm check:vendor` compares [packages/engine/vendor/irs](packages/engine/vendor/irs) with its checksums |
| Every replaced rule has a citation | [packages/engine/rules-patches.json](packages/engine/rules-patches.json) |
| The answers match the IRS's and the verifier's | `corepack pnpm test:irs`, and [compute.test.mjs](packages/engine/tests/compute.test.mjs) in `corepack pnpm test` |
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

You need Node 20 or later. The tests run offline.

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

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Two rules matter most: never post a real tax
document or real personal data anywhere in this repository, its issues or its pull requests; and
never copy code from AGPL-licensed tax projects. To report a security or privacy problem, see
[SECURITY.md](SECURITY.md). Everyone taking part follows the
[code of conduct](CODE_OF_CONDUCT.md).

## Licence

The licence has not been chosen yet. Apache-2.0 is proposed, and it waits on legal review
([D-41](docs/DECISIONS.md)). Until a `LICENSE` file is added, no licence is granted.

Third-party code keeps its own licence. The IRS rules are in the public domain (CC0 1.0), and
llama.cpp is MIT. [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) lists everything the app
ships.
