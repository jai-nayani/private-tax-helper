import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadEngine } from '../src/load.ts';
import { FactError, addItem, collectionIds, deleteFact, getFact, setFact, setFactOutcome } from '../src/facts.ts';
import { readDictionary } from '../scripts/read-dictionary.mjs';
import { cases, caseGraph, captureCases, readPaths, snapshotLabel, snapshotUrl } from './cases.mjs';

let engine;
beforeAll(() => { engine = loadEngine(readDictionary()); });

// Only the card's provisional V-01 figures, never locally calculated answers (D-65).
const provisionalV01 = {
  A: { '/taxableIncome': '43900.00', '/roundedTaxableIncome': '43925.00', '/totalTax': '5023.00' },
  B: { '/taxableIncome': '68900.00', '/roundedTaxableIncome': '68925.00', '/totalTax': '9876.00' },
  C: { '/taxableIncome': '67800.00', '/roundedTaxableIncome': '67825.00', '/tentativeTaxFromTaxableIncome': '7643.00', '/totalNonRefundableCredits': '4400.00', '/totalTax': '3243.00' },
  D: { '/qualifiedTipDeduction': '10000.00', '/taxableIncome': '23900.00', '/roundedTaxableIncome': '23925.00', '/totalTax': '2623.00' },
  'E-naive': { '/incomeTotal': '50000.00', '/totalTax': '3223.00' },
  'E-correct': { '/incomeTotal': '45000.00', '/taxableIncome': '28900.00', '/totalTax': '2623.00' },
  F: { '/overtimeCompensationDeduction': '2000.00', '/taxableIncome': '41900.00', '/roundedTaxableIncome': '41925.00', '/totalTax': '4783.00' },
  G: { '/standardDeduction': '18150.00', '/seniorDeduction': '6000.00', '/taxableIncome': '15850.00', '/roundedTaxableIncome': '15875.00', '/totalTax': '1657.00' },
};

describe('provisional V-01 spike cases (D-65)', () => {
  for (const scenario of cases) it(`${scenario.id}: ${scenario.name ?? 'exact decimal string values'}`, () => {
    const graph = caseGraph(engine, scenario);
    for (const [path, value] of Object.entries(provisionalV01[scenario.id])) {
      expect(getFact(graph, path).value, `${scenario.id} ${path}`).toBe(value);
    }
  });
});

describe(snapshotLabel, () => {
  it('matches the generated snapshot, including all incomplete flags', () => {
    const snapshot = JSON.parse(readFileSync(snapshotUrl, 'utf8'));
    expect(snapshot.label).toBe(snapshotLabel);
    expect(captureCases(engine)).toEqual(snapshot.cases);
  });
  it('agrees with all 112 facts in docs/SPIKE/expected-output.txt', () => {
    const captured = {};
    let current;
    const text = readFileSync(new URL('../../../docs/SPIKE/expected-output.txt', import.meta.url), 'utf8');
    for (const line of text.split('\n')) {
      const header = /^PASS  ([\w-]+)\./.exec(line);
      if (header) { current = header[1]; captured[current] = {}; }
      const fact = /^  (\/\S+)\s+(\d+\.\d{2})( \(incomplete\))?$/.exec(line);
      if (fact) {
        if (!current) throw new Error('Spike fact before case header');
        captured[current][fact[1]] = { value: fact[2], complete: !fact[3] };
      }
    }
    expect(Object.keys(captured)).toEqual(cases.map(({ id }) => id));
    for (const values of Object.values(captured)) expect(Object.keys(values)).toEqual(readPaths);
    expect(captureCases(engine)).toEqual(captured);
  });
});

