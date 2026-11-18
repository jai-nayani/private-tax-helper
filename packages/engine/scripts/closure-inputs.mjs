// Closure inputs (T-ENG-14, D-53). Lists every writable input in the closure of the v1 totals
// of the shipped dictionary, compares that list with packages/engine/closure-inputs.json, and
// drafts rows for unlisted inputs into a separate file for review. It never writes the table.
//
//   node packages/engine/scripts/closure-inputs.mjs                # compare; exit 1 on a difference
//   node packages/engine/scripts/closure-inputs.mjs --draft <file> # draft rows for unlisted inputs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildGraph, closure } from '../../../tools/audit/dictionary-graph.mjs';
import { engineRoot } from './check-vendor.mjs';

// The upstream totals (D-94) and the overlay's results (T-ENG-06), which reach every upstream
// total's inputs and the overlay's own.
export const ROOTS = ['/totalTax', '/totalOwed', '/totalRefund', '/returnOverpayment', '/returnAmountOwed'];
export const tablePath = join(engineRoot, 'closure-inputs.json');
const shippedPath = join(engineRoot, 'dist/dictionary.xml');
const planPath = resolve(engineRoot, '../../tools/audit/v1-input-plan.json');

/** Writable inputs in the closure of ROOTS, sorted, with the dictionary's type. */
export function closureInputs(xml = readFileSync(shippedPath, 'utf8')) {
  const graph = buildGraph(xml);
  return [...closure(graph, ROOTS)]
    .map((path) => graph.facts.get(path))
    .filter((fact) => fact.kind === 'writable')
    .map((fact) => ({ path: fact.path, type: fact.writableType }))
    .sort((a, b) => (a.path < b.path ? -1 : 1));
}

export const loadTable = (path = tablePath) => JSON.parse(readFileSync(path, 'utf8'));

/** Differences between the closure and the table. Every list is empty when they agree. */
export function compareTable(inputs, table) {
  const types = new Map(inputs.map((i) => [i.path, i.type]));
  const counts = new Map();
  for (const row of table.rows) counts.set(row.path, (counts.get(row.path) ?? 0) + 1);
  return {
    unlisted: inputs.map((i) => i.path).filter((p) => !counts.has(p)),
    notInClosure: [...counts.keys()].filter((p) => !types.has(p)),
    duplicated: [...counts].filter(([, n]) => n > 1).map(([p]) => p),
    wrongType: table.rows.filter((r) => types.has(r.path) && types.get(r.path) !== r.type).map((r) => `${r.path}: table ${r.type}, dictionary ${types.get(r.path)}`),
  };
}

/**
 * Draft rows from the T-ENG-04 input plan where it has an entry, otherwise a bare row marked
 * for review. A draft is never a reviewed row: the architect fills sources, directions and
 * citations before copying it into the table.
 */
export function draftRows(inputs, plan) {
  const BASIS = { classC: 'conservative', unlisted: 'unclassified', refused: 'refused', policy: 'policy', device: 'device' };
  return inputs.map(({ path, type }) => {
    const entry = plan.inputs[path];
    const draft = { path, type, reviewed: false, ref: entry?.ref ?? 'not in the T-ENG-04 plan' };
    if (!entry) return { ...draft, kind: 'TODO' };
    if (entry.role === 'live') return { ...draft, kind: 'input', fields: [], rule: 'TODO' };
    if (entry.role === 'absent') return { ...draft, kind: 'absent', collection: path.split('/*/')[0] };
    if (entry.role === 'candidate') return { ...draft, kind: 'fixed', value: 'TODO', candidate: { fields: [], until: 'TODO' } };
    if (entry.value === 'empty') return { ...draft, kind: 'empty', basis: BASIS[entry.basis] };
    return { ...draft, kind: 'fixed', value: entry.value, basis: BASIS[entry.basis], direction: 'TODO', why: 'TODO' };
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const inputs = closureInputs();
  const draftAt = process.argv.indexOf('--draft');
  if (draftAt >= 0) {
    const out = process.argv[draftAt + 1];
    if (!out || resolve(out) === tablePath) throw new Error('Give a draft file other than closure-inputs.json');
    const listed = existsSync(tablePath) ? new Set(loadTable().rows.map((r) => r.path)) : new Set();
    const rows = draftRows(inputs.filter((i) => !listed.has(i.path)), JSON.parse(readFileSync(planPath, 'utf8')));
    writeFileSync(out, `${JSON.stringify({ rows }, null, 2)}\n`);
    console.log(`Drafted ${rows.length} row(s) into ${out} for review`);
  } else {
    const diff = compareTable(inputs, loadTable());
    const problems = Object.entries(diff).flatMap(([kind, list]) => list.map((item) => `${kind}: ${item}`));
    console.log(`${inputs.length} closure inputs; ${problems.length === 0 ? 'the table agrees' : problems.join('\n')}`);
    if (problems.length > 0) process.exitCode = 1;
  }
}
