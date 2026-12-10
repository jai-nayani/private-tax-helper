// T-MOB-05c (D-130): export the trained LoRA using the same llama.cpp release as the app.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARCHIVE, SUMS, parseSums, repoRoot } from '../../ios/scripts/build-llama.mjs';
import { BASE_DIR } from './fetch-base.mjs';

const work = join(repoRoot, 'ios/build/finetune');
const release = 'llama.cpp-1.1.1';

async function sha256(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

async function convert(adapter, destination) {
  const output = resolve(destination);
  if (!output.endsWith('.gguf') || existsSync(output)) throw new Error('ADAPTER_OUTPUT: specify a new .gguf file');
  const archive = join(repoRoot, ARCHIVE);
  const expected = parseSums(readFileSync(join(repoRoot, SUMS), 'utf8')).get(basename(archive));
  if (await sha256(archive) !== expected) throw new Error(`LLAMA_ARCHIVE_CHANGED: ${ARCHIVE}`);
  const extracted = join(work, release);
  mkdirSync(work, { recursive: true });
  if (!existsSync(extracted)) {
    const staging = mkdtempSync(join(work, '.extract-'));
    try {
      execFileSync('tar', ['-xzf', archive, '-C', staging], { stdio: 'inherit' });
      renameSync(join(staging, release), extracted);
    } finally {
      rmSync(staging, { recursive: true, force: true });
    }
  }

  const staging = mkdtempSync(join(dirname(output), '.adapter-'));
  try {
    const file = join(staging, basename(output));
    execFileSync(join(work, 'venv/bin/python'), [
      join(extracted, 'convert_lora_to_gguf.py'), resolve(adapter),
      '--base', BASE_DIR, '--outtype', 'f16', '--outfile', file,
    ], { stdio: 'inherit', env: { ...process.env, HF_HUB_OFFLINE: '1', TRANSFORMERS_OFFLINE: '1' } });
    const hash = await sha256(file);
    const size = statSync(file).size;
    renameSync(file, output);
    console.log(`${output}: ${size} bytes, SHA-256 ${hash}`);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [adapter, out] = process.argv.slice(2);
  if (!adapter || !out || process.argv.length !== 4) throw new Error('usage: node tools/finetune/convert.mjs <adapter dir> <out.gguf>');
  await convert(adapter, out);
}
