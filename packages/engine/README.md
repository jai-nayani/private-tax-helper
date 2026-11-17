# Engine package (T-ENG-01)

This is the unmodified IRS engine and dictionary scaffold. It has no runtime
package dependencies. The adapter, overlay, scope guard and Worker are later cards.
It is not reviewed or endorsed by the IRS.

`loadEngine(xml)` imports dictionary text without file or network access and
returns `newGraph()`. Every new graph sets `/overrideDate` to `2026-12-31`
(AGENTS.md Always 3). `scripts/read-dictionary.mjs` is the separate Node-only
file reader. Pass money as decimal strings and integers only for Int facts.
`getFact` reads `result.get.toString()` and preserves `complete`; an incomplete
value is not a completed return. Failed operations throw `FactError` with
`code`, `path` and the original `cause`.

The pinned bundle returns validation errors as well as throwing exceptions.
Its string setters return `errorType`/`errorName`/`expectedValue`; Boolean and
Int setters return Scala Tuple2 results whose first component reports success.
The wrapper checks both, including failed Int limits. These behaviours are tested.

From the workspace root, use the commands in root AGENTS.md. Installation needs
the npm registry; tests, type checking and dictionary builds need no network.
TypeScript 5.9.3 and Vitest 3.2.4 are the only direct development dependencies.
`snapshot:engine` uses Node 24's built-in TypeScript stripping and writes a
labelled regression snapshot. Tests never regenerate it. The eight provisional
expected cases come solely from task T-ENG-01 and
`docs/RESEARCH/VERIFICATION_LOG.md` V-01 under D-65. E-naive deliberately
demonstrates upstream dividend double counting; it is not a correct return.
The snapshot's 112 values and completeness flags are also checked against the
captured spike output.

`check:vendor` checks every payload byte against SHA256SUMS and cross-checks
the inventory and hashes against the original spike manifest. SHA256SUMS and
VENDORED.md are local metadata excluded from the upstream payload inventory.
The initial provisioning script refuses to overwrite an existing vendor folder.
Dictionary builds check integrity first, preserve the spike merge byte format,
and generate deterministic ignored `dist/` XML and metadata without timestamps.
The dictionary reports 1,013 engine paths versus 1,012 XML fact definitions
(U-13); identifying the additional path is not part of this scaffold.

No tax rules are added or changed. Source provenance is recorded in
vendor/irs/VENDORED.md; the payload is pinned to IRS-Public/tax-withholding-estimator
commit 31e040b58d57c68d17309f8c1942969d2dae93b4 (CC0).
