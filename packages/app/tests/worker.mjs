// T-APP-06: the engine Worker for the tests of the estimate screen: the Worker's own handler with
// the shipped dictionary and scope guard, in this process, behind the Worker interface the page uses.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { engineInfoFromMeta, loadEngine } from '../../engine/src/index.ts';
import { handle } from '../../engine-worker/src/handler.ts';

const dist = join(dirname(fileURLToPath(import.meta.url)), '../../engine/dist');
const info = engineInfoFromMeta(JSON.parse(readFileSync(join(dist, 'dictionary.meta.json'), 'utf8')), '0.0.0');
const context = {
  engine: loadEngine(readFileSync(join(dist, 'dictionary.xml'), 'utf8')),
  traceDictionary: () => { throw new Error('the estimate asked for a trace'); },
  info,
};

/**
 * Puts a Worker class in place and returns the ones the page starts. `answer` may change or hold
 * back a reply: it is given the request and the true reply, and returns a promise of the reply.
 */
export function installWorker({ answer = async (_request, reply) => reply, fails = false } = {}) {
  const started = [];
  globalThis.Worker = class {
    constructor(url, options) {
      this.url = String(url);
      this.options = options;
      this.requests = [];
      this.stopped = false;
      this.listeners = { message: [], error: [] };
      started.push(this);
      queueMicrotask(() => this.say(fails ? { kind: 'failed', error: { code: 'NO_DICTIONARY', message: 'no dictionary' } } : { kind: 'ready', engine: info, timings: {} }));
    }
    say(data) { if (!this.stopped) for (const listener of this.listeners.message) listener({ data }); }
    addEventListener(type, listener) { this.listeners[type].push(listener); }
    terminate() { this.stopped = true; }
    postMessage(request) {
      this.requests.push(structuredClone(request));
      void answer(request, handle(context, structuredClone(request))).then((reply) => this.say(reply));
    }
  };
  return started;
}
