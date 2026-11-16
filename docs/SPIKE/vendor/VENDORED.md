# Vendored third-party files

All files under this directory were copied unchanged from public IRS repositories on 2026-11-16, except one rename noted below. Checksums: `SHA256SUMS.txt`, in standard `sha256sum` format. Verify with `sha256sum -c SHA256SUMS.txt` from this directory.

| Directory | Upstream repo | Commit | Upstream path | Licence |
|---|---|---|---|---|
| `irs-twe/facts/` | IRS-Public/tax-withholding-estimator | `31e040b58d57c68d17309f8c1942969d2dae93b4` | `src/main/resources/twe/facts/` | CC0 1.0 / US public domain |
| `irs-twe/factgraph-3.1.0.mjs` | same | same | `src/main/resources/twe/website-static/vendor/fact-graph/factgraph-3.1.0.js` | same |
| `irs-twe/tests/` | same | same | `src/test/resources/csv/…2026-04-30.csv`, `src/main/scala/gov/irs/twe/scenarios/Scenario.scala`, `src/test/scala/gov/irs/twe/factDictionary/scenarios/UatScenariosSpec.scala`, `…/StandardDeductionSpec.scala` | same |
| `irs-twe/docs/` | same | same | `docs/adr/001-twe-architecture.md`, `docs/taxes/withholdings-basics.md`, `src/main/resources/twe/website-static/js/fg-components.js` (saved as `fg-components.reference.js`) | same |
| `irs-twe/LICENSE.md`, `README.upstream.md` | same | same | repo root | same |
| `irs-fact-graph/` | IRS-Public/fact-graph | `5599f75ba3047294c1b46e16eb3141dcde046643` | `docs/`, `LICENSE.md`, `README.md` | same |
| `irs-direct-file-ty2024/tax/` | IRS-Public/direct-file | `e365f9f43446010af36cccf7edecc52953c00fe9` | `direct-file/backend/src/main/resources/tax/` | same |
| `irs-direct-file-ty2024/docs/` | same | same | `docs/adr/` (three files), `docs/design/` (two files) | same |

**Rename:** `factgraph-3.1.0.js` is stored as `factgraph-3.1.0.mjs` so Node treats it as an ES module without a `package.json` flag. The bytes are identical to upstream.

**Not vendored on purpose:** anything from `ustaxes/ustaxes` or `filedcom/opentax` (AGPL).

**IRS disclaimer (paraphrased):** the IRS does not endorse, maintain or guarantee this code and accepts no liability for its use. The estimator repository describes itself as draft and not an official tool.

## Updating

1. Pull the new upstream commit.
2. Replace the files, regenerate `SHA256SUMS.txt`, update the commit in this table.
3. Run `node merge-facts.mjs && node run-cases.mjs` and the full test suite.
4. Diff `RESEARCH/generated/tax_year_tagged_facts.md` before and after to see what the IRS changed.
