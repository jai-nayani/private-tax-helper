# Performance: the engine in browsers (T-ENG-11)

Measured 2026-11-18 with `corepack pnpm perf` (`tools/perf`, D-108). The raw results are in
`docs/reports/T-ENG-11/`. Synthetic data only: the verifier's 59 hand fixtures not tagged
`scopePending`. Not reviewed or endorsed by the IRS.

## What was measured

The benchmark page runs under the app's Content-Security-Policy (D-22) and does the following:

1. It starts the shipped Worker (`packages/engine-worker/src/worker.js`) as the app will. That
   Worker's interim guard refuses everything (D-104), and an unfinished input comes back
   incomplete (D-107).
2. It loads a benchmark Worker three times. That Worker is the same code with a guard that
   refuses nothing.
3. It computes every fixture three times. All 24 amounts are compared with the verifier's
   expected values (D-65) and with what the same engine gives in Node.
4. It traces `/totalTax` to depth 3 for every fixture.
5. It checks that the browser refuses a dictionary with one byte changed.

**Load parts:**
- **code:** from the Worker's start to its first line. This covers fetching and compiling the 7.7 MB IRS bundle and our modules.
- **meta:** fetching `dictionary.meta.json`.
- **dictionary:** fetching `dictionary.xml`, with its integrity value checked by the browser.
- **engine:** building the engine from the XML (`FactDictionaryFactory.importFromXml`).
- **ready:** the whole load as the page sees it.

**Compute:** one TaxInput to an EngineOutput: validating it, building a graph, writing it, and
reading the 24 amounts. The time spent in the Worker and the page's round trip differ by at most
3 ms. The first compute in each run is the slowest (the JavaScript engine is still warming up).
The first trace also builds the trace's dictionary reader.

## Laptop: Apple M2, 8 cores, 16 GB, macOS 26.6.2

| | Chrome 157 (headless) | Safari 26.6.2 |
|---|---|---|
| Shipped Worker, ready (2 runs) | 313, 293 ms | 421, 414 ms |
| Benchmark Worker, ready (6 loads) | 287 to 295 ms | 394 to 485 ms |
| … code | 103 to 111 ms | 105 to 124 ms |
| … meta + dictionary | 4 to 7 ms | 7 to 9 ms |
| … engine | 172 to 174 ms | 281 to 370 ms |
| Compute, first (the slowest in every run) | 35 to 36 ms | 44 to 55 ms |
| Compute, median / 95th percentile | 10.8 / 17.5 ms | 10 / 20 to 22 ms |
| Trace of `/totalTax`, first (builds the reader) | 34 to 36 ms | 29 to 37 ms |
| Trace, median / 95th percentile | 10.5 / 17 ms | 9 / 21 ms |
| Amounts compared per run | 4,248, 0 differences | 4,248, 0 differences |
| CSP: code from a string, and a request to another origin | both stopped, each reported by the browser | both stopped, each reported by the browser |
| Dictionary with one byte changed | refused (`NO_DICTIONARY`) | refused (`NO_DICTIONARY`) |

The "0 differences" row covers both comparisons in every run. Every amount equals Node's, and
every amount equals the verifier's except H51's additional child tax credit, total payments and
refund. Those three were the T-ENG-15 gap, fixed since by patch P-03 (D-116); the benchmark page
no longer skips them, and these measurements predate the fix.

For comparison, Node 24.22.1 on the same Mac took 146 to 149 ms to import the engine and 252 to
256 ms to build it from the XML. Its compute median was 12.2 ms and its 95th percentile 20 ms.

How to read these numbers:
- **Network excluded:** the files came from 127.0.0.1 with `Cache-Control: no-store`, so download time is not included. A first visit downloads about 8.7 MB (0.94 MB gzipped), almost all of it the IRS bundle:

  | File | Size | Gzipped |
  |---|---|---|
  | IRS bundle | 7,728,873 bytes | 832,419 |
  | Dictionary | 770,805 bytes | 78,177 |
  | Our modules | 177,771 bytes | 33,991 |

- **Clock resolution:** Safari's clock in a Worker has a resolution of about 1 ms.
- **Chrome:** ran headless, with a throwaway profile and no extensions.
- **Safari:** ran in a background tab of the owner's own Safari.
- **Memory:** not measured. Browsers offer no standard way to measure it without cross-origin isolation.

## Findings

- The engine had never run in a browser (`SPIKE/README.md`). It runs unchanged in a module
  Worker in Chrome and Safari under `script-src 'self'`. The IRS bundle needs no `eval` and no
  WebAssembly, and it parses XML itself.
- Safari 26.6.2 does not load a JSON module (`import … with { type: 'json' }`) inside a module
  Worker, though it does in a page. The Worker stopped with a bare error event. The browser build
  therefore replaces each JSON import with a generated module that calls `JSON.parse` on the same
  text (D-108).
- Loading takes about 0.3 s in Chrome and 0.4 s in Safari, most of it building the engine. Off the
  UI thread, as D-18 intended, that is acceptable at app start. Each compute or trace takes about
  10 ms, so the app can recompute on every confirmed change.

## iOS Simulator: iPhone 17, iOS 26.2 (Xcode 27.2), on the same Mac (2026-11-19)

