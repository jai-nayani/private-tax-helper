import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const engineRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const vendorRoot = join(engineRoot, 'vendor/irs');
export const spikeManifest = resolve(engineRoot, '../../docs/SPIKE/vendor/SHA256SUMS.txt');
export const upstreamCommit = '31e040b58d57c68d17309f8c1942969d2dae93b4';
export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

export function readManifest(path) {
  const entries = new Map();
  for (const line of readFileSync(path, 'utf8').trim().split('\n')) {
    const match = /^([a-f0-9]{64})  (?:\.\/)?([^\r\n]+)$/.exec(line);
    if (!match) throw new Error(`Invalid checksum record in ${path}: ${line}`);
    const [, hash, name] = match;
    if (name.startsWith('/') || name.split('/').some((part) => part === '..' || part === '')) {
      throw new Error(`Unsafe checksum path: ${name}`);
    }
    if (entries.has(name)) throw new Error(`Duplicate checksum path: ${name}`);
    entries.set(name, hash);
  }
  return entries;
}

export function payloadEntries(path = spikeManifest) {
  return new Map([...readManifest(path)]
    .filter(([name]) => /^irs-twe\/(?:facts\/[^/]+\.(?:xml|rng)|factgraph-3\.1\.0\.mjs|LICENSE\.md)$/.test(name))
    .map(([name, hash]) => [name.slice('irs-twe/'.length), hash]));
}

function filesUnder(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const name = prefix + entry.name;
    if (entry.isDirectory()) return filesUnder(join(dir, entry.name), `${name}/`);
    if (!entry.isFile()) throw new Error(`Unexpected non-regular vendor file: ${name}`);
    return [name];
  });
}

export function checkVendor(dir = vendorRoot, baseline = spikeManifest) {
  const recorded = readManifest(join(dir, 'SHA256SUMS'));
  const upstream = payloadEntries(baseline);
  for (const [name, hash] of upstream) {
    if (!recorded.has(name)) throw new Error(`Unlisted upstream file: ${name}`);
    if (recorded.get(name) !== hash) throw new Error(`Spike checksum disagreement: ${name}`);
  }
  for (const [name, hash] of recorded) {
    if (!upstream.has(name)) throw new Error(`File absent from spike manifest: ${name}`);
    // readFileSync also fails with the file name when a listed file is missing.
    if (sha256(readFileSync(join(dir, name))) !== hash) throw new Error(`Checksum mismatch: ${name}`);
  }
  // These two local metadata files are not upstream payload; a manifest cannot hash itself.
  for (const name of filesUnder(dir)) {
    if (name !== 'SHA256SUMS' && name !== 'VENDORED.md' && !recorded.has(name)) {
      throw new Error(`Unlisted vendor file: ${name}`);
    }
  }
  return recorded.size;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`Verified ${checkVendor(process.argv[2] ? resolve(process.argv[2]) : vendorRoot)} vendored IRS files`);
}
