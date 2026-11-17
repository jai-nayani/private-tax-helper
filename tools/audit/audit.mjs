// Estimator assumptions audit (T-ENG-04, gate G1b). Classifies every fact in the closure of the
// v1 totals as fine, handled by adapter, needs overlay, needs patch or refused.
//
// Method, in order:
// 1. Closure of ROOTS from our own reading of the dictionary (dictionary-graph.mjs).
// 2. The input plan (v1-input-plan.json) gives every closure input a role.
// 3. Static: facts depending on a live or candidate input.
// 4. Dynamic: HOUSEHOLDS seeded synthetic households run through the unmodified rules. A fact
//    "varies" if two households (or two jobs) give it different values.
// 5. Effective facts: varying facts reachable from a varying root through varying facts only.
//    Gates: constant facts with a varying dependency. Masked: varying facts that are not effective.
// 6. Classification: classification.json for every effective fact, gate, hard-coded zero and
//    non-2026 tag; everything else follows from the plan (inputs), the gates above it (masked
//    facts) or the pinned inputs below it (constant facts).
// 7. Sensitivity: each pinned input is changed to another valid value in PERTURB_HOUSEHOLDS
//    households and the v1 amounts compared, to show which pins carry weight.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { closure, dependents, formula, loadGraph, repoRoot } from './dictionary-graph.mjs';
import { ERROR_PREFIX, buildHousehold, household, loadAuditEngine, loadPlan, readAll } from './households.mjs';

export const ROOTS = ['/totalTax', '/totalOwed', '/totalRefund'];
/** The amounts v1 shows from upstream (T-ENG-02 spike reads plus the credit lines). */
export const AMOUNTS = [
  '/incomeTotal', '/agi', '/standardDeduction', '/standardOrItemizedDeduction', '/seniorDeduction',
  '/qualifiedTipDeduction', '/overtimeCompensationDeduction', '/taxableIncome', '/tentativeTaxFromTaxableIncome',
  '/totalCtcAndOdc', '/totalNonRefundableCredits', '/additionalCtc', '/totalRefundableCredits', '/totalTax',
  '/totalPayments', '/totalOwed', '/totalRefund',
];
export const CLASSES = ['fine', 'handled by adapter', 'needs overlay', 'needs patch', 'refused'];
export const HOUSEHOLDS = 300;
export const PERTURB_HOUSEHOLDS = 24;

const BASIS_CLASS = { refused: 'refused', unlisted: 'refused', classC: 'handled by adapter', policy: 'handled by adapter', device: 'handled by adapter' };
const PRIORITY = ['needs patch', 'needs overlay', 'refused', 'handled by adapter', 'fine'];
const strongest = (classes) => PRIORITY.find((c) => classes.includes(c));

export const loadClassification = () => JSON.parse(readFileSync(join(repoRoot, 'tools/audit/classification.json'), 'utf8'));

const isHardZero = (fact) => fact.kind === 'derived' && fact.deps.length === 0
  && /^Derived: (Dollar\(0(\.00)?\)|Int\(0\)|false)$/.test(formula(fact));

