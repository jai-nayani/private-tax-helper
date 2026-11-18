# engine-worker (T-ENG-11)

The engine in a module Web Worker, for the app (D-18, D-61, D-108). It runs on the user's
device and fetches only the two dictionary files next to its own code; nothing else leaves
the Worker except replies to the page. Not reviewed or endorsed by the IRS.

```bash
corepack pnpm build:worker      # packages/engine-worker/dist, browser modules laid out like the repository
```

```js
import { EngineClient } from './packages/engine-worker/src/client.js';
const client = new EngineClient(new Worker(new URL('./packages/engine-worker/src/worker.js', import.meta.url), { type: 'module' }));
const { engine, timings } = await client.ready;           // rejects if the engine could not load
const { output } = await client.compute(taxInput);         // EngineOutput: ok, refused or incomplete
const { result } = await client.trace(taxInput, 'totalTax', 3);
```

- `src/protocol.ts`: the messages.
- `src/handler.ts`: one request to one reply, with no I/O. It takes the same steps as engine-cli, D-104 and D-107: check the input against the contract; give the missing fields, or run the guard and then the engine; validate the output.
- `src/host.ts`: the Worker side. It fetches `dictionary.meta.json`, then `dictionary.xml` with its integrity value, loads the engine and posts `ready` or `failed`. It answers requests in the order they came.
- `src/worker.ts`: the Worker's entry.
- `src/client.ts`: the page side.

Errors reach the page as `WorkerError` with a code:

| Code | When |
|---|---|
| `BAD_TAX_INPUT` | Bad input, with the contract's errors |
| `BAD_REQUEST` | A malformed request |
| `NO_DICTIONARY`, `BAD_DICTIONARY_META`, `ENGINE_LOAD` | The engine could not load |
| `WORKER_ERROR` | The Worker itself stopped |
| `INTERNAL` | A defect, also reported with `reportError` |
| The engine's own codes | The engine stopped |

`scripts/build.mjs` emits the TypeScript with tsc (no bundler). It copies the vendored bundle
after checking SHA256SUMS, and the dictionary after checking it against its metadata. It
replaces each JSON module import with a generated `.json.js` module, because Safari 26.6 loads
no JSON module inside a Worker.

Tests: `tests/worker.test.mjs`, in `pnpm test`. It covers:
- the handler;
- the host, over Node's own fetch and a local server, including a dictionary changed by one byte;
- the client;
- the build: the emitted modules are imported in Node and compute a fixture.

The benchmark in real browsers is `tools/perf` (`corepack pnpm perf`); results are in
`docs/PERFORMANCE.md`.
