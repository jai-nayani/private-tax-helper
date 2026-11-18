# T-ENG-11: Worker

Issued and implemented 2026-11-18 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-ENG-11  Worker: the engine in a Web Worker, in real browsers, with timings

Goal: The app runs the engine off the UI thread (D-18, D-61). This card gives it the Worker,
proves the engine runs in browsers under the app's Content-Security-Policy, and records load
and compute times in docs/PERFORMANCE.md. TASKS: Chrome, Safari and Firefox; a laptop and two
phones.

Read first: BLUEPRINT 6.5 and 10 (the CSP line); D-18, D-22, D-61, D-74, D-89, D-102, D-104,
D-106, D-107; packages/engine-cli (the same steps, in Node).

Findings that set the design:
- The engine has never run in a browser (SPIKE/README). The vendored bundle uses no eval or
  Function constructor, no DOM, no Node built-ins, and parses XML itself, so it should run
  in a module Worker under script-src 'self'.
- tsc 5.9 (already a dev dependency) emits our TypeScript as plain ES modules, rewriting the
  .ts specifiers and copying the JSON files, so browsers can load the code as it is laid
  out, with no bundler and no new dependency.
- fetch with an `integrity` value refuses a file whose SHA-256 differs, in browsers and in
  Node 24.
- This Mac has Chrome 157 and Safari 26.6.2, not Firefox. There are no phones here.

Design:
1. packages/engine-worker, beside engine-cli; packages/engine stays free of runtime
   dependencies (AGENTS.md Always 7):
   - src/protocol.ts: the messages. Requests are compute (a TaxInput, finished or not) and
     trace (a TaxInput, one of the 24 amount fields, an optional depth), each with an id.
     Replies are ready (engine info and load timings), failed (the load failed), compute (an
     EngineOutput), trace (a trace, a refusal, or the missing fields) and error (a code, a
     message and, for bad input, the contract's errors). Each reply carries the time spent in
     the Worker.
   - src/handler.ts: no I/O. The steps engine-cli takes (checkTaxInput; incompleteReturn or
     computeReturn; assertEngineOutput), and for a trace the same check and then traceReturn,
     with every node validated against the contract. A malformed request is BAD_REQUEST.
     A known engine or contract error becomes an error reply with its code. Anything else is
     thrown, so it reaches the page as a Worker error.
   - src/host.ts: the Worker side. It fetches dist/dictionary.meta.json, then
     dist/dictionary.xml with integrity "sha256-" + the meta's hash, so the engine info never
     names rules other than those loaded. It loads the engine, posts ready (or failed), and
     answers requests in the order they came, including those sent during the load. The
     trace reader is built on the first trace request. The guard is the shipped scope guard;
     only the benchmark passes another.
   - src/worker.ts: the entry, startHost(self). src/client.ts: the page side, a promise per
     request by id; a Worker error rejects every pending request.
   - scripts/build.mjs: tsc emits the Worker, and the benchmark page, into
     packages/engine-worker/dist laid out like the repository. It copies the vendored bundle
     (checked against SHA256SUMS) and the dictionary with its metadata (checked against each
     other).
2. tools/perf: the benchmark, not shipped.
   - serve.mjs serves the build on 127.0.0.1 with the CSP (default-src 'self'; script-src
     'self'; worker-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none';
     form-action 'none'; frame-ancestors 'none') and no-store, and saves results the page
     posts back.
   - The page loads the shipped Worker (the interim guard refuses, and an unfinished input
     comes back incomplete), then a benchmark Worker that differs only by a guard that
     refuses nothing. It times three fresh loads, computes the 59 hand fixtures not tagged
     scopePending three times each, and compares all 24 amounts with the verifier's expected
     values (D-65). It traces /totalTax to depth 3 for each fixture, and checks that a
     dictionary fetched with a wrong integrity value is refused.
3. docs/PERFORMANCE.md: browser, machine, load times (each part), compute and trace times
   (first, median, 95th percentile, slowest), whether every amount matched, and what was not
   run.

Tests (offline, deterministic), in pnpm test:
- handler: refused by the shipped guard without touching the engine; incomplete without the
  engine; bad input with the contract's errors; H66's 24 amounts equal the fixture with a
  guard that refuses nothing; a trace equals traceReturn's and validates; bad requests; an
  engine that stops gives its code;
- host, with Node's own fetch over a local HTTP server: ready with the engine info of the
  metadata; requests sent during the load answered after it, in order; a dictionary changed
  by one byte, or missing, gives failed and every later request the same error;
- client against a host in-process: replies matched by id under concurrency; a Worker
  error rejects what is pending;
- build: no .ts specifier left; vendored bundle byte-identical; the emitted modules, imported
  in Node, compute H66's amounts as the source does;
- serve.mjs: the CSP and no-store on every response, JavaScript MIME types, no path outside
  the build, results saved only by POST to /results.

Done when: the tests pass from a clean checkout with the network blocked, and
docs/PERFORMANCE.md holds measured Chrome and Safari runs on this Mac, with Firefox and the two
phones listed as not run, and the steps for the owner to run them.

Do not: add a bundler or any dependency; load anything from another origin; give a number for a
refused input from the shipped Worker; install Firefox or change system settings; put real data
in the benchmark.
```
