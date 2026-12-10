// T-MOB-05b: the shipped engine, for building the explanation sheets and the tests. It is read from
// packages/engine/dist (made by `corepack pnpm build:dictionary`) and loaded once. Node runs the
// engine's .ts sources directly, as the other tools do. Nothing here is sent anywhere.
import { readFileSync } from 'node:fs';
import { computeReturn, engineInfoFromMeta, loadEngine } from '../../packages/engine/src/index.ts';

const dist = new URL('../../packages/engine/dist/', import.meta.url);
let shipped = null;

/** The shipped dictionary's XML, the engine built from it, and the info a result reports. */
export function shippedEngine() {
  if (shipped === null) {
    const xml = readFileSync(new URL('dictionary.xml', dist), 'utf8');
    const meta = JSON.parse(readFileSync(new URL('dictionary.meta.json', dist), 'utf8'));
    shipped = { xml, engine: loadEngine(xml), info: engineInfoFromMeta(meta, '0.0.0-g-rt') };
  }
  return shipped;
}

/** The return for one TaxInput, with the shipped scope guard, as the app computes it. */
export function computeShipped(input) {
  const { engine, info } = shippedEngine();
  return computeReturn(engine, input, info);
}
