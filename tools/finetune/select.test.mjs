import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { renderSelection, selectPredictions } from './select.mjs';

const form = 'W-2';
const documents = ['a', 'b'].map((id) => ({
  id, kind: 'pdf', layout: 'w2-grid', forms: [{
    form,
    values: { box1Wages: 1200, box2FederalWithheld: 300, box12: [] },
    regions: {
      box1Wages: [{ text: '12.00', page: 1 }],
      box2FederalWithheld: [{ text: '3.00', page: 1 }],
    },
  }],
}));
const keys = documents.map(({ id }) => ({ document: id, form, page: 1 }));
const pages = keys.map((key) => ({
  ...key, kind: 'pdf', layout: 'w2-grid', source: 'pdf-text', pageSize: [612, 792],
  words: ['12.00', '3.00', '9.00'].map((text, i) => ({ text, box: [0, 20 * i, 20, 10] })),
}));
const prepared = { pages, truthManifest: { split: 'validation', documents } };
const jsonl = (rows) => `${rows.map((row) => JSON.stringify(row)).join('\n')}\n`;

function candidate(folder, step, answers, reason = 'end-of-answer') {
  const file = join(folder, `step-${String(step).padStart(4, '0')}.jsonl`);
  writeFileSync(file, jsonl(keys.map((key, i) => ({ ...key, text: JSON.stringify(answers[i]) }))));
  if (reason !== null) writeFileSync(`${file}.stops.jsonl`, jsonl(keys.map((key) => ({ ...key, stopReason: reason }))));
  return file;
}

it('penalizes a wrong or extra box five times and breaks ties at the earlier step', () => {
  const folder = mkdtempSync(join(tmpdir(), 'pth-selection-'));
  try {
    const cautious = [{ box1: '12.00' }, {}];
    const first = candidate(folder, 50, cautious);
    const tied = candidate(folder, 100, cautious);
    const both = { box1: '12.00', box2: '3.00' };
    const eager = candidate(folder, 150, [{ ...both, box10: '9.00' }, both]);
    const wrong = candidate(folder, 200, [{ ...both, box1: '9.00' }, both]);
    const rows = selectPredictions(prepared, [eager, tied, wrong, first]);
    expect(rows.map(({ step, rank }) => [step, rank])).toEqual([[50, 1], [100, 1], [150, -1], [200, -2]]);
    expect(renderSelection(rows)).toContain('| 150 | 4 | 0 | 1 | 0 | 100.0% | 25.0% | -1 |');
    expect(renderSelection(rows).trimEnd().endsWith(`Chosen: ${first}`)).toBe(true);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

it('fails on a missing sidecar or an unknown stop reason', () => {
  const folder = mkdtempSync(join(tmpdir(), 'pth-selection-stops-'));
  try {
    const missing = candidate(folder, 50, [{}, {}], null);
    const unknown = candidate(folder, 100, [{}, {}], 'finished-somehow');
    expect(() => selectPredictions(prepared, [missing])).toThrow(/\.stops\.jsonl/);
    expect(() => selectPredictions(prepared, [unknown])).toThrow('VALIDATION_STOP_REASON');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
