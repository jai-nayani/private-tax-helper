#!/usr/bin/env node
// engine-cli (T-ENG-10, D-104): reads TaxInput JSON on stdin and writes EngineOutput JSON on
// stdout. Usage, after `corepack pnpm build:dictionary`:
//   corepack pnpm --silent engine-cli < input.json
//   corepack pnpm --silent engine-cli --lines < inputs.jsonl     (one TaxInput per line)
// Exit 0 with an output for every input; 1 when the engine stops (a defect); 2 on bad input.
// It reads the built dictionary from packages/engine/dist and sends nothing anywhere.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { engineInfoFromMeta, loadEngine } from '../../engine/src/index.ts';
import { run } from '../src/run.ts';

const args = process.argv.slice(2);
const unknown = args.find((arg) => arg !== '--lines');
if (unknown !== undefined) {
  process.stderr.write(`USAGE: unknown argument ${unknown}; the only option is --lines\n`);
  process.exit(2);
}

const dist = new URL('../../engine/dist/', import.meta.url);
const xmlUrl = new URL('dictionary.xml', dist);
const metaUrl = new URL('dictionary.meta.json', dist);
if (!existsSync(xmlUrl) || !existsSync(metaUrl)) {
  process.stderr.write('NO_DICTIONARY: run `corepack pnpm build:dictionary` first\n');
  process.exit(1);
}
const xml = readFileSync(xmlUrl, 'utf8');
const meta = JSON.parse(readFileSync(metaUrl, 'utf8'));
if (createHash('sha256').update(xml).digest('hex') !== meta.sha256) {
  process.stderr.write('STALE_DICTIONARY: dictionary.xml does not match dictionary.meta.json; run `corepack pnpm build:dictionary`\n');
  process.exit(1);
}
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

let engine;
const result = run(() => (engine ??= loadEngine(xml)), engineInfoFromMeta(meta, version), readFileSync(0, 'utf8'), { lines: args.includes('--lines') });
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exitCode = result.exitCode;
