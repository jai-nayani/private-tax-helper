// T-MOB-05a (D-128 h): fetches the model files that ios/models/models.json pins, each checked
// against its size and SHA-256. Run by hand, by the architect or the owner; no test, build or other
// script calls it, and it is the only network code this card adds (the app has none, D-123).
//   node ios/scripts/fetch-models.mjs <model id>...      (a file already there and correct is skipped)
// The files go to ios/models/, which git ignores. Not reviewed or endorsed by the IRS.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
export const CATALOG = 'ios/models/models.json';
export const FOLDER = 'ios/models';

/** The file entries of the named models, in the order named. */
export function filesFor(catalog, ids) {
  if (ids.length === 0) throw new Error('NO_MODEL_GIVEN');
  return ids.flatMap((id) => {
    const model = catalog.models.find((candidate) => candidate.id === id);
    if (model === undefined) throw new Error(`UNKNOWN_MODEL: ${id}`);
    return model.files;
  });
}

/**
 * True only for https://huggingface.co/<org>/<repo>/resolve/<40 lowercase hex>/<file name>. Given
 * the entry's `file`, the last part must equal it; the run always gives it.
 */
export function checkUrl(url, file) {
  const match = /^https:\/\/huggingface\.co\/[A-Za-z0-9][A-Za-z0-9._-]*\/[A-Za-z0-9][A-Za-z0-9._-]*\/resolve\/[0-9a-f]{40}\/([^/?#]+)$/.exec(url);
  return match !== null && (file === undefined || match[1] === file);
}

const sha256Of = (bytes) => createHash('sha256').update(bytes).digest('hex');

async function main(ids) {
  const catalog = JSON.parse(readFileSync(resolve(repoRoot, CATALOG), 'utf8'));
  for (const entry of filesFor(catalog, ids)) {
    const target = resolve(repoRoot, FOLDER, entry.file);
    if (existsSync(target) && statSync(target).size === entry.bytes && sha256Of(readFileSync(target)) === entry.sha256) {
      process.stdout.write(`${entry.file}: already there, size and SHA-256 match\n`);
      continue;
    }
    if (!checkUrl(entry.url, entry.file)) {
      process.stderr.write(`${entry.file}: refusing an address that is not a pinned Hugging Face file: ${entry.url}\n`);
      process.exit(1);
    }
    process.stdout.write(`${entry.file}: fetching ${entry.bytes} bytes from ${entry.url}\n`);
    const response = await fetch(entry.url);
    if (!response.ok) {
      process.stderr.write(`${entry.file}: the server answered ${response.status}\n`);
      process.exit(1);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    const part = `${target}.part`;
    writeFileSync(part, bytes);
    if (bytes.length !== entry.bytes || sha256Of(bytes) !== entry.sha256) {
      rmSync(part, { force: true });
      process.stderr.write(`${entry.file}: size or SHA-256 differs from ${CATALOG} (got ${bytes.length} bytes, ${sha256Of(bytes)}); deleted\n`);
      process.exit(1);
    }
    renameSync(part, join(resolve(repoRoot, FOLDER), entry.file));
    process.stdout.write(`${entry.file}: fetched and checked\n`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  });
}
