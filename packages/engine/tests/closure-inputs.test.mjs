// T-ENG-14 (D-53): packages/engine/closure-inputs.json lists every writable input in the closure
// of the v1 totals, once, with a reviewed source. Offline and deterministic.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { schema as contractSchema } from '../../contracts/src/index.ts';
import { ROOTS as AUDIT_ROOTS } from '../../../tools/audit/audit.mjs';
import { buildGraph, repoRoot } from '../../../tools/audit/dictionary-graph.mjs';
import { setEmptyCollection } from '../../../tools/audit/households.mjs';
import { ROOTS, closureInputs, compareTable, draftRows, loadTable } from '../scripts/closure-inputs.mjs';
import { readDictionary } from '../scripts/read-dictionary.mjs';
import { addItem, getFact, setFact } from '../src/facts.ts';
import { loadEngine } from '../src/load.ts';

const table = loadTable();
const inputs = closureInputs(readDictionary());
const plan = JSON.parse(readFileSync(join(repoRoot, 'tools/audit/v1-input-plan.json'), 'utf8'));
const audit = JSON.parse(readFileSync(join(repoRoot, 'docs/RESEARCH/generated/v1_closure_audit.json'), 'utf8'));
const byPath = new Map(table.rows.map((r) => [r.path, r]));
// Inputs the overlay (T-ENG-06) adds; the T-ENG-04 plan predates it.
const overlayInputs = [...buildGraph(readDictionary()).facts.values()]
  .filter((f) => f.module.startsWith('overlay/') && f.kind === 'writable').map((f) => f.path).sort();

const KEYS = {
  input: { required: ['path', 'type', 'kind', 'fields', 'rule', 'ref'], optional: ['pending'] },
  fixed: { required: ['path', 'type', 'kind', 'value', 'basis', 'direction', 'why', 'ref'], optional: ['trigger', 'pending', 'exactBecause', 'candidate'] },
  empty: { required: ['path', 'type', 'kind', 'basis', 'why', 'trigger', 'ref'], optional: [] },
  absent: { required: ['path', 'type', 'kind', 'collection'], optional: [] },
};
const DIRECTION = { policy: ['none', 'conservative'], device: ['none'], refused: ['none'], conservative: ['conservative'], unclassified: ['conservative'] };
const text = (v) => typeof v === 'string' && v.trim().length > 0;

describe('the table and the closure (D-53, D-94)', () => {
  it('uses the audit roots plus the overlay results and lists exactly the 130 closure inputs, each once, with the dictionary type', () => {
    expect(ROOTS).toEqual([...AUDIT_ROOTS, '/returnOverpayment', '/returnAmountOwed']);
    expect(overlayInputs).toEqual([
      '/dividendFormsFederalIncomeTaxWithheld', '/interestFormsFederalIncomeTaxWithheld', '/jobs/*/w2FederalIncomeTaxWithheld',
      '/jobs/*/w2MedicareTaxWithheld', '/jobs/*/w2SocialSecurityTaxWithheld',
    ]);
    // 128 until T-ENG-15; patch P-03 adds W-2 boxes 4 and 6 (D-116).
    expect(inputs).toHaveLength(130);
    expect(table.rows).toHaveLength(130);
    expect(compareTable(inputs, table)).toEqual({ unlisted: [], notInClosure: [], duplicated: [], wrongType: [] });
  });
  it('the tool reports an unlisted input, a row that left the closure, a repeated row and a wrong type', () => {
    const changed = structuredClone(table);
    changed.rows = changed.rows.filter((r) => r.path !== '/alimonyPaid');
    changed.rows.push({ path: '/noSuchInput', type: 'Dollar' }, { ...changed.rows[0] });
    changed.rows[1] = { ...changed.rows[1], type: 'Boolean' };
    expect(compareTable(inputs, changed)).toEqual({
      unlisted: ['/alimonyPaid'], notInClosure: ['/noSuchInput'], duplicated: [changed.rows[0].path],
      wrongType: [`${changed.rows[1].path}: table Boolean, dictionary ${table.rows[1].type}`],
    });
  });
  it('drafts unreviewed rows for new inputs from the plan, and bare rows for inputs the plan lacks', () => {
    const [known, unknown] = draftRows([{ path: '/alimonyPaid', type: 'Dollar' }, { path: '/brandNew', type: 'Dollar' }], plan);
    expect(known).toMatchObject({ path: '/alimonyPaid', kind: 'fixed', value: '0', basis: 'refused', reviewed: false });
    expect(unknown).toMatchObject({ path: '/brandNew', kind: 'TODO', reviewed: false });
  });
});