describe('typed fact boundary', () => {
  it('pins every new graph to the tax year and keeps graphs independent', () => {
    const first = engine.newGraph();
    const second = engine.newGraph();
    expect(getFact(first, '/overrideDate').value).toBe('2026-12-31');
    expect(getFact(second, '/overrideDate').value).toBe('2026-12-31');
    setFact(first, '/taxableInterestIncome', '123.45');
    expect(getFact(first, '/taxableInterestIncome').value).toBe('123.45');
    expect(getFact(second, '/taxableInterestIncome').value).toBe('0.00');
  });
  it('returns null for an unavailable value without reading result.get', () => {
    const unavailable = { hasValue: false, complete: false, get get() { throw new Error('must not read'); } };
    expect(getFact({ get: () => unavailable }, '/unavailable')).toEqual({ hasValue: false, complete: false, value: null });
  });
  it.each([
    ['unknown set', 'SET_FAILED', '/missing', (g) => setFact(g, '/missing', '0')],
    ['unknown get', 'GET_FAILED', '/missing', (g) => getFact(g, '/missing')],
    ['invalid boolean', 'SET_FAILED', '/primaryFilerIsBlind', (g) => setFact(g, '/primaryFilerIsBlind', 'bad')],
    ['invalid decimal', 'SET_FAILED', '/taxableInterestIncome', (g) => setFact(g, '/taxableInterestIncome', 'bad')],
    ['integer limit violation', 'SET_FAILED', '/ctcEligibleDependents', (g) => setFact(g, '/ctcEligibleDependents', -1)],
    ['non-integer numeric input', 'SET_FAILED', '/ctcEligibleDependents', (g) => setFact(g, '/ctcEligibleDependents', 1.5)],
    ['unknown collection', 'ADD_FAILED', '/missing', (g) => addItem(g, '/missing', 'A3006AF1-A040-4235-9D31-68C5830C55FD')],
  ])('%s carries the error code, fact path and cause', (_name, code, path, action) => {
    const graph = engine.newGraph();
    expect(() => action(graph)).toThrow(FactError);
    expect(() => action(graph)).toThrow(expect.objectContaining({ code, path, cause: expect.anything() }));
  });
  it('setFactOutcome reports the engine verdict instead of throwing on it', () => {
    const graph = engine.newGraph();
    expect(setFactOutcome(graph, '/taxableInterestIncome', '12.34')).toEqual({ kind: 'ok', detail: '' });
    expect(setFactOutcome(graph, '/taxableInterestIncome', '1.234').kind).toBe('validationError');
    expect(getFact(graph, '/taxableInterestIncome').value).toBe('12.34');
    const limit = setFactOutcome(graph, '/ctcEligibleDependents', -1);
    expect(limit.kind).toBe('limitViolation');
    expect(limit.detail).toContain('LimitViolation');
    expect(setFactOutcome(graph, '/primaryFilerIsBlind', true)).toEqual({ kind: 'ok', detail: '' });
    expect(() => setFactOutcome(graph, '/missing', '0')).toThrow(expect.objectContaining({ code: 'SET_FAILED', path: '/missing' }));
    expect(() => setFactOutcome(graph, '/ctcEligibleDependents', 1.5)).toThrow(FactError);
  });
  it('collectionIds and deleteFact manage collection members', () => {
    const graph = engine.newGraph();
    const id = 'A3006AF1-A040-4235-9D31-68C5830C55FD';
    addItem(graph, '/jobs', id);
    expect(collectionIds(graph, '/jobs')).toEqual([id.toLowerCase()]);
    deleteFact(graph, `/jobs/#${id}`);
    expect(collectionIds(graph, '/jobs')).toEqual([]);
    expect(() => deleteFact(graph, '/jobs/#not-a-uuid')).toThrow(expect.objectContaining({ code: 'DELETE_FAILED', path: '/jobs/#not-a-uuid' }));
  });
  it('prints dictionary load time without asserting a duration', () => {
    const xml = readDictionary();
    const start = performance.now();
    const loaded = loadEngine(xml);
    console.log(`Dictionary load: ${(performance.now() - start).toFixed(1)} ms`);
    expect(getFact(loaded.newGraph(), '/overrideDate').value).toBe('2026-12-31');
  });
});
