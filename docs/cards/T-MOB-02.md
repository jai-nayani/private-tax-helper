# T-MOB-02: The Xcode project, with the engine and screens inside the app

Issued and implemented 2026-11-20 by Claude, who is both architect and implementer (D-91), after the owner approved the iPhone plan (D-119, D-120). It gets the D-91 safeguards: own branch, a clean offline run, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-MOB-02  The iPhone app's shell: the web view with the engine and the screens

Goal: An iPhone app (iOS 26 or later, D-120 g) whose web view loads only the app's own files
and runs the existing screens (packages/app) and the engine Worker (packages/engine-worker)
unchanged, with a checked channel to native code that the later cards use (T-MOB-03 capture,
T-MOB-05 the model). The verifier's fixtures give their 24 amounts inside the app.

Read first: AGENTS.md; IPHONE_PLAN.md sections 3 and 7; D-22, D-108, D-117 to D-120;
packages/app/README.md; packages/engine-worker/README.md; tools/perf/README.md.

Design:
1. `corepack pnpm ios:web` assembles the web files into ios/web (not committed): the app's build
   and the Worker's build, laid out as in the browser, and manifest.json listing every file
   with its SHA-256, the entry page and the CSP (packages/app/csp.mjs). `--benchmark` adds the
   T-ENG-11 benchmark page; only a Debug build may contain it.
2. The app serves those files at app://local/ through its own URL scheme handler. Only files
   in the manifest are served, only to GET, each with the CSP, no-store and nosniff headers.
   Navigation anywhere else is refused. The web view keeps no data (a non-persistent store).
3. The bridge: window.webkit.messageHandlers.native.postMessage({ type, ... }). Each message
   is checked and an unknown type is refused. For now: "hello", and in Debug only
   "benchmarkResult".
4. The benchmark page reports through the bridge when it runs inside the app, and its CSP probe
   uses an http origin there (D-22).
5. The Xcode project is written by hand (no generator is installed and nothing is downloaded):
   one app target, one test target, Swift 6, warnings as errors. A build phase stops the build
   when ios/web is missing, or when a Release build contains the benchmark.

Tests:
- Node, in pnpm test: the assembly (layout, manifest, hashes, collisions, the benchmark only on
  request, determinism).
- Swift, `corepack pnpm ios:test` on the Simulator:
  - the file server (listed files only, methods, headers, types);
  - the bridge's message checks;
  - the bundled web files against their manifest hashes;
  - end to end, the benchmark inside the app: every amount of the 59 fixtures in scope equal to
    the verifier's and to Node's, the CSP in force, a refused input with no amounts, and a
    changed dictionary refused.

Done when: the tests pass from a clean checkout with the network blocked; load and compute
times inside the app are recorded in docs/PERFORMANCE.md (Simulator; an iPhone needs the
owner's device and signing).

Do not: change the engine, the contracts or the screens' behaviour; add any network code;
download anything; ship the benchmark in a Release build.
```
