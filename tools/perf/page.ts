// T-ENG-11 benchmark page, never shipped (D-108). It starts the shipped Worker as the app will,
// then a benchmark Worker whose guard refuses nothing, and measures loading, computing and
// tracing on the verifier's hand fixtures not tagged scopePending. Each output is compared with
// the verifier's expected amounts (D-65) and with what the same engine gives in Node (a
// regression comparison, not an answer key). Results are shown and posted to the local server.
import { EngineClient, WorkerError } from '../../packages/engine-worker/src/client.ts';
import type { Amounts } from '../../packages/contracts/src/index.ts';

interface Fixture { id: string; input: Record<string, unknown>; expected: Amounts; node: Amounts }
interface Stats { n: number; first: number; median: number; p95: number; max: number }

const LOADS = 3;
const ROUNDS = 3;

const out = document.getElementById('out') as HTMLElement;
const log = (line: string): void => { out.textContent += `${line}\n`; };
const round1 = (ms: number): number => Math.round(ms * 10) / 10;
function stats(values: readonly number[]): Stats {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (q: number): number => sorted[Math.min(sorted.length - 1, Math.ceil(q * sorted.length) - 1)] ?? Number.NaN;
  return { n: values.length, first: round1(values[0] ?? Number.NaN), median: round1(at(0.5)), p95: round1(at(0.95)), max: round1(sorted.at(-1) ?? Number.NaN) };
}
const newWorker = (path: string): Worker => new Worker(new URL(path, import.meta.url), { type: 'module' });

async function run(result: Record<string, unknown>): Promise<void> {
  const fixtures = await (await fetch('fixtures.json')).json() as Fixture[];
  const first = fixtures[0];
  if (first === undefined) throw new Error('no fixtures');
  result['fixtures'] = fixtures.length;

  // 1. The shipped Worker, started as the app will start it: the scope guard refuses a
  // self-employed household (H-06, T-ENG-07), and an unfinished input comes back incomplete (D-107).
  let t = performance.now();
  const shippedWorker = newWorker('../../packages/engine-worker/src/worker.js');
  const shipped = new EngineClient(shippedWorker);
  const shippedReady = await shipped.ready;
  const readyMs = performance.now() - t;
  const selfEmployed = { ...first.input, screening: { ...(first.input['screening'] as Record<string, boolean>), selfEmployment: true } };
  const refused = (await shipped.compute(selfEmployed)).output;
  const unfinished: Record<string, unknown> = structuredClone(first.input);
  delete unfinished['dependents'];
  const incomplete = (await shipped.compute(unfinished)).output;
  shippedWorker.terminate();
  result['shipped'] = {
    readyMs: round1(readyMs), timings: shippedReady.timings, engine: shippedReady.engine,
    refusesWithoutAmounts: refused.status === 'refused' && !('amounts' in refused),
    incompleteNamesTheField: incomplete.status === 'incomplete' && JSON.stringify(incomplete.missing) === '["/dependents"]',
  };
  log(`shipped Worker ready in ${round1(readyMs)} ms; refuses: ${String(refused.status)}; unfinished: ${String(incomplete.status)}`);

  // 2. Fresh loads of the benchmark Worker; the last one is used below.
  const loads: Record<string, number>[] = [];
  let benchWorker: Worker | undefined;
  let bench: EngineClient | undefined;
  for (let i = 0; i < LOADS; i += 1) {
    benchWorker?.terminate();
    t = performance.now();
    benchWorker = newWorker('bench-worker.js');
    bench = new EngineClient(benchWorker);
    const ready = await bench.ready;
    loads.push({ readyMs: round1(performance.now() - t), ...Object.fromEntries(Object.entries(ready.timings).map(([k, v]) => [k, round1(v)])) });
    log(`load ${i + 1}: ${JSON.stringify(loads.at(-1))}`);
  }
  result['loads'] = loads;
  if (bench === undefined || benchWorker === undefined) throw new Error('no benchmark Worker');

  // 3. Every fixture, ROUNDS times: time in the Worker, the round trip, and every amount checked.
  const inWorker: number[] = [];
  const roundTrip: number[] = [];
  const offVerifier: string[] = [];
  const offNode: string[] = [];
  let compared = 0;
  for (let r = 0; r < ROUNDS; r += 1) {
    for (const fixture of fixtures) {
      t = performance.now();
      const { output, ms } = await bench.compute(fixture.input);
      roundTrip.push(performance.now() - t);
      inWorker.push(ms);
      if (output.status !== 'ok' || output.amounts === undefined) {
        offNode.push(`${fixture.id}: status ${output.status}`);
        continue;
      }
      for (const field of Object.keys(fixture.node) as (keyof Amounts)[]) {
        compared += 1;
        const value = output.amounts[field];
        if (value !== fixture.node[field]) offNode.push(`${fixture.id} ${field}: ${value} in the browser, ${fixture.node[field]} in Node`);
        if (value !== fixture.expected[field]) offVerifier.push(`${fixture.id} ${field}: ${value}, expected ${fixture.expected[field]}`);
      }
    }
  }
  result['compute'] = { inWorkerMs: stats(inWorker), roundTripMs: stats(roundTrip), amountsCompared: compared, offNode, offVerifier };
  log(`compute: ${JSON.stringify(result['compute'])}`);

  // 4. A trace of /totalTax to depth 3 for every fixture; the first builds the trace reader.
  const traceMs: number[] = [];
  let tracesOk = 0;
  for (const fixture of fixtures) {
    const { result: answer, ms } = await bench.trace(fixture.input, 'totalTax', 3);
    traceMs.push(ms);
    if (answer.status === 'ok') tracesOk += 1;
  }
  result['trace'] = { inWorkerMs: stats(traceMs), ok: tracesOk };
  log(`trace: ${JSON.stringify(result['trace'])}`);
  benchWorker.terminate();

  // 5. A dictionary changed by one byte must be refused by the browser's integrity check.
  const tamperedWorker = newWorker('bench-worker.js?tampered');
  try {
    await new EngineClient(tamperedWorker).ready;
    result['tamperedDictionary'] = 'ACCEPTED';
  } catch (error: unknown) {
    result['tamperedDictionary'] = error instanceof WorkerError ? error.code : String(error);
  }
  tamperedWorker.terminate();
  log(`tampered dictionary: ${String(result['tamperedDictionary'])}`);
}

