# Private tax-return helper

An iPhone app, in development, that helps a US taxpayer understand and check their 2026 federal
income tax return. It is built to read their own W-2 and 1099 forms, compute the return with rules
the IRS published as public-domain code, and explain each result in plain words. Everything runs
on the phone: the app has no network code, no account and no analytics.

It does not file a return, it is not tax advice, and it is not an IRS product. The IRS has not
reviewed or endorsed it.

> **Status: in development, not released.** Tax year 2026 only. Results are estimates to help you
> understand and check a return. Do not use them to file.

## Where it stands

- **Built:** the rules engine with its scope guard and trace; the iPhone shell, which has no network
  code; and document capture with text recognition.
- **In progress:** the on-device language model.
- **Next:** reading values with the model, the screen where you confirm them, and the
  explanations.

## What it is built to do

- **Reads your documents.** Forms W-2, 1099-INT and 1099-DIV, from a scan, a photo or a PDF.
  A small language model inside the app proposes each value. Nothing is used until you confirm it.
- **Computes with the IRS's own rules.** The calculation runs on the rules the IRS published as
  open source (its Tax Withholding Estimator's fact graph). It runs unchanged, with our additions
  kept beside it in an overlay. The language model never computes an amount.
- **Explains the result.** Each line comes with the facts it was computed from.
- **Refuses what it cannot handle.** A situation outside its scope is named, with the reason. The
  app never guesses and never drops an item silently. The supported filing statuses are single,
  married filing jointly and head of household. The covered income is wages, interest and
  dividends; the standard deduction, the child tax credit and the credit for other dependents
  are included. The full list is in
  [docs/SCOPE.md](docs/SCOPE.md); where it differs from [docs/DECISIONS.md](docs/DECISIONS.md),
  the decisions win.

## Privacy

Your documents and numbers stay on your iPhone, and they are gone when you close the app.

- The app contains no network code. A check on every build
  ([ios/scripts/check-binary.mjs](ios/scripts/check-binary.mjs)) fails if any appears.
- The screens run in a web view that loads only the app's own files, under a strict content
  security policy.
- The language model and its runtime ([llama.cpp](ios/vendor/llama.cpp/README.md), whose source
  is in this repository) are built into the app. Nothing is downloaded from a model host.

## How it is checked

The expected answers do not come from the code under test. They come from three places:

- **86 IRS test scenarios**, ported from the IRS's own test data (`corepack pnpm test:irs`).
- **72 hand-worked 2026 returns** by an independent verifier, each figure cited to its primary
  source ([tests/sources/SOURCES.md](tests/sources/SOURCES.md); `corepack pnpm test:hand`).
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
