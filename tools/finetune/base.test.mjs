import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { expect, it } from 'vitest';
import { catalog, checkBaseEntry, matchesBaseFile } from './fetch-base.mjs';

it('pins all 13 base files by size and exactly one hash at the chosen revision', () => {
  expect(catalog.repository).toBe('Qwen/Qwen3.5-0.8B');
  expect(catalog.licence).toBe('Apache-2.0');
  expect(catalog.commit).toBe('2fc06364715b967f1860aea9cf38778875588b17');
  expect(catalog.files).toHaveLength(13);
  expect(new Set(catalog.files.map((entry) => entry.file)).size).toBe(13);
  for (const entry of catalog.files) checkBaseEntry(entry);
  expect(catalog.files.filter((entry) => entry.sha256).map((entry) => entry.file)).toEqual([
    'model.safetensors-00001-of-00001.safetensors', 'tokenizer.json',
  ]);
});

it('refuses another host or a mutable revision before the network step', () => {
  const entry = catalog.files[0];
  expect(() => checkBaseEntry({ ...entry, url: entry.url.replace('huggingface.co', 'example.test') })).toThrow('BASE_URL');
  expect(() => checkBaseEntry({ ...entry, url: entry.url.replace(catalog.commit, 'main') })).toThrow('BASE_URL');
});

it('checks Git blob SHA-1 rather than plain SHA-1 and catches size and SHA-256 mismatches', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'pth-base-test-'));
  try {
    const path = join(folder, 'fixture');
    writeFileSync(path, 'synthetic\n');
    const bytes = 10;
    const sha1 = createHash('sha1').update('blob 10\0synthetic\n').digest('hex');
    const sha256 = createHash('sha256').update('synthetic\n').digest('hex');
    expect(await matchesBaseFile(path, { bytes, sha1 })).toBe(true);
    expect(await matchesBaseFile(path, { bytes, sha256 })).toBe(true);
    expect(await matchesBaseFile(path, { bytes: 11, sha1 })).toBe(false);
    expect(await matchesBaseFile(path, { bytes, sha256: '0'.repeat(64) })).toBe(false);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