/**
 * The page's Content-Security-Policy is in force (D-22): code from a string and a request to
 * another origin are each stopped, and the browser itself reports the violation. A failed
 * request alone would prove nothing, since nothing listens on the other port.
 */
async function probeCsp(): Promise<{ evalBlocked: boolean; otherOriginBlocked: boolean; violations: string[] }> {
  const violations: string[] = [];
  document.addEventListener('securitypolicyviolation', (event) => violations.push(`${event.effectiveDirective} ${event.blockedURI}`));
  let evalThrew = false;
  try {
    new Function('return 1')(); // the probe: script-src 'self' must stop this
  } catch (error: unknown) {
    evalThrew = error instanceof EvalError;
  }
  // In the iPhone app (app://local, T-MOB-02) the origin to probe is an http one, the kind the app
  // must never reach; port 9 on this device, so nothing could leave even if the policy failed.
  const other = location.protocol === 'app:' ? new URL('http://127.0.0.1:9/') : new URL(location.href);
  if (location.protocol !== 'app:') other.port = String(Number(location.port) + 1);
  let fetchFailed = false;
  try {
    await fetch(other, { mode: 'no-cors' });
  } catch (error: unknown) {
    fetchFailed = error instanceof TypeError;
  }
  await new Promise((resolve) => setTimeout(resolve, 100)); // violation events arrive as tasks
  return {
    evalBlocked: evalThrew && violations.some((v) => v.startsWith('script-src')),
    otherOriginBlocked: fetchFailed && violations.some((v) => v.startsWith('connect-src')),
    violations,
  };
}

async function main(): Promise<void> {
  const result: Record<string, unknown> = {
    userAgent: navigator.userAgent, cores: navigator.hardwareConcurrency, started: new Date().toISOString(), rounds: ROUNDS,
  };
  try {
    result['csp'] = await probeCsp();
    log(`CSP: ${JSON.stringify(result['csp'])}`);
    await run(result);
    result['outcome'] = 'done';
  } catch (error: unknown) {
    result['outcome'] = `stopped: ${error instanceof WorkerError ? `${error.code} ${error.message}` : String(error)}`;
  }
  log(String(result['outcome']));
  // Inside the iPhone app (T-MOB-02) there is no server: the results go to the app through its
  // bridge, which accepts them in Debug builds only.
  const native = (window as unknown as NativeWindow).webkit?.messageHandlers?.native;
  if (native !== undefined) {
    const reply = await native.postMessage({ type: 'benchmarkResult', result });
    log(`results given to the app: ${String(reply)}`);
    return;
  }
  const posted = await fetch('/results', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(result) });
  log(`results ${posted.ok ? 'saved' : `not saved (HTTP ${posted.status})`}`);
}

interface NativeWindow { webkit?: { messageHandlers?: { native?: { postMessage(message: unknown): Promise<unknown> } } } }

void main();