/** A different valid value for a pinned input, to test whether the pin matters. */
export function alternative(fact, value) {
  const type = fact.writableType.replace(/\(.*$/, '');
  if (type === 'Boolean') return !value;
  if (type === 'Int') return value === 0 ? 2 : 0;
  if (type === 'Dollar') return value === '0' ? '1500' : '0';
  if (type === 'Day') return value === '2026-06-30' ? '2026-12-31' : '2026-06-30';
  if (type === 'Enum') {
    const options = { '/payFrequencyOptions': ['weekly', 'monthly'], '/overtimeCompensationRateOptions': ['two', 'onePointFive'] };
    const pair = options[fact.writableType.slice(5, -1)];
    if (!pair) throw new Error(`No alternative defined for ${fact.path}`);
    return value === pair[0] ? pair[1] : pair[0];
  }
  throw new Error(`No alternative defined for ${fact.path} (${fact.writableType})`);
}

export function runAudit({ households = HOUSEHOLDS, perturbHouseholds = PERTURB_HOUSEHOLDS, sensitivity: withSensitivity = true } = {}) {
  const graph = loadGraph();
  const plan = loadPlan();
  const manualFile = loadClassification();
  const inClosure = closure(graph, ROOTS);
  const facts = [...inClosure].sort();
  const fact = (path) => graph.facts.get(path);

  // 2. Plan coverage.
  const inputs = facts.filter((p) => fact(p).kind === 'writable');
  const coverage = {
    missing: inputs.filter((p) => !plan.inputs[p]),
    extra: Object.keys(plan.inputs).filter((p) => !inClosure.has(p) || fact(p).kind !== 'writable'),
  };
  const liveInputs = inputs.filter((p) => ['live', 'candidate'].includes(plan.inputs[p]?.role));

  // 3. Static.
  const staticLive = dependents(graph, liveInputs, inClosure);

  // 4. Dynamic.
  const engine = loadAuditEngine();
  const seen = new Map(facts.map((p) => [p, new Set()]));
  const erroring = new Map();
  const incomplete = new Set();
  const jobIncomeMismatches = [];
  const baseline = new Map();
  for (let seed = 1; seed <= households; seed += 1) {
    const hh = household(seed);
    const values = readAll(buildHousehold(engine, plan, hh), facts);
    for (const path of facts) {
      const value = values.get(path);
      const items = path.startsWith('/jobs/*/') ? (value === '[]' ? [] : value.slice(1, -1).split('; ')) : [value];
      for (const item of items) {
        const set = seen.get(path);
        if (set.size < 6) set.add(item);
        if (item.startsWith(ERROR_PREFIX)) erroring.set(path, item);
        if (item.endsWith('(incomplete)')) incomplete.add(path);
      }
    }
    if (values.get('/jobs/*/income') !== values.get('/jobs/*/yearToDateIncome')) {
      jobIncomeMismatches.push({ seed, income: values.get('/jobs/*/income'), box1: values.get('/jobs/*/yearToDateIncome') });
    }
    if (seed <= perturbHouseholds) baseline.set(seed, AMOUNTS.map((p) => values.get(p)));
  }
  const varying = new Set(facts.filter((p) => seen.get(p).size > 1));
  const constantValue = (p) => [...seen.get(p)][0];

  // 5. Effective, gates, masked (written dependencies only; collection membership is not a value).
  const effective = new Set();
  const stack = ROOTS.filter((r) => varying.has(r));
  while (stack.length > 0) {
    const p = stack.pop();
    if (effective.has(p)) continue;
    effective.add(p);
    for (const d of fact(p).deps) if (varying.has(d)) stack.push(d);
  }
  const gates = new Set(facts.filter((p) => !varying.has(p) && fact(p).deps.some((d) => varying.has(d))));
  const masked = new Set([...varying].filter((p) => !effective.has(p)));

  // 6. Classification.
  const manual = new Map();
  const manualErrors = [];
  for (const group of manualFile.groups) {
    if (!CLASSES.includes(group.class)) manualErrors.push(`Unknown class "${group.class}"`);
    for (const path of group.facts) {
      if (!inClosure.has(path)) manualErrors.push(`Not in the closure: ${path}`);
      if (manual.has(path)) manualErrors.push(`Classified twice: ${path}`);
      manual.set(path, group);
    }
  }
  const nonCurrentTag = facts.filter((p) => fact(p).taxYear && fact(p).taxYear !== '2026');
  const hardZeros = facts.filter((p) => isHardZero(fact(p)));
  const mustBeManual = new Set([
    ...[...effective].filter((p) => fact(p).kind === 'derived'), ...gates, ...hardZeros, ...nonCurrentTag,
  ]);
  const unclassifiedManual = [...mustBeManual].filter((p) => !manual.has(p)).sort();

  const reverse = new Map();
  for (const p of facts) for (const d of fact(p).deps) {
    if (!reverse.has(d)) reverse.set(d, []);
    reverse.get(d).push(p);
  }
  const gatesAbove = (path) => {
    const found = new Set();
    const todo = [path];
    const visited = new Set();
    while (todo.length > 0) {
      const p = todo.pop();
      if (visited.has(p)) continue;
      visited.add(p);
      for (const up of reverse.get(p) ?? []) {
        if (gates.has(up)) found.add(up);
        else if (masked.has(up)) todo.push(up);
      }
    }
    return [...found].sort();
  };
  const below = (path) => {
    // Constant facts below `path`: their pinned inputs and the gates they rest on.
    const pins = new Set();
    const under = new Set();
    const todo = [...fact(path).deps];
    const visited = new Set();
    while (todo.length > 0) {
      const p = todo.pop();
      if (visited.has(p)) continue;
      visited.add(p);
      if (gates.has(p)) under.add(p);
      if (fact(p).kind === 'writable') {
        if (plan.inputs[p]?.role === 'pinned') pins.add(p);
        continue;
      }
      if (!gates.has(p)) todo.push(...fact(p).deps);
    }
    return { pins: [...pins].sort(), gates: [...under].sort() };
  };

  const rows = [];
  for (const path of facts) {
    const f = fact(path);
    const status = effective.has(path) ? 'effective' : gates.has(path) ? 'gate' : masked.has(path) ? 'masked' : 'constant';
    const row = { path, module: f.module, kind: f.kind, status, value: varying.has(path) ? null : constantValue(path) };
    if (manual.has(path)) {
      const group = manual.get(path);
      Object.assign(row, { class: group.class, source: 'manual', why: group.why, check: group.check ?? null, pending: group.pending ?? null });
    } else if (f.kind === 'writable') {
      const entry = plan.inputs[path];
      const klass = entry.role === 'live' ? 'handled by adapter' : entry.role === 'candidate' ? 'refused' : entry.role === 'absent' ? 'refused' : BASIS_CLASS[entry.basis];
      const why = entry.role === 'live' ? `Input from ${entry.source}.`
        : entry.role === 'candidate' ? `Candidate input (${entry.source}); refused until: ${entry.ref}.`
          : entry.role === 'absent' ? 'Member of a collection the adapter leaves empty.'
            : `Pinned at ${JSON.stringify(entry.value)} (${entry.basis}: ${entry.ref}).`;
      Object.assign(row, { class: klass, source: 'plan', why });
    } else if (status === 'masked') {
      const above = gatesAbove(path);
      const klass = strongest(above.map((g) => manual.get(g)?.class).filter(Boolean)) ?? null;
      Object.assign(row, { class: klass, source: 'gates above', why: `Varies, but reaches the totals only through ${above.join(', ')}.`, gates: above });
    } else {
      const { pins, gates: under } = below(path);
      const classes = [...pins.map((p) => BASIS_CLASS[plan.inputs[p].basis]), ...under.map((g) => manual.get(g)?.class)].filter(Boolean);
      const klass = classes.length === 0 ? 'fine' : strongest(classes);
      const why = classes.length === 0
        ? 'Constant with no inputs; its value is a law figure checked by G2.'
        : `Constant (${constantValue(path)}) because of ${[...pins.map((p) => `${p} = ${JSON.stringify(plan.inputs[p].value)}`), ...under].join(', ')}.`;
      Object.assign(row, { class: klass, source: 'pins below', why, pins, gates: under });
    }
    rows.push(row);
  }

  // 7. Sensitivity of each pinned input.
  const sensitivity = [];
  for (const [path, entry] of Object.entries(withSensitivity ? plan.inputs : {})) {
    if (entry.role !== 'pinned' || entry.value === 'empty') continue;
    const alt = alternative(fact(path), entry.value);
    const changed = new Set();
    let households = 0;
    for (let seed = 1; seed <= perturbHouseholds; seed += 1) {
      const hh = household(seed);
      if (path.startsWith('/jobs/*/') && hh.jobs.length === 0) continue;
      households += 1;
      const values = readAll(buildHousehold(engine, plan, hh, { [path]: alt }), AMOUNTS);
      AMOUNTS.forEach((p, i) => { if (values.get(p) !== baseline.get(seed)[i]) changed.add(p); });
    }
    sensitivity.push({ path, basis: entry.basis, value: entry.value, alternative: alt, households, changed: [...changed] });
  }

  return {
    graph, plan, facts, rows, coverage, staticLive, varying, effective, gates, masked, erroring, incomplete,
    jobIncomeMismatches, manualErrors, unclassifiedManual, nonCurrentTag, hardZeros, sensitivity, households,
    perturbHouseholds, quirks: graph.quirks,
  };
}
