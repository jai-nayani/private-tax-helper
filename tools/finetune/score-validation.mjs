// T-MOB-05c (D-130): keep the gate's reading guard, split the results by layout.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HELD_OUT_LAYOUTS, TRAIN_LAYOUTS } from '../documents/split.mjs';
import { loadManifest } from '../g-rt/build.mjs';
import { parseReading } from '../g-rt/read-guard.mjs';
import { judgeRecord, tally } from '../g-rt/score.mjs';
import { exampleKey, preparePages, readJsonl, trainedLayout } from './examples.mjs';

function index(rows, label) {
  const entries = new Map(rows.map((row) => [exampleKey(row), row]));
  if (rows.length !== entries.size) throw new Error(`VALIDATION_DUPLICATE: ${label}`);
  return entries;
}

const empty = () => ({ ...tally([]), answers: 0, notJson: 0, tokenLimit: 0 });

export function scoreValidation({ pages, truthManifest }, predictions, stops) {
  if (truthManifest.split !== 'validation') throw new Error('VALIDATION_SPLIT: expected validation');
  const byKey = index(predictions, 'predictions');
  const stopByKey = index(stops, 'stop reasons');
  const groups = new Map([
    ...['Overall', 'Trained layouts', 'Held-out layouts'].map((name) => [name, empty()]),
    ...[...TRAIN_LAYOUTS, ...HELD_OUT_LAYOUTS].map((layout) => [`Layout: ${layout}`, empty()]),
    ...['pdf', 'scan', 'photo', 'folded-photo'].map((kind) => [`Kind: ${kind}`, empty()]),
  ]);
  for (const page of pages) {
    const key = exampleKey(page);
    const prediction = byKey.get(key);
    const stop = stopByKey.get(key);
    if (typeof prediction?.text !== 'string' || stop === undefined) {
      throw new Error(`VALIDATION_MISSING: answer or stop reason for ${key}`);
    }
    if (!['end-of-text', 'end-of-answer', 'max-tokens'].includes(stop.stopReason)) {
      throw new Error(`VALIDATION_STOP_REASON: ${key}: ${stop.stopReason}`);
    }
    byKey.delete(key);
    stopByKey.delete(key);
    const record = {
      option: 'A', document: page.document, kind: page.kind, page: page.page, form: page.form,
      source: page.source, words: page.words, pageSize: page.pageSize, report: { text: prediction.text },
    };
    const counts = {
      ...tally(judgeRecord(record, truthManifest).after),
      answers: 1,
      notJson: Number(parseReading(prediction.text) === null),
      tokenLimit: Number(stop.stopReason === 'max-tokens'),
    };
    const group = trainedLayout(page.layout) ? 'Trained layouts' : 'Held-out layouts';
    for (const name of ['Overall', group, `Layout: ${page.layout}`, `Kind: ${page.kind}`]) {
      const current = groups.get(name);
      if (current === undefined) throw new Error(`VALIDATION_GROUP: ${name}`);
      for (const [field, count] of Object.entries(counts)) current[field] += count;
    }
  }
  if (byKey.size !== 0 || stopByKey.size !== 0) throw new Error('VALIDATION_EXTRA: unexpected answer or stop reason');
  return groups;
}

export const percent = (n, total) => total === 0 ? 'n/a' : `${(100 * n / total).toFixed(1)}%`;

export function loadValidation(folder) {
  const manifest = JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'));
  return preparePages(manifest, readJsonl(join(folder, 'page-text.jsonl')), loadManifest());
}

export function scorePredictionFile(prepared, file) {
  return scoreValidation(prepared, readJsonl(file), readJsonl(`${file}.stops.jsonl`));
}

export function renderValidation(name, groups) {
  return [
    `# T-MOB-05c validation: ${name}`,
    '',
    'Reading guard and denominators as in G-RT. Trained layouts and held-out layouts use synthetic validation pages.',
    '',
    '| Group | Answers | Printed | Correct | Wrong | Extra | Empty | Correct share | Wrong or extra share | Not JSON | Token limit |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...[...groups].map(([group, n]) => `| ${group} | ${n.answers} | ${n.printed} | ${n.correct} | ${n.wrong} | ${n.extra} | ${n.empty} | ${percent(n.correct, n.printed)} | ${percent(n.wrong + n.extra, n.printed)} | ${n.notJson} | ${n.tokenLimit} |`),
    '',
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [folder, ...files] = process.argv.slice(2);
  if (!folder || files.length === 0 || files.some((file) => !file.endsWith('.jsonl'))) {
    throw new Error('usage: node tools/finetune/score-validation.mjs <folder> <predictions.jsonl>...');
  }
  const prepared = loadValidation(folder);
  for (const file of files) {
    const groups = scorePredictionFile(prepared, file);
    writeFileSync(`${file.slice(0, -'.jsonl'.length)}.md`, renderValidation(basename(file), groups));
  }
}
