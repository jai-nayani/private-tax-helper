// T-MOB-05e (D-130 g): choose a save using only the separate selection pages.
import { writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadValidation, percent, scorePredictionFile } from './score-validation.mjs';

export function selectPredictions(prepared, files) {
  if (files.length === 0) throw new Error('SELECTION_INPUT: expected prediction files');
  const scored = files.map((file) => {
    const name = /^step-(\d+)(?:[-_][^.]+)?\.jsonl$/.exec(basename(file));
    const step = Number(name?.[1]);
    if (!Number.isSafeInteger(step) || step < 1) {
      throw new Error(`SELECTION_STEP: expected step-NNNN.jsonl, got ${file}`);
    }
    const counts = scorePredictionFile(prepared, file).get('Overall');
    return { file, step, ...counts, rank: counts.correct - 5 * (counts.wrong + counts.extra) };
  });
  if (new Set(scored.map(({ step }) => step)).size !== scored.length) {
    throw new Error('SELECTION_STEP: there is more than one prediction file for a step');
  }
  return scored.sort((a, b) => b.rank - a.rank || a.step - b.step);
}

export function renderSelection(scored) {
  const cell = (path) => path.replaceAll('|', '\\|').replaceAll('\n', ' ');
  return [
    '# T-MOB-05e checkpoint selection', '',
    'Rank is correct minus five times wrong or extra. Ties go to the earlier step.', '',
    '| Predictions | Step | Correct | Wrong | Extra | Empty | Correct share | Wrong or extra share | Rank |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...scored.map((n) => `| ${cell(n.file)} | ${n.step} | ${n.correct} | ${n.wrong} | ${n.extra} | ${n.empty} | ${percent(n.correct, n.printed)} | ${percent(n.wrong + n.extra, n.printed)} | ${n.rank} |`),
    '', `Chosen: ${scored[0].file}`, '',
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [folder, ...files] = process.argv.slice(2);
  if (!folder || files.length === 0) {
    throw new Error('usage: node tools/finetune/select.mjs <selection-folder> <step-NNNN.jsonl>...');
  }
  const scored = selectPredictions(loadValidation(folder), files);
  writeFileSync(join(folder, 'selection.md'), renderSelection(scored));
  console.log(scored[0].file);
}