Run after patch P-03 (T-ENG-15), in Safari in the iOS Simulator. **The Simulator runs on the Mac's
processor, so these times are not a phone's.** The run checks that iPhone Safari's engine gives the
same amounts and enforces the same policy.

| | iOS Safari 26.2 (Simulator) |
|---|---|
| Shipped Worker, ready | 1,383 ms |
| Benchmark Worker, ready (3 loads) | 1,006 to 1,273 ms |
| … engine | 817 to 945 ms |
| Compute, first / median / 95th percentile | 186 / 23 / 54 ms |
| Trace of `/totalTax`, first / median / 95th percentile | 62 / 18 / 38 ms |
| Amounts compared | 4,248; 0 differences from Node and 0 from the verifier, H51 included (P-03) |
| CSP: code from a string, and a request to another origin | both stopped, each reported by the browser |
| Dictionary with one byte changed | refused (`NO_DICTIONARY`) |

Raw result: `reports/T-ENG-11/ios-simulator-26.2-run-1.json`. Real iPhones are measured inside the
app (T-MOB-02, T-MOB-05; D-120). The benchmark server answers its bare address (`/`) with an empty
404 and no content type, which iOS Safari offers to download; only `/tools/perf/` is the page.

## Inside the iPhone app: iPhone 17 Simulator, iOS 26.2 (T-MOB-02, 2026-11-20)

The same benchmark, run inside the app (`ios/`): the app's own web view, its files served by the
app at `app://local/`, results passed back through the app's bridge. **The Simulator runs on the
Mac's processor, so these are not a phone's times.** Two runs: the Swift test (the benchmark beside
the test runner and a second web view) and the app launched alone with `-benchmark`.

| | Swift test | App launched alone |
|---|---|---|
| Shipped Worker, ready | 1,224 ms | 551 ms |
| Benchmark Worker, ready (3 loads) | 528 to 663 ms | 445 to 482 ms |
| … engine | 409 to 532 ms | 344 to 372 ms |
| Compute, first / median / 95th percentile | 68 / 22 / 69 ms | 48 / 13 / 26 ms |
| Trace, first / median / 95th percentile | 52 / 15 / 43 ms | 39 / 12 / 26 ms |
| Amounts compared | 4,248; 0 differences from Node or the verifier | 4,248; 0 and 0 |
| CSP (sent by the app's file server): code from a string, a request to `http://127.0.0.1:9/` | both stopped, each reported | both stopped |
| Dictionary with one byte changed | refused (`NO_DICTIONARY`) | refused |

Raw results: `reports/T-MOB-02/`. The app is 9.3 MB in a Release build for the Simulator (the
benchmark is not in it). An iPhone needs the owner's device and signing (T-MOB-05).

## Inside the iPhone app: iPhone 16 Pro Max, iOS 27.2.1 (T-MOB-02, 2026-12-09)

The owner's iPhone (iPhone17,2, 8 GB), connected by cable, running a Debug build of the app
launched alone with `-benchmark`. It was signed with the owner's Personal Team under a temporary
bundle identifier, as in `ios/README.md`. Same benchmark, same 59 fixtures and 3 rounds as the
Simulator run above, whose figures are repeated for comparison. The web view reports 4 cores and
an iOS 18.7 user agent: WebKit gives fixed values there, not the phone's own.

| | iPhone 16 Pro Max | Simulator, app launched alone |
|---|---|---|
| Shipped Worker, ready | **382 ms** | 551 ms |
| … engine | 299 ms | 409 ms |
| Benchmark Worker, ready (3 loads) | 360 to 381 ms | 445 to 482 ms |
| … engine | 295 to 317 ms | 344 to 372 ms |
| Compute, first / median / 95th percentile | **52 / 11 / 21 ms** | 48 / 13 / 26 ms |
| Trace, first / median / 95th percentile | 30 / 9 / 24 ms | 39 / 12 / 26 ms |
| Amounts compared | **4,248; 0 differences from Node or the verifier** | 4,248; 0 and 0 |
| CSP: code from a string, a request to `http://127.0.0.1:9/` | both stopped, each reported | both stopped |
| Dictionary with one byte changed | refused (`NO_DICTIONARY`) | refused |
| A refused input | no amounts | no amounts |

Raw result: `reports/T-MOB-02/app-launch-iphone-16-pro-max-ios-27.2.1.json`. The owner has one
iPhone and no 6 GB phone (D-128 a), so this is the only phone measured.

## Not run yet

Both need the owner.

| Where | Why not | How |
|---|---|---|
| Firefox | Not installed on this Mac, and this session installs nothing | Install Firefox, run `corepack pnpm perf`, open the printed address in Firefox, and wait for "results saved". Results go to `tools/perf/dist/results/`. |
| Two phones | Superseded by D-120: v1 is an iPhone app, and phones are measured inside it (T-MOB-02, T-MOB-05). Kept for the record: no phones here, and phones were optional for the web app (D-74, D-89) | Run `corepack pnpm perf -- --host 0.0.0.0` and open `http://<the Mac's address>:8411/tools/perf/` on each phone, on the same Wi-Fi. This exposes the benchmark, which holds synthetic data only, to the local network while it runs; stop it with Ctrl-C. Over plain http the page is not a secure context. Whether the browser's integrity check runs there is not verified. |
