import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { expect, it } from 'vitest';
import { checkAdapter } from './check-adapter.mjs';

const u32 = (value) => { const b = Buffer.alloc(4); b.writeUInt32LE(value); return b; };
const u64 = (value) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(value)); return b; };
const string = (value) => { const b = Buffer.from(value); return Buffer.concat([u64(b.length), b]); };
const gguf = (tensors) => Buffer.concat([
  Buffer.from('GGUF'), u32(3), u64(tensors.length), u64(1),
  string('test.labels'), u32(9), u32(8), u64(2), string('one'), string('two'),
  ...tensors.flatMap(([name, shape]) => [string(name), u32(shape.length), ...shape.map(u64), u32(1), u64(0)]),
]);
const projections = Array.from({ length: 24 }, (_, layer) =>
  ['gate', 'up', 'down'].map((name) => [`blk.${layer}.ffn_${name}.weight`, name === 'down' ? [8, 4] : [4, 8]])).flat();
const pair = ([name, [input, output]]) => [[`${name}.lora_a`, [input, 2]], [`${name}.lora_b`, [2, output]]];

it('checks GGUF tensor pairs, shapes, eligible projections and presence in the base', () => {
  const folder = mkdtempSync(join(tmpdir(), 'pth-gguf-test-'));
  try {
    const base = join(folder, 'base.gguf');
    const adapter = join(folder, 'adapter.gguf');
    const tensors = projections.flatMap(pair);
    const check = (data, original = projections) => {
      writeFileSync(base, gguf(original));
      writeFileSync(adapter, gguf(data));
      return checkAdapter(adapter, base);
    };
    expect(check(tensors)).toEqual({ pairs: 72, rank: 2 });
    expect(() => check(tensors.slice(1))).toThrow('ADAPTER_PAIR');
    expect(() => check(tensors.slice(0, -1))).toThrow('ADAPTER_PAIR');
    expect(() => check([[tensors[0][0], [5, 2]], ...tensors.slice(1)])).toThrow('ADAPTER_SHAPE');
    const attention = ['blk.0.attn_q.weight', [4, 8]];
    expect(() => check([...tensors, ...pair(attention)], [...projections, attention])).toThrow('ADAPTER_TARGET');
    expect(() => check(tensors, projections.slice(1))).toThrow('ADAPTER_BASE_TENSOR');
    expect(() => check(tensors.slice(2))).toThrow('ADAPTER_COUNT');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
