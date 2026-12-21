// T-APP-06 (D-134): the page's one engine Worker (packages/engine-worker), started when the first
// estimate is asked for. The Worker's files are not part of this build: they sit beside it in the
// app, under packages/ (ios/scripts/assemble-web.mjs). The input goes to the Worker and nowhere else.
import { EngineClient } from '../../engine-worker/src/client.ts';
import type { EngineOutput, TaxInput } from './contracts.ts';

/** From the page's own address. Not a literal inside `new Worker`, which Vite would try to bundle (D-108). */
export const WORKER_PATH = 'packages/engine-worker/src/worker.js';

let running: { readonly worker: Worker; readonly client: EngineClient } | null = null;

function start(): { readonly worker: Worker; readonly client: EngineClient } {
  const worker = new Worker(new URL(WORKER_PATH, document.baseURI), { type: 'module' });
  return { worker, client: new EngineClient(worker) };
}

/** Stops the Worker, so the next estimate starts a new one. */
export function stopEngine(): void {
  running?.worker.terminate();
  running = null;
}

/** The engine's output for a finished input. After any failure the Worker is stopped, so trying again starts afresh. */
export async function estimate(input: TaxInput): Promise<EngineOutput> {
  running ??= start();
  const { client } = running;
  try {
    await client.ready;
    return (await client.compute(input)).output;
  } catch (error: unknown) {
    if (running?.client === client) stopEngine();
    throw error;
  }
}
