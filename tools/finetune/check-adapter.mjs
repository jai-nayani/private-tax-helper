// T-MOB-05c: validate every exported LoRA pair against the model used by the app.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGgufTensors } from './gguf.mjs';

const projection = /^blk\.(?:[0-9]|1[0-9]|2[0-3])\.ffn_(?:gate|up|down)\.weight$/;

export function checkAdapterTensors(adapter, base) {
  const pairs = new Map();
  for (const [name, shape] of adapter) {
    const match = /^(.*)\.lora_([ab])$/.exec(name);
    if (!match || !projection.test(match[1])) throw new Error(`ADAPTER_TARGET: ${name}`);
    const [, target, side] = match;
    if (!base.has(target)) throw new Error(`ADAPTER_BASE_TENSOR: ${target}`);
    if (!pairs.has(target)) pairs.set(target, {});
    pairs.get(target)[side] = shape;
  }
  let rank;
  for (const [target, { a, b }] of pairs) {
    if (a === undefined || b === undefined) throw new Error(`ADAPTER_PAIR: ${target}`);
    const shape = base.get(target);
    if (shape.length !== 2 || a.length !== 2 || b.length !== 2 || a[0] !== shape[0] ||
        b[1] !== shape[1] || a[1] !== b[0] || (rank !== undefined && rank !== a[1])) {
      throw new Error(`ADAPTER_SHAPE: ${target} base [${shape}], A [${a}], B [${b}]`);
    }
    rank = a[1];
  }
  if (pairs.size !== 72) throw new Error(`ADAPTER_COUNT: expected 72 pairs, found ${pairs.size}`);
  return { pairs: pairs.size, rank };
}

export function checkAdapter(adapter, base) {
  return checkAdapterTensors(readGgufTensors(adapter), readGgufTensors(base));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [adapter, base] = process.argv.slice(2);
  if (!adapter || !base || process.argv.length !== 4) throw new Error('usage: node tools/finetune/check-adapter.mjs <adapter.gguf> <base.gguf>');
  const { pairs, rank } = checkAdapter(adapter, base);
  console.log(`${pairs} LoRA pairs, rank ${rank}, match the base`);
}
