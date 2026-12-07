# Contributing

Thank you for helping. This app handles people's tax returns, so its rules are strict. Please
read this page before you open an issue or a pull request.

## Never post real tax data

**Never put a real tax document or real personal data anywhere in this repository**: not in
issues, pull requests, comments, screenshots, test files or commit messages. This includes your
own documents and any data that would identify a person, an employer or a bank account.

To show a problem, make up the numbers. Synthetic data must be obviously fake:
- Social Security numbers are masked (`XXX-XX-1234`), or start with 000, which is never issued
  (`000-12-3456`).
- Employer numbers (EINs) start with `00-`, and states are `ZZ`.
- Names contain SAMPLE or TEST.
- Documents say "SYNTHETIC TEST DOCUMENT - NOT A REAL TAX FORM".

[tests/documents/README.md](tests/documents/README.md) shows how the project's own test
documents are made. If you post real data by mistake, tell the maintainer straight away through
the private route in [SECURITY.md](SECURITY.md), so it can be removed.

## Before you start

Open an issue first, unless the fix is small. The scope is deliberately narrow: the federal
return for tax year 2026, with Forms W-2, 1099-INT and 1099-DIV
([docs/SCOPE.md](docs/SCOPE.md)). Many tax situations are refused on purpose, because a refused
input is safer than a guessed one.

[docs/DECISIONS.md](docs/DECISIONS.md) records why things are the way they are. It wins over
every other document.

## The rules

[AGENTS.md](AGENTS.md) holds the full rules. They apply to people as much as to coding agents.
The ones that matter most:

1. **Nothing leaves the device.** No network code, no analytics, no error reporting service, and
   no third-party script, font or image.
2. **The language model never computes an amount** and is never the source of a tax rule.
   Numbers come from the rules engine only.
3. **Cite every tax rule.** A rule, a form line or a threshold needs its primary source: the 2026
   IRS form, its instructions, or Rev. Proc. 2025-32. If you cannot cite it, open an issue
   instead of guessing.
4. **Do not copy from AGPL-licensed tax projects**, such as `ustaxes/ustaxes` or
   `filedcom/opentax`. This covers their code, tests, fixtures and text. You may read them to
   understand a problem; then write your own solution without looking.
5. **Leave the IRS files alone.** Files under `packages/engine/vendor/irs/` stay byte-identical
   to the IRS's own. Changes in behaviour go in the overlay.
6. **Never change an expected value to make a test pass**, and never weaken a check: no skipped
   tests, no loosened tolerances. If a test fails, fix the code, or open an issue with the
   citation.
7. **No floating-point money.** Use integer cents in code, and decimal strings at the engine
   boundary.
8. **Never imply that the IRS backs this app.** The approved wording is "built on public-domain
   code published by the IRS; not reviewed or endorsed by the IRS".

## Checks

```bash
corepack pnpm install
corepack pnpm test
corepack pnpm typecheck
```

A change to the tax rules also runs `corepack pnpm test:irs`, `corepack pnpm test:hand` and
`corepack pnpm test:audit`. A change under `ios/` also runs `corepack pnpm ios:test` on a Mac with
Xcode. Tests are deterministic and run offline.

## Pull requests

- One change per pull request, with a test for every change in behaviour.
- Say what you checked and what you did not.
- For a tax rule, cite the source in the code and in the description.
- The pull request template has a short checklist. Please fill it in.

## Licence

Contributions are accepted once the project's licence is published (see the Licence section of
the [README](README.md)). A contribution is then made under that licence.
