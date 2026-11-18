# engine-cli (T-ENG-10)

Reads a `TaxInput` (packages/contracts) as JSON on stdin and writes the `EngineOutput` as JSON
on stdout, for the differential harness (T-VER-03). It runs on this machine, reads the
dictionary built in `packages/engine/dist`, and sends nothing anywhere. Not reviewed or
endorsed by the IRS.

```bash
corepack pnpm build:dictionary
corepack pnpm --silent engine-cli < input.json
corepack pnpm --silent engine-cli --lines < inputs.jsonl
```

With `--lines`, each non-empty line is one TaxInput and each output is one line. `--silent`
keeps pnpm's own banner off stdout.

| Exit | Meaning |
|---|---|
| 0 | Every input gave an EngineOutput (stdout), including status "incomplete" for an input that only lacks fields |
| 1 | The engine stopped, for example on an incomplete amount after a valid input: a defect (stderr) |
| 2 | Bad JSON, a TaxInput the contract rejects, or an unknown option; the problem is named on stderr |

Every input is validated against the contract before the engine sees it, and every output
before it is printed. An input whose only problem is absent fields gets status "incomplete"
with those fields in `missing`, and the engine is not loaded for it (T-ENG-09, D-107). The scope
guard then runs (T-ENG-07, D-112): an input it refuses gets status "refused" with its refusals,
no amount is printed, and the engine is not loaded for it (D-104).

`src/run.ts` holds the logic and does no I/O; `bin/engine-cli.mjs` reads stdin and the
dictionary (and stops if the dictionary does not match its metadata). Tests:
`tests/cli.test.mjs`, in `pnpm test`.
