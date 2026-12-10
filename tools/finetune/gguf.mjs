// T-MOB-05c: read tensor names and shapes without loading the tensor payloads.
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';

const widths = [1, 1, 2, 2, 4, 4, 4, 1, 0, 0, 8, 8, 8];

export function readGgufTensors(file) {
  const fd = openSync(file, 'r');
  try {
    const size = fstatSync(fd).size;
    const cache = Buffer.alloc(64 * 1024);
    let offset = 0;
    let start = 0;
    let end = 0;
    const check = (length) => {
      if (!Number.isSafeInteger(length) || length < 0 || length > size - offset) {
        throw new Error(`GGUF_TRUNCATED: ${file} at byte ${offset}`);
      }
    };
    const skip = (length) => { check(length); offset += length; };
    const bytes = (length) => {
      check(length);
      if (length > cache.length) throw new Error(`GGUF_STRING: ${file}`);
      if (offset < start || offset + length > end) {
        start = offset;
        end = start + readSync(fd, cache, 0, cache.length, start);
        if (offset + length > end) throw new Error(`GGUF_TRUNCATED: ${file} at byte ${offset}`);
      }
      const view = cache.subarray(offset - start, offset - start + length);
      offset += length;
      return view;
    };
    const uint = () => bytes(4).readUInt32LE(0);
    const count = () => {
      const value = Number(bytes(8).readBigUInt64LE(0));
      if (!Number.isSafeInteger(value)) throw new Error(`GGUF_RANGE: ${file}`);
      return value;
    };
    const string = () => bytes(count()).toString('utf8');
    const skipValue = (kind) => {
      if (kind === 8) { skip(count()); return; }
      if (kind === 9) {
        const type = uint();
        const length = count();
        if (type === 8) {
          if (length > (size - offset) / 8) throw new Error(`GGUF_TRUNCATED: ${file} array`);
          for (let i = 0; i < length; i += 1) skip(count());
          return;
        }
        if (!widths[type]) throw new Error(`GGUF_TYPE: ${file} array type ${type}`);
        skip(length * widths[type]);
        return;
      }
      if (!widths[kind]) throw new Error(`GGUF_TYPE: ${file} metadata type ${kind}`);
      skip(widths[kind]);
    };
    if (bytes(4).toString('ascii') !== 'GGUF' || ![2, 3].includes(uint())) throw new Error(`GGUF_HEADER: ${file}`);
    const tensors = count();
    const metadata = count();
    for (let i = 0; i < metadata; i += 1) {
      skip(count()); // metadata key
      skipValue(uint());
    }
    const result = new Map();
    for (let i = 0; i < tensors; i += 1) {
      const name = string();
      const rank = uint();
      if (rank < 1 || rank > 4 || result.has(name)) throw new Error(`GGUF_TENSOR: ${file} ${name}`);
      const dimensions = Array.from({ length: rank }, count);
      if (dimensions.includes(0)) throw new Error(`GGUF_SHAPE: ${file} ${name}`);
      skip(12); // element type and offset
      result.set(name, dimensions);
    }
    return result;
  } finally {
    closeSync(fd);
  }
}
