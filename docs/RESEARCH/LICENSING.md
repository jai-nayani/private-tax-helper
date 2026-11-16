# Licensing notes

Not legal advice. The author is an AI, not a lawyer. These are readings of licence files in the repos on 2026-11-16. Have a lawyer confirm before shipping anything commercial.

## What each licence file says

| Source | Licence file | Reading |
|---|---|---|
| `IRS-Public/tax-withholding-estimator` | `LICENSE.md`: work of the US government, public domain in the US; rights waived worldwide under CC0 1.0 | Free to copy, modify, ship, sell. No attribution required. |
| `IRS-Public/fact-graph` | `LICENSE.md`: same wording | Same |
| `IRS-Public/direct-file` | `LICENSE`: same wording | Same |
| `ustaxes/ustaxes` | `LICENSE`: GNU AGPL v3 | Copyleft that also triggers when users interact with a modified version over a network |
| `filedcom/opentax` | `LICENSE`: GNU AGPL v3. `LICENSE.commercial`: paid alternative. `NOTICE`: reserves to Filed Inc. the right to apply as an IRS e-file software developer or transmitter using the codebase or derivatives | Same as AGPL, plus an extra restriction around e-file authorisation |
| TaxCalcBench (Column Tax) | MIT, per the copy in opentax's `benchmark/taxcalcbench/LICENSE.upstream` | Permissive; keep the notice |
| PolicyEngine US | Not checked | Check before redistributing. Using it as a separate test tool is ordinary use. |
| Gemma model weights | Not checked | Read Google's Gemma terms before hosting or redistributing weights |
| US Web Design System, pdf-lib (vendored in TWE) | Not checked | Not used by this project so far |

## Working rules adopted

1. **Ship only CC0 code and our own code.** Keep upstream IRS files byte-identical and record their hashes (`SPIKE/vendor/SHA256SUMS.txt`).
2. **Never copy from the AGPL repos**: no code, no test fixtures, no documentation text. Reading them to learn how a problem is solved is fine; then close the file and write our own.
3. **AGPL tools may be run as separate programs** in a private test harness to compare outputs. Do not link them in, do not vendor them, do not ship them.
4. Coding agents must be told rule 2 explicitly in every prompt, because they will otherwise happily paste.
5. If the owner decides to open-source the app, the constraint in rule 2 could be relaxed by choosing AGPL for the whole app. That is a business decision (OPEN_QUESTIONS O-2), and opentax's NOTICE would still apply to anything derived from it.

## IRS disclaimers and how they constrain the product

The TWE and fact-graph READMEs state that the IRS does not endorse, maintain or guarantee the code, assumes no liability, and that the TWE repo contains draft code that is not an official IRS tool and must not be used by taxpayers to estimate withholding.

Product consequences:
- Never use IRS logos, the IRS name as a brand, or wording that implies endorsement or that this is an IRS product.
- It is accurate to say the calculation uses rules the IRS published as open source. Say it once, factually, with the disclaimer that the IRS does not endorse or warrant this app.
- The app's own disclaimer must say results are estimates to help the user understand and check a return, not tax advice.

## Open legal questions for a professional (none researched)

- Whether an app that computes but does not file, and charges or does not charge, makes its operator a "tax return preparer" under federal or state rules.
- Whether any federal or state rule on safeguarding taxpayer information applies when the operator never receives the data.
- Required consumer disclosures in the states where it is offered.
- Trademark and naming constraints.
- Terms for hosting model weights.
