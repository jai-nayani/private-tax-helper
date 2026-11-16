# Spike: the IRS 2026 rules running locally

This folder proves the central technical claim of the project: the IRS's own tax-year-2026 rules can be evaluated on the user's device with no server and no language model.

## Run it (needs only Node 20 or newer)

```bash
cd SPIKE
node merge-facts.mjs      # merges 43 IRS rule modules into build/twe-facts-merged.xml
node run-cases.mjs        # runs eight hand-checked returns; exits non-zero on any mismatch
```

Expected: `ALL CASES PASS`. A captured run is in `expected-output.txt`. On a cloud VM the dictionary loaded in about 0.8 s and each case took 18 to 57 ms.

## What is here

| Path | What | Origin |
|---|---|---|
| `merge-facts.mjs`, `run-cases.mjs`, `package.json` | The spike | Written for this project |
| `expected-output.txt` | Output of `run-cases.mjs` on 2026-11-16 | Generated |
| `build/twe-facts-merged.xml` | Merged rules (rebuildable) | Generated from vendored files |
| `tools/fact_inventory.py` | Parses the rules and writes the dependency reports in `../RESEARCH/generated/` | Written for this project |
| `policyengine/pe_cases.py`, `policyengine/expected-output.txt` | Same cases in PolicyEngine US 2.138.1 | Written for this project |
| `vendor/irs-twe/` | IRS Tax Withholding Estimator: 43 rule modules, the prebuilt engine, IRS tests and scenario spreadsheet, two docs | CC0, commit `31e040b58d` |
| `vendor/irs-fact-graph/docs/` | Rule-format spec and architecture notes | CC0, commit `5599f75ba3` |
| `vendor/irs-direct-file-ty2024/` | Direct File's 36 rule modules (2024 law) and five docs | CC0, commit `e365f9f434` |
| `vendor/SHA256SUMS.txt`, `vendor/VENDORED.md` | Checksums and provenance | Generated |

## Re-run the analysis

```bash
python3 tools/fact_inventory.py vendor/irs-twe/facts ../RESEARCH/generated
```

## Re-run the PolicyEngine comparison

```bash
python3 -m venv venv && ./venv/bin/pip install policyengine-us
./venv/bin/python policyengine/pe_cases.py
```

The install is large and the first simulation is slow (minutes).

## Things this spike deliberately does not do

- It does not change any IRS rule.
- It does not model withholding, refund or amount owed (the estimator's totals exclude W-2 withholding).
- It does not reproduce the IRS's own 86 scenarios; that needs `vendor/irs-twe/tests/Scenario.scala` ported.
- It has not been run in a browser.

Read `../RESEARCH/IRS_ENGINE_NOTES.md` before building on it.
