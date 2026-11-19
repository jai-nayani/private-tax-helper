// T-ENG-08: the trace. Offline and deterministic. The snapshot is a regression snapshot of engine
// output, reviewed against the provisional V-01 values for case C (D-65); it is not an answer key.
import { readdirSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { schema, validateTraceNode } from '../../contracts/src/index.ts';
import { abstractPath } from '../src/dictionary-graph.ts';
import { AMOUNT_FACTS, computeReturn, engineInfoFromMeta } from '../src/compute.ts';
import { loadEngine } from '../src/load.ts';
import { loadTraceDictionary, TraceError, Tracer, traceReturn, tracerForTaxInput } from '../src/trace.ts';
import { graphForTaxInput } from '../src/adapter.ts';
import { readDictionary } from '../scripts/read-dictionary.mjs';
import { provisionalV01, spikeInputs } from './cases.mjs';

const xml = readDictionary();
const meta = JSON.parse(readFileSync(new URL('../dist/dictionary.meta.json', import.meta.url), 'utf8'));
const info = engineInfoFromMeta(meta, 'test');
const snapshot = JSON.parse(readFileSync(new URL('./fixtures/regression snapshot of the case C trace, not an answer key (D-65).json', import.meta.url), 'utf8'));
const passGuard = () => ({ refusals: [], notices: [] });
const untouchable = new Proxy({}, { get: (_, property) => { throw new Error(`the engine was used (${String(property)})`); } });
let engine;
let dictionary;
beforeAll(() => {
  engine = loadEngine(xml);
  dictionary = loadTraceDictionary(xml);
});

const fixtures = readdirSync(new URL('../../../tests/fixtures/hand/', import.meta.url)).filter((n) => /^H\d+\.json$/.test(n)).sort()
  .map((n) => JSON.parse(readFileSync(new URL(`../../../tests/fixtures/hand/${n}`, import.meta.url), 'utf8')));
const households = [...fixtures.map((f) => [f.fixtureId, f.input]), ...Object.entries(spikeInputs).map(([id, input]) => [`spike ${id}`, input])];

/** True when a JSON Pointer ("*" or a number for an item) names a field the TaxInput schema defines. */
const inSchema = (pointer) => {
  let node = schema.$defs.TaxInput;
  for (const key of pointer.split('/').slice(1)) {
    while (node.$ref) node = schema.$defs[node.$ref.slice('#/$defs/'.length)];
    node = key === '*' || /^\d+$/.test(key) ? node.items : node.properties?.[key];
    if (node === undefined) return false;
  }
  return true;
};
const find = (node, path) => (node.path === path ? node : node.children.map((c) => find(c, path)).find(Boolean));

describe('case C: the trace of total tax to depth 3', () => {
  it('equals the reviewed snapshot', () => {
    const result = traceReturn(engine, dictionary, spikeInputs.C, 'totalTax', { depth: 3 }, passGuard);
    expect(result.status).toBe('ok');
    expect(result.trace).toEqual(snapshot.trace);
    expect(validateTraceNode(result.trace)).toEqual([]);
  });
  it('shows the provisional V-01 values for case C', () => {
    const V = provisionalV01.C;
    expect(snapshot.trace.value).toBe(V['/totalTax']);
    expect(find(snapshot.trace, '/tentativeTaxFromTaxableIncome').value).toBe(V['/tentativeTaxFromTaxableIncome']);
    expect(find(snapshot.trace, '/totalNonRefundableCredits').value).toBe(V['/totalNonRefundableCredits']);
  });
  it('marks where the depth limit cut the tree, and depth 0 is the fact alone', () => {
    expect(find(snapshot.trace, '/tentativeTaxFromTaxableIncome').truncated).toBe(true);
    const alone = traceReturn(engine, dictionary, spikeInputs.C, 'totalTax', { depth: 0 }, passGuard).trace;
    expect(alone).toEqual({ ...snapshot.trace, children: [], truncated: true });
  });
});

describe('every amount of every hand fixture and spike input', () => {
  it.each(households)('%s: the walk completes, every node is valid, and no estimator machinery or document text shows', (_, input) => {
    const tracer = tracerForTaxInput(engine, dictionary, input);
    const { amounts } = computeReturn(engine, input, info, passGuard);
    for (const [field, path] of Object.entries(AMOUNT_FACTS)) {
      tracer.expandAll(path);
      expect(tracer.tree(path, 0).amount, field).toEqual({ field, cents: amounts[field] });
    }
    for (const [path, { node }] of tracer.expanded()) {
      const tree = tracer.tree(path, 1);
      expect(validateTraceNode(tree), path).toEqual([]);
      expect(node.basis, path).not.toBe('device');
      if (path.startsWith('/jobs/')) {
        expect(['/jobs/*/income', '/jobs/*/w2FederalIncomeTaxWithheld', '/jobs/*/w2SocialSecurityTaxWithheld', '/jobs/*/w2MedicareTaxWithheld',
          '/jobs/*/qualifiedTipIncome', '/jobs/*/deductibleOvertimeCompensation', '/jobs/*/overtimeCompensationTotal'], path)
          .toContain(abstractPath(path));
      }
      for (const field of node.fields ?? []) {
        expect(inSchema(field), `${path} ${field}`).toBe(true);
        const w2 = /^\/w2s\/(\d+)\//.exec(field)?.[1];
        if (w2 !== undefined) expect(Number(w2), `${path} ${field}`).toBeLessThan(input.w2s.length);
      }
    }
    const text = JSON.stringify([...tracer.expanded().values()].map((e) => e.node));
    for (const doc of [...input.w2s, ...input.f1099Int, ...input.f1099Div]) expect(text, doc.id).not.toContain(`"${doc.id}"`);
  });
  it('the job income of each W-2 is shown as that W-2\'s box 1, and the tips and overtime members only as fixed values', () => {
    const tracer = tracerForTaxInput(engine, dictionary, spikeInputs.C);
    tracer.expandAll(AMOUNT_FACTS.wages);
    const jobs = [...tracer.expanded().values()].map((e) => e.node).filter((n) => abstractPath(n.path) === '/jobs/*/income')
      .sort((a, b) => a.fields[0].localeCompare(b.fields[0]));
    expect(jobs.map((n) => [n.kind, n.fields, n.value])).toEqual([['input', ['/w2s/0/box1Wages'], '60000.00'], ['input', ['/w2s/1/box1Wages'], '40000.00']]);
    tracer.expandAll(AMOUNT_FACTS.overtimeDeduction);
    tracer.expandAll(AMOUNT_FACTS.tipsDeduction);
    for (const { node } of tracer.expanded().values()) {
      if (['/jobs/*/qualifiedTipIncome', '/jobs/*/overtimeCompensationTotal'].includes(abstractPath(node.path))) expect([node.kind, node.basis, node.value]).toEqual(['fixed', 'refused', '0.00']);
    }
  });
  it('holds no document text: names and ids typed by the user never appear', () => {
    const input = {
      ...spikeInputs.C,
      w2s: spikeInputs.C.w2s.map((w, i) => ({ ...w, id: `my-employer-${i}`, employerName: 'EXAMPLE EMPLOYER NAME' })),
      f1099Int: [{ id: 'my-bank', owner: 'primary', payerName: 'EXAMPLE BANK NAME', box1Interest: 12_345 }],
    };
    const tracer = tracerForTaxInput(engine, dictionary, input);
    for (const path of Object.values(AMOUNT_FACTS)) tracer.expandAll(path);
    const text = JSON.stringify([...tracer.expanded().keys()].map((p) => tracer.tree(p, 1)));
    for (const secret of ['EXAMPLE EMPLOYER NAME', 'EXAMPLE BANK NAME', 'my-employer-0', 'my-employer-1', 'my-bank']) expect(text).not.toContain(secret);
  });
});

describe('refusals (AGENTS.md Never 8)', () => {
  it('a refused input gets no trace and never touches the engine', () => {
    const refusal = { code: 'TEST-REFUSAL', class: 'refuse', where: '/w2s/0', what: 'A test refusal.', why: 'A test.' };
    expect(traceReturn(untouchable, dictionary, spikeInputs.C, 'totalTax', {}, () => ({ refusals: [refusal], notices: [] })))
      .toEqual({ status: 'refused', refusals: [refusal] });
    const selfEmployed = { ...spikeInputs.C, screening: { ...spikeInputs.C.screening, selfEmployment: true } };
    const shipped = traceReturn(untouchable, dictionary, selfEmployed, 'totalTax');
    expect([shipped.status, shipped.refusals.map((r) => r.code)]).toEqual(['refused', ['H-06']]);
  });
});

describe('the walk takes the engine\'s branch, or stops', () => {
  it('stops when a condition is read the wrong way round (dictionary with one condition inverted)', () => {
    const original = '<Fact path="/jobsIncomeSpouse">';
    const start = xml.indexOf(original);
    const end = xml.indexOf('</Fact>', start);
    const fact = xml.slice(start, end);
    expect(fact).toContain('<Dependency path="/isFilingStatusMFJ"/>');
    const inverted = xml.slice(0, start) + fact.replace('<Dependency path="/isFilingStatusMFJ"/>', '<Not><Dependency path="/isFilingStatusMFJ"/></Not>') + xml.slice(end);
    const { graph, jobIds } = graphForTaxInput(engine, spikeInputs.C);
    const w2ByJob = new Map(spikeInputs.C.w2s.map((w, i) => [jobIds[w.id].toLowerCase(), i]));
    const wrong = new Tracer(graph, loadTraceDictionary(inverted), w2ByJob);
    expect(() => wrong.tree('/jobsIncomeSpouse', 1)).toThrow(TraceError);
    expect(() => wrong.tree('/jobsIncomeSpouse', 1)).toThrow('is "40000.00", but the case the trace took gives "0"');
    expect(new Tracer(graph, dictionary, w2ByJob).tree('/jobsIncomeSpouse', 1).value).toBe('40000.00');
  });
  it('stops on a fact that is not complete', () => {
    const tracer = new Tracer(engine.newGraph(), dictionary);
    expect(() => tracer.tree('/totalTax', 1)).toThrow(TraceError);
  });
});

describe('conditions, on a made-up dictionary and graph', () => {
  const toy = (facts) => loadTraceDictionary(`<FactDictionaryModule><Facts>\n<!-- module: toy.xml -->\n${facts}\n</Facts></FactDictionaryModule>\n`);
  const fact = (path, derived) => `<Fact path="${path}"><Derived>${derived}</Derived></Fact>`;
  const leaf = (path) => fact(path, '<Dollar>0</Dollar>');
  const graphOf = (values) => ({
    get: (path) => ({ hasValue: path in values, complete: path in values, get: { toString: () => values[path] } }),
    getCollectionIds: () => [],
  });
  const dep = (path) => `<Dependency path="${path}"/>`;
  const sw = (condition) => `<Switch><Case><When>${condition}</When><Then>${dep('/x')}</Then></Case><Case><When><True/></When><Then>${dep('/y')}</Then></Case></Switch>`;
  const childrenOf = (condition, values) => new Tracer(graphOf(values), toy([leaf('/a'), leaf('/b'), leaf('/c'), leaf('/x'), leaf('/y'), leaf('/s'), fact('/z', sw(condition))].join('\n')), new Map())
    .tree('/z', 1).children.map((c) => c.path ?? `${c.operation}(${c.value})`);
  const sum = `<GreaterThan><Left><Add>${dep('/a')}${dep('/b')}</Add></Left><Right><Dollar>10</Dollar></Right></GreaterThan>`;
  const difference = `<LessThanOrEqual><Left><Subtract><Minuend>${dep('/a')}</Minuend><Subtrahends>${dep('/b')}${dep('/c')}</Subtrahends></Subtract></Left><Right><Dollar>0.50</Dollar></Right></LessThanOrEqual>`;
  it.each([
    ['a sum above the limit takes the first case', sum, { '/a': '6.00', '/b': '5.00', '/x': '1', '/z': '1' }, ['/a', '/b', 'Dollar(10)', '/x']],
    ['a sum at the limit takes the second', sum, { '/a': '5.00', '/b': '5.00', '/y': '2', '/z': '2' }, ['/a', '/b', 'Dollar(10)', 'Boolean(true)', '/y']],
    ['a difference with cents, exactly', difference, { '/a': '10.75', '/b': '10.00', '/c': '0.25', '/x': '1', '/z': '1' }, ['/a', '/b', '/c', 'Dollar(0.50)', '/x']],
    ['a difference just over', difference, { '/a': '10.76', '/b': '10.00', '/c': '0.25', '/y': '2', '/z': '2' }, ['/a', '/b', '/c', 'Dollar(0.50)', 'Boolean(true)', '/y']],
    ['an enumeration', `<Equal><Left>${dep('/s')}</Left><Right><Enum>single</Enum></Right></Equal>`, { '/s': 'single', '/x': '1', '/z': '1' }, ['/s', 'Enum(single)', '/x']],
    ['numbers written differently are equal', `<Equal><Left>${dep('/a')}</Left><Right><Dollar>16100</Dollar></Right></Equal>`, { '/a': '16100.00', '/x': '1', '/z': '1' }, ['/a', 'Dollar(16100)', '/x']],
    ['Not, All and Any', `<All><Not>${dep('/a')}</Not><Any>${dep('/b')}${dep('/c')}</Any></All>`, { '/a': 'false', '/b': 'false', '/c': 'true', '/x': '1', '/z': '1' }, ['/a', '/b', '/c', '/x']],
  ])('%s', (_, condition, values, children) => {
    expect(childrenOf(condition, values)).toEqual(children);
  });
  it('a later case is never read when an earlier one is true', () => {
    // /y has no value: reading it would stop the walk.
    expect(childrenOf(dep('/a'), { '/a': 'true', '/x': '1', '/z': '1' })).toEqual(['/a', '/x']);
  });
  it('stops on a condition it cannot evaluate, or on a fact that is not true or false', () => {
    expect(() => childrenOf(`<GreaterThan><Left><Multiply>${dep('/a')}${dep('/b')}</Multiply></Left><Right><Dollar>1</Dollar></Right></GreaterThan>`, { '/a': '1', '/b': '1', '/z': '1' }))
      .toThrow('compares a Multiply');
    expect(() => childrenOf(dep('/a'), { '/a': '5.00', '/z': '1' })).toThrow('not true or false');
  });
});