describe('every row', () => {
  it.each(table.rows.map((r) => [r.path, r]))('%s has the fields its kind requires, and no others', (_, row) => {
    const keys = KEYS[row.kind];
    expect(keys, `kind ${row.kind}`).toBeDefined();
    for (const key of keys.required) expect(row[key], key).toBeDefined();
    expect(Object.keys(row).filter((k) => !keys.required.includes(k) && !keys.optional.includes(k))).toEqual([]);
    for (const key of ['rule', 'why', 'ref', 'trigger', 'pending', 'exactBecause']) if (key in row) expect(text(row[key]), key).toBe(true);
    if (row.kind === 'input') expect(row.fields.length).toBeGreaterThan(0);
    if (row.kind === 'fixed') {
      expect(DIRECTION[row.basis], `basis ${row.basis}`).toContain(row.direction);
      if (['refused', 'conservative'].includes(row.basis)) expect(text(row.trigger), 'trigger').toBe(true);
      if (row.direction === 'conservative') expect(text(row.pending) || text(row.argument), 'D-62 argument or pending').toBe(true);
      if (row.candidate) {
        expect([row.basis, row.value]).toEqual(['refused', '0']);
        expect(row.candidate.fields.length).toBeGreaterThan(0);
        expect(text(row.candidate.until)).toBe(true);
      }
    }
    if (row.kind === 'empty') expect([row.type, row.basis]).toEqual(['Collection', 'refused']);
    if (row.kind === 'absent') expect(byPath.get(row.collection)?.kind).toBe('empty');
  });
});

describe('fixed values', () => {
  const engine = loadEngine(readDictionary());
  const JOB = '00000000-0000-4000-8000-000000000001';
  const SHAPE = {
    Dollar: (v) => typeof v === 'string' && /^\d+(\.\d{2})?$/.test(v),
    Int: (v) => Number.isSafeInteger(v),
    Boolean: (v) => typeof v === 'boolean',
    Day: (v) => typeof v === 'string' && /^2026-\d{2}-\d{2}$/.test(v),
  };
  it('have the shape of their type and are accepted by the engine', () => {
    const graph = engine.newGraph();
    addItem(graph, '/jobs', JOB);
    for (const row of table.rows) {
      if (row.kind === 'empty') setEmptyCollection(graph, row.path);
      if (row.kind !== 'fixed') continue;
      const shape = SHAPE[row.type] ?? ((v) => row.type.startsWith('Enum(') && typeof v === 'string');
      expect(shape(row.value), `${row.path} ${JSON.stringify(row.value)}`).toBe(true);
      const path = row.path.replace('/jobs/*/', `/jobs/#${JOB}/`);
      expect(path.includes('/*/'), `${row.path} is a member of a collection other than /jobs`).toBe(false);
      setFact(graph, path, row.value);
      expect(getFact(graph, path).hasValue, row.path).toBe(true);
    }
  });
});

describe('TaxInput fields named by the table exist in packages/contracts', () => {
  const defs = contractSchema.$defs;
  const resolve = (node) => (node.$ref ? defs[node.$ref.slice('#/$defs/'.length)] : node);
  const exists = (pointer) => {
    let node = defs.TaxInput;
    for (const segment of pointer.split('/').slice(1)) {
      node = resolve(node);
      node = segment === '*' ? node.items : node.properties?.[segment];
      if (!node) return false;
    }
    return true;
  };
  const named = table.rows.flatMap((r) => [...(r.fields ?? []), ...(r.candidate?.fields ?? [])].map((f) => [r.path, f]));
  it.each(named)('%s reads %s', (_, field) => {
    expect(exists(field)).toBe(true);
  });
  it('rejects a field the contract does not have', () => {
    expect(exists('/w2s/*/box9')).toBe(false);
    expect(exists('/primary/ssn')).toBe(false);
  });
});

describe('agreement with the T-ENG-04 input plan', () => {
  it('names the same inputs, plus the overlay inputs as input rows', () => {
    expect([...byPath.keys()].sort()).toEqual([...Object.keys(plan.inputs), ...overlayInputs].sort());
    for (const path of overlayInputs) expect(byPath.get(path).kind).toBe('input');
  });
  it.each(Object.entries(plan.inputs))('%s keeps its role and value', (path, entry) => {
    const row = byPath.get(path);
    if (entry.role === 'live') expect(row.kind).toBe('input');
    if (entry.role === 'absent') expect([row.kind, row.collection]).toEqual(['absent', path.split('/*/')[0]]);
    if (entry.role === 'candidate') expect([row.kind, Boolean(row.candidate)]).toEqual(['fixed', true]);
    if (entry.role === 'pinned' && entry.value === 'empty') expect(row.kind).toBe('empty');
    if (entry.role === 'pinned' && entry.value !== 'empty') expect([row.kind, row.value, Boolean(row.candidate)]).toEqual(['fixed', entry.value, false]);
  });
});

describe('device and policy values that claim no error', () => {
  const moved = new Map(audit.sensitivity.map((s) => [s.path, s.changed]));
  const rows = table.rows.filter((r) => r.kind === 'fixed' && ['device', 'policy'].includes(r.basis) && r.direction === 'none');
  it.each(rows.map((r) => [r.path, r]))('%s moved no amount in the T-ENG-04 run, or says why its value is exact', (path, row) => {
    expect(moved.has(path), 'missing from the sensitivity run').toBe(true);
    expect(moved.get(path).length > 0, 'exactBecause matches the run').toBe('exactBecause' in row);
  });
});
