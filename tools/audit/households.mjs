// Synthetic v1 households for the T-ENG-04 dynamic checks. Seeded and deterministic; every
// value is invented. Money is generated as integer cents and written as a decimal string by
// string operations (D-58). Node 24 runs the engine's .ts sources directly.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { addItem, collectionIds, deleteFact, getFact, setFact } from '../../packages/engine/src/facts.ts';
import { loadEngine } from '../../packages/engine/src/load.ts';
import { dictionaryPath, repoRoot } from './dictionary-graph.mjs';

export const planPath = join(repoRoot, 'tools/audit/v1-input-plan.json');
export const loadPlan = () => JSON.parse(readFileSync(planPath, 'utf8'));
export const loadAuditEngine = () => loadEngine(readFileSync(dictionaryPath, 'utf8'));

/** mulberry32: small seeded generator over 32-bit integers. */
export function prng(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
  const int = (lo, hi) => lo + (next() % (hi - lo + 1));
  return {
    int,
    chance: (percent) => int(1, 100) <= percent,
    pick: (list) => list[int(0, list.length - 1)],
  };
}

/** Integer cents to a decimal string by string operations only (D-58): 123456 -> "1234.56". */
export function centsToString(cents) {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new Error(`Bad cents ${cents}`);
  const digits = String(cents).padStart(3, '0');
  const whole = digits.slice(0, -2);
  const part = digits.slice(-2);
  return part === '00' ? whole : `${whole}.${part}`;
}

const money = (r, maxDollars, zeroPercent) => (r.chance(zeroPercent) ? '0' : centsToString(r.int(1, maxDollars * 100)));

/**
 * One household inside the v1 plan. Candidate inputs (tips, overtime, capital gain
 * distributions) are included so their formulas are exercised; the guard refuses them today.
 */
export function household(seed) {
  const r = prng(seed);
  const filingStatus = r.pick(['single', 'marriedFilingJointly', 'headOfHousehold']);
  const joint = filingStatus === 'marriedFilingJointly';
  const scalars = {
    '/filingStatus': filingStatus,
    '/primaryFilerAge65OrOlder': r.chance(25),
    '/primaryFilerIsBlind': r.chance(10),
    '/primaryFilerIsClaimedOnAnotherReturn': r.chance(10),
    '/secondaryFilerAge65OrOlder': joint && r.chance(25),
    '/secondaryFilerIsBlind': joint && r.chance(10),
    '/secondaryFilerIsClaimedOnAnotherReturn': joint && r.chance(5),
    '/primaryTaxpayerElectsForSeniorDeduction': r.chance(50),
    '/secondaryTaxpayerElectsForSeniorDeduction': joint && r.chance(50),
    '/ctcEligibleDependents': r.chance(40) ? 0 : r.int(1, 4),
    '/odcEligibleDependents': r.chance(70) ? 0 : r.int(1, 2),
    '/taxableInterestIncome': money(r, 20000, 40),
    '/taxExemptInterestIncome': money(r, 5000, 70),
    '/ordinaryDividendsIncome': money(r, 12000, 50),
    '/qualifiedDividendsIncome': money(r, 12000, 50),
    '/longTermCapitalGainsIncome': money(r, 8000, 70),
  };
  const jobs = [];
  const count = r.pick([0, 1, 1, 1, 2, 2, 3]);
  for (let i = 0; i < count; i += 1) {
    const id = `00000000-0000-4000-8000-${String(seed).padStart(8, '0')}${String(i).padStart(4, '0')}`;
    jobs.push({
      id,
      values: {
        filerAssignment: joint && r.chance(50) ? 'spouse' : 'self',
        yearToDateIncome: money(r, 160000, 5),
        qualifiedTipIncome: money(r, 25000, 75),
        overtimeCompensationTotal: money(r, 20000, 75),
      },
    });
  }
  return { seed, scalars, jobs };
}

/**
 * A writable collection that was never written has no value, and everything that depends on it
 * is incomplete. Adding one item and deleting it leaves a complete empty collection
 * ("Collection(Vector())"). Found in T-ENG-04; recorded in IRS_ENGINE_NOTES section 6.
 */
export function setEmptyCollection(graph, path) {
  const id = '00000000-0000-4000-8000-000000000000';
  addItem(graph, path, id);
  deleteFact(graph, `${path}/#${id}`);
}

/** Build a graph for one household: every pinned input from the plan, then the household. */
export function buildHousehold(engine, plan, hh, overrides = {}) {
  const graph = engine.newGraph();
  const memberPins = [];
  for (const [path, entry] of Object.entries(plan.inputs)) {
    if (entry.role === 'pinned' && entry.value === 'empty') setEmptyCollection(graph, path);
    if (entry.role !== 'pinned' || entry.value === 'empty') continue;
    if (path.startsWith('/jobs/*/')) memberPins.push([path.slice('/jobs/*/'.length), entry.value]);
    else if (!path.includes('/*/')) setFact(graph, path, overrides[path] ?? entry.value);
  }
  for (const [path, value] of Object.entries(hh.scalars)) setFact(graph, path, overrides[path] ?? value);
  if (hh.jobs.length === 0) setEmptyCollection(graph, '/jobs');
  for (const job of hh.jobs) {
    addItem(graph, '/jobs', job.id);
    for (const [member, value] of memberPins) setFact(graph, `/jobs/#${job.id}/${member}`, overrides[`/jobs/*/${member}`] ?? value);
    for (const [member, value] of Object.entries(job.values)) setFact(graph, `/jobs/#${job.id}/${member}`, overrides[`/jobs/*/${member}`] ?? value);
  }
  return graph;
}

/**
 * Read every fact in `paths`. Member facts of /jobs are read once per item, in item order,
 * and joined; members of other collections have no items in v1 and are reported as such.
 */
export function readAll(graph, paths) {
  const values = new Map();
  const jobIds = collectionIds(graph, '/jobs');
  for (const path of paths) {
    if (path.startsWith('/jobs/*/')) {
      const parts = jobIds.map((id) => readOne(graph, path.replace('/jobs/*/', `/jobs/#${id}/`)));
      values.set(path, `[${parts.join('; ')}]`);
    } else if (path.includes('/*/')) {
      values.set(path, '(no items)');
    } else {
      values.set(path, readOne(graph, path));
    }
  }
  return values;
}

export const ERROR_PREFIX = '(error: ';

/**
 * Some intermediate facts throw when read on their own (for example a division whose zero
 * divisor is guarded by a Switch in the consumer). The audit records such a read as a value
 * starting with ERROR_PREFIX so the report can list it; callers fail on errors in targets.
 */
function readOne(graph, path) {
  try {
    const fact = getFact(graph, path);
    return fact.hasValue ? `${fact.value}${fact.complete ? '' : ' (incomplete)'}` : '(no value)';
  } catch (error) {
    if (error?.code !== 'GET_FAILED') throw error;
    const cause = error.cause;
    const message = cause?.jl_Throwable__f_s ?? cause?.message ?? 'unknown';
    const kind = cause?.constructor?.name?.replace(/^\$c_/, '') ?? 'Error';
    return `${ERROR_PREFIX}${kind}: ${message})`;
  }
}
