# Benchmark (T-ENG-11), never shipped

`corepack pnpm perf` builds the engine Worker with a benchmark page and serves it on
`http://127.0.0.1:8411/tools/perf/`. The server applies the app's Content-Security-Policy and
`no-store`. Open that address in a browser and wait for "results saved"; each run is written to
`tools/perf/dist/results/`. Options for the server, after `--`:
- `--host`: `0.0.0.0` for a phone on the same Wi-Fi, which exposes the synthetic benchmark to
  the local network while it runs;
- `--port`;
- `--results DIR`;
- `--exit-after N`.

The page checks that the CSP stops code from strings and requests to other origins, then:

1. It starts the shipped Worker, which must refuse a finished input whose screening says
   self-employment (H-06, T-ENG-07) and report an unfinished one as incomplete.
2. It times three loads of `bench-worker.ts`, which is the same Worker with a guard that refuses
   nothing.
3. It computes the verifier's 59 hand fixtures not tagged `scopePending`, each with every
   screening answer "no" (their frame, D-112), three times each. Every
   amount is compared with the verifier's expected value and with the same engine's result in
   Node; the Node result is a regression comparison, not an answer key (D-65).
4. It traces `/totalTax` for each fixture.
5. It checks that a dictionary with one byte changed is refused.

Inside the iPhone app (T-MOB-02) the same page runs from `app://local/`, probes an http origin for the CSP, and
returns its results through the app's bridge instead of the server: `corepack pnpm ios:test`.

Results and how to read them are in `docs/PERFORMANCE.md`. `serve.test.mjs` (in `pnpm test`)
checks the server: the CSP on every response, file types, no path outside the build, and
results saved only by POST.
