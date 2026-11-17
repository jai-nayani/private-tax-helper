// T-ENG-04 (gate G1b): the closure reader, the input plan and the classification.
// Offline and deterministic: synthetic households from fixed seeds, no network.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AMOUNTS, CLASSES, ROOTS, runAudit } from '../../../tools/audit/audit.mjs';
import { closure, loadGraph, parseXml, repoRoot, resolvePath } from '../../../tools/audit/dictionary-graph.mjs';
import {
  buildHousehold, centsToString, household, loadAuditEngine, loadPlan, readAll, setEmptyCollection,
} from '../../../tools/audit/households.mjs';
import { getFact } from '../src/facts.ts';

const graph = loadGraph();
const inventory = JSON.parse(readFileSync(join(repoRoot, 'docs/RESEARCH/generated/fact_inventory.json'), 'utf8'));
const oldInputs = readFileSync(join(repoRoot, 'docs/RESEARCH/generated/liability_inputs.md'), 'utf8')
  .match(/^\| `([^`]+)`/gm).map((s) => s.slice(3, -1));
const writable = (paths) => [...paths].filter((p) => graph.facts.get(p).kind === 'writable');

describe('dictionary reader', () => {
  it('parses elements, attributes, text and comments, and rejects what it does not support', () => {
    const doc = parseXml('<A x="1" y=\'two\'><!-- note --><B>t &amp; u</B><C/></A>');
    const a = doc.children[0];
    expect(a.tag).toBe('A');
    expect(a.attrs).toEqual({ x: '1', y: 'two' });
    expect(a.children[0]).toMatchObject({ comment: 'note' });
    expect(a.children[1]).toMatchObject({ tag: 'B', text: 't & u' });
    expect(a.children[2]).toMatchObject({ tag: 'C', children: [] });
    expect(() => parseXml('<A><B></A>')).toThrow(/does not match/);
    expect(() => parseXml('<A><![CDATA[x]]></A>')).toThrow(/Unsupported/);
    expect(() => parseXml('<A>')).toThrow(/Unclosed/);
  });

  it('resolves relative paths against the fact path taken as a directory', () => {
    expect(resolvePath('/jobs/*/income', '../yearToDateIncome')).toBe('/jobs/*/yearToDateIncome');
    expect(resolvePath('/jobs/*/income', '..')).toBe('/jobs/*');
    expect(resolvePath('/jobs/*', 'isInFuture')).toBe('/jobs/*/isInFuture');
    expect(resolvePath('/a', '/b/c')).toBe('/b/c');
    expect(() => resolvePath('/a', '../..')).toThrow(/climbs above the root/);
  });

  it('reads all 1,012 facts with the same module, kind and tax-year tag as the 2026-11-16 inventory', () => {
    expect(graph.facts.size).toBe(1012);
    expect(Object.keys(inventory).length).toBe(1012);
    for (const [path, entry] of Object.entries(inventory)) {
      const fact = graph.facts.get(path);
      expect(fact, path).toBeDefined();
      expect([fact.module, fact.kind, fact.taxYear], path).toEqual([entry.module, entry.kind, entry.taxYear]);
    }
  });

  it('keeps every dependency of the old inventory that names a declared fact', () => {
    for (const [path, entry] of Object.entries(inventory)) {
      for (const dep of entry.deps.filter((d) => graph.facts.has(d))) expect(graph.facts.get(path).edges, `${path} -> ${dep}`).toContain(dep);
    }
  });

  it('derives the filtered collections from <Filter> and reports the upstream path with a trailing space', () => {
    expect(graph.aliases.get('/jobsAssignedToSelf')).toBe('/jobs');
    expect(graph.aliases.get('/selfEmploymentSourcesAssignedToSpouse')).toBe('/selfEmploymentSources');
    expect(graph.aliases.size).toBe(14);
    expect(graph.facts.get('/jobsIncomeSelf').deps).toEqual(['/jobs/*/income', '/jobsAssignedToSelf']);
    expect(graph.facts.get('/jobsAssignedToSelf').deps).toEqual(['/filerAssignmentOption', '/jobs', '/jobs/*/filerAssignment']);
    expect(graph.quirks.map((q) => q.written)).toEqual(['../mostRecentPayPeriodBonusAmount ', '../mostRecentPayPeriodBonusAmount ']);
  });

  it('finds 741 facts and 125 inputs behind the totals: the old 118 plus 7 the old tool missed', () => {
    const totalTax = closure(graph, ['/totalTax']);
    expect([totalTax.size, writable(totalTax).length]).toEqual([665, 121]);
    const all = closure(graph, ROOTS);
    const inputs = writable(all);
    expect([all.size, inputs.length]).toEqual([741, 125]);
    expect(oldInputs.length).toBe(118);
    expect(oldInputs.filter((p) => !inputs.includes(p))).toEqual([]);
    expect(inputs.filter((p) => !oldInputs.includes(p)).sort()).toEqual([
      '/jobs', '/jobs/*/filerAssignment', '/pensions', '/pensions/*/filerAssignment',
      '/selfEmploymentSources', '/selfEmploymentSources/*/filerAssignment', '/socialSecuritySources',
    ]);
  });
});

describe('synthetic households', () => {
  const engine = loadAuditEngine();
  const plan = loadPlan();

  it('writes money from integer cents without floating point', () => {
    expect([centsToString(0), centsToString(5), centsToString(123456), centsToString(100)]).toEqual(['0', '0.05', '1234.56', '1']);
    expect(() => centsToString(1.5)).toThrow();
  });

  it('makes a collection complete and empty by adding and deleting one item', () => {
    const graphA = engine.newGraph();
    expect(getFact(graphA, '/pensions').hasValue).toBe(false);
    setEmptyCollection(graphA, '/pensions');
    expect(getFact(graphA, '/pensions')).toEqual({ hasValue: true, complete: true, value: 'Collection(Vector())' });
  });

  it('gives a complete return for a household with no W-2', () => {
    const hh = { ...household(7), jobs: [] };
    const totals = readAll(buildHousehold(engine, plan, hh), ['/totalTax', '/agi']);
    expect(totals.get('/totalTax')).not.toMatch(/incomplete|no value|error/);
    expect(totals.get('/agi')).not.toMatch(/incomplete|no value|error/);
  });

  it('does not depend on pay frequency, pay dates, the all-year flag or the override date', () => {
    const pins = {
      '/jobs/*/payFrequency': 'weekly', '/jobs/*/mostRecentPayDate': '2026-06-30', '/jobs/*/mostRecentPayPeriodEnd': '2026-06-30',
      '/jobs/*/isAllYear': false, '/overrideDate': '2026-06-30',
    };
    for (let seed = 1; seed <= 12; seed += 1) {
      const hh = household(seed);
      const base = readAll(buildHousehold(engine, plan, hh), AMOUNTS);
      const moved = readAll(buildHousehold(engine, plan, hh, pins), AMOUNTS);
      expect([...moved], `household ${seed}`).toEqual([...base]);
    }
  });

  it('does depend on the pins that feed job income directly', () => {
    const hh = household(3);
    expect(hh.jobs.length).toBeGreaterThan(0);
    const base = readAll(buildHousehold(engine, plan, hh), ['/jobs/*/income']).get('/jobs/*/income');
    for (const pin of ['/jobs/*/totalFutureBonus', '/jobs/*/retirementPlanContributionsToDate']) {
      const moved = readAll(buildHousehold(engine, plan, hh, { [pin]: '1500' }), ['/jobs/*/income']).get('/jobs/*/income');
      expect(moved, pin).not.toBe(base);
    }
  });
});

describe('classification (gate G1b)', () => {
  const audit = runAudit({ sensitivity: false });
  const committed = JSON.parse(readFileSync(join(repoRoot, 'docs/RESEARCH/generated/v1_closure_audit.json'), 'utf8'));

  it('covers every closure input with the plan and nothing else', () => {
    expect(audit.coverage).toEqual({ missing: [], extra: [] });
  });

  it('runs every household complete, with job income equal to box 1 and no amount failing', () => {
    expect([...audit.incomplete]).toEqual([]);
    expect(audit.jobIncomeMismatches).toEqual([]);
    expect([...audit.erroring.keys()].filter((p) => AMOUNTS.includes(p))).toEqual([]);
  });

  it('finds no varying fact outside the static live set', () => {
    expect([...audit.varying].filter((p) => !audit.staticLive.has(p))).toEqual([]);
  });

  it('has a manual class for every effective fact, gate, hard-coded zero and non-2026 tag', () => {
    expect(audit.manualErrors).toEqual([]);
    expect(audit.unclassifiedManual).toEqual([]);
  });

  it('gives every closure fact one of the five classes', () => {
    expect(audit.rows.length).toBe(741);
    expect(audit.rows.filter((r) => !CLASSES.includes(r.class)).map((r) => r.path)).toEqual([]);
  });

  it('matches the committed audit file (rerun `corepack pnpm audit:closure` after any change)', () => {
    const now = audit.rows.map(({ path, status, class: klass }) => ({ path, status, class: klass }));
    expect(now).toEqual(committed.facts.map(({ path, status, class: klass }) => ({ path, status, class: klass })));
  });

  it('knows the patch count and the overlay', () => {
    expect(audit.rows.filter((r) => r.class === 'needs patch').map((r) => r.path).sort())
      .toEqual(['/jobs/*/deductibleOvertimeCompensation', '/minimumStandardDeduction']);
    expect(audit.rows.filter((r) => r.class === 'needs overlay').map((r) => r.path).sort())
      .toEqual(['/totalOwed', '/totalPayments', '/totalRefund']);
  });
}, 120000);
