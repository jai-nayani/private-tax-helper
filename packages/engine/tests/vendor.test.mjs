import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkVendor, engineRoot, sha256, upstreamCommit, vendorRoot } from '../scripts/check-vendor.mjs';
import { buildDictionary } from '../scripts/build-dictionary.mjs';

const tempDirs = [];
function temporary() {
  const dir = mkdtempSync(join(tmpdir(), 'pth-vendor-'));
  tempDirs.push(dir);
  return dir;
}
function copyVendor() {
  const dir = join(temporary(), 'irs');
  cpSync(vendorRoot, dir, { recursive: true });
  return dir;
}
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('vendored IRS integrity', () => {
  it('passes on the clean payload, including 43 XML modules, schema, bundle and licence', () => {
    expect(checkVendor()).toBe(46);
  });
  it('CLI fails and names a file whose one byte changed in a temporary copy', () => {
    const dir = copyVendor();
    const file = join(dir, 'facts/constants.xml');
    const bytes = readFileSync(file);
    bytes[0] ^= 1;
    writeFileSync(file, bytes);
    const result = spawnSync(process.execPath, [join(engineRoot, 'scripts/check-vendor.mjs'), dir], { encoding: 'utf8' });
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Checksum mismatch: facts/constants.xml');
    console.log('One-byte tamper correctly rejected: facts/constants.xml');
  });
  it('fails and names a missing listed file', () => {
    const dir = copyVendor();
    rmSync(join(dir, 'LICENSE.md'));
    expect(() => checkVendor(dir)).toThrow('LICENSE.md');
  });
  it('fails and names an extra unlisted file', () => {
    const dir = copyVendor();
    writeFileSync(join(dir, 'unexpected.txt'), 'synthetic extra');
    expect(() => checkVendor(dir)).toThrow('Unlisted vendor file: unexpected.txt');
  });
  it('rejects an omitted manifest record even if the payload file is removed too', () => {
    const dir = copyVendor();
    const path = join(dir, 'SHA256SUMS');
    writeFileSync(path, readFileSync(path, 'utf8').split('\n').filter((line) => !line.endsWith('  LICENSE.md')).join('\n'));
    rmSync(join(dir, 'LICENSE.md'));
    expect(() => checkVendor(dir)).toThrow('Unlisted upstream file: LICENSE.md');
  });
  it('rejects a payload and matching manifest changed together against the spike baseline', () => {
    const dir = copyVendor();
    const bytes = Buffer.from('synthetic replacement licence');
    writeFileSync(join(dir, 'LICENSE.md'), bytes);
    const path = join(dir, 'SHA256SUMS');
    writeFileSync(path, readFileSync(path, 'utf8').replace(/^[a-f0-9]{64}(  LICENSE\.md)$/m, `${sha256(bytes)}$1`));
    expect(() => checkVendor(dir)).toThrow('Spike checksum disagreement: LICENSE.md');
  });
  it('stops the dictionary build before output when the vendor check fails', () => {
    const dir = copyVendor();
    const outputDir = join(temporary(), 'dist');
    rmSync(join(dir, 'LICENSE.md'));
    expect(() => buildDictionary({ vendorDir: dir, outputDir })).toThrow('LICENSE.md');
    expect(existsSync(outputDir)).toBe(false);
  });
});

it('two consecutive dictionary builds are byte-identical and the upstream merge matches the original spike merge', () => {
  const outputDir = temporary();
  const firstMeta = buildDictionary({ outputDir });
  const firstXml = readFileSync(join(outputDir, 'dictionary.xml'));
  const firstUpstreamXml = readFileSync(join(outputDir, 'dictionary.upstream.xml'));
  const firstMetadataBytes = readFileSync(join(outputDir, 'dictionary.meta.json'));
  buildDictionary({ outputDir });
  expect(readFileSync(join(outputDir, 'dictionary.xml'))).toEqual(firstXml);
  expect(readFileSync(join(outputDir, 'dictionary.upstream.xml'))).toEqual(firstUpstreamXml);
  expect(readFileSync(join(outputDir, 'dictionary.meta.json'))).toEqual(firstMetadataBytes);
  expect(firstMeta.upstreamCommit).toBe(upstreamCommit);
  expect(firstMeta.modules).toHaveLength(43);
  expect(firstMeta.sha256).toBe(sha256(firstXml));
  expect(firstMeta.upstreamSha256).toBe(sha256(firstUpstreamXml));
  const merge = spawnSync(process.execPath, ['docs/SPIKE/merge-facts.mjs'], {
    cwd: resolve(engineRoot, '../..'), encoding: 'utf8',
  });
  expect(merge.error).toBeUndefined();
  expect(merge.status, merge.stderr).toBe(0);
  const spikeXml = readFileSync(resolve(engineRoot, '../../docs/SPIKE/build/twe-facts-merged.xml'));
  expect(firstUpstreamXml).toEqual(spikeXml);
  console.log(`Upstream dictionary SHA-256 (package and spike): ${sha256(firstUpstreamXml)}; shipped: ${firstMeta.sha256}`);
});
