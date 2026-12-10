// T-MOB-05c (D-130): manual download for the training environment only.
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { checkUrl } from '../../ios/scripts/fetch-models.mjs';

export const BASE_DIR = fileURLToPath(new URL('../../ios/build/finetune/base/Qwen3.5-0.8B', import.meta.url));
export const catalog = JSON.parse(readFileSync(new URL('./base.json', import.meta.url), 'utf8'));

export function checkBaseEntry(entry, base = catalog) {
  if (!/^(?!\.{1,2}$)[A-Za-z0-9._-]+$/.test(entry.file ?? '') ||
      !checkUrl(entry.url, entry.file) ||
      entry.url !== `https://huggingface.co/${base.repository}/resolve/${base.commit}/${entry.file}`) {
    throw new Error(`BASE_URL: refusing unpinned base file ${entry.file}`);
  }
  const sha1 = entry.sha1 !== undefined && /^[0-9a-f]{40}$/.test(entry.sha1);
  const sha256 = entry.sha256 !== undefined && /^[0-9a-f]{64}$/.test(entry.sha256);
  if (!Number.isSafeInteger(entry.bytes) || entry.bytes <= 0 ||
      !(sha1 && entry.sha256 === undefined || sha256 && entry.sha1 === undefined)) {
    throw new Error(`BASE_METADATA: ${entry.file}`);
  }
}

export async function matchesBaseFile(file, entry) {
  const info = lstatSync(file, { throwIfNoEntry: false });
  if (!info?.isFile() || info.size !== entry.bytes) return false;
  const hash = createHash(entry.sha1 === undefined ? 'sha256' : 'sha1');
  if (entry.sha1 !== undefined) hash.update(`blob ${entry.bytes}\0`);
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex') === (entry.sha256 ?? entry.sha1);
}

async function fetchBase() {
  for (const entry of catalog.files) checkBaseEntry(entry);
  mkdirSync(BASE_DIR, { recursive: true });
  const work = mkdtempSync(join(BASE_DIR, '.fetch-'));
  try {
    for (const entry of catalog.files) {
      const target = join(BASE_DIR, entry.file);
      if (await matchesBaseFile(target, entry)) {
        console.log(`${entry.file}: already checked`);
        continue;
      }
      rmSync(target, { force: true });
      const response = await fetch(entry.url);
      if (!response.ok || response.body === null) throw new Error(`BASE_HTTP: ${entry.file}: ${response.status}`);
      const part = join(work, entry.file);
      // Stream the 1.75 GB checkpoint to disk. Stop if the server exceeds its pinned size.
      let bytes = 0;
      await pipeline(Readable.fromWeb(response.body), async function* (chunks) {
        for await (const chunk of chunks) {
          bytes += chunk.length;
          if (bytes > entry.bytes) throw new Error(`BASE_SIZE: ${entry.file}`);
          yield chunk;
        }
      }, createWriteStream(part, { flags: 'wx' }));
      if (!await matchesBaseFile(part, entry)) throw new Error(`BASE_CHECKSUM: ${entry.file}: size or hash differs`);
      renameSync(part, target);
      console.log(`${entry.file}: fetched and checked`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 2) throw new Error('usage: node tools/finetune/fetch-base.mjs');
  await fetchBase();
}
