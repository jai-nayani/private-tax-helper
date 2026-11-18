// T-ENG-12: the shipped dictionary and a way to read one household's 24 amounts.
import { readFileSync } from 'node:fs';
import { validateEngineOutput } from '../../packages/contracts/src/index.ts';
import { computeReturn, engineInfoFromMeta, loadEngine } from '../../packages/engine/src/index.ts';
import { passGuard } from './generate.mjs';

const dist = new URL('../../packages/engine/dist/', import.meta.url);
export const xml = () => readFileSync(new URL('dictionary.xml', dist), 'utf8');
export const info = engineInfoFromMeta(JSON.parse(readFileSync(new URL('dictionary.meta.json', dist), 'utf8')), '0.0.0-properties');

/** The amounts of a household, with a guard that refuses nothing (P1 to P4 are properties of the engine, D-112); the output must satisfy the contract. */
export function amountsOf(engine, input) {
  const output = computeReturn(engine, input, info, passGuard);
  const errors = validateEngineOutput(output);
  if (errors.length > 0 || output.status !== 'ok') throw new Error(`not a valid ok output: ${JSON.stringify(errors)}`);
  return output.amounts;
}

export { loadEngine };
