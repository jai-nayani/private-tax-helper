// The trace (T-ENG-08, D-106): how the engine reached an amount, as a tree of the facts it used
// on the branch it took, with their values. Built from our own reading of the dictionary
// (dictionary-graph.ts) and values read from the graph; never from graph.explain, which shares
// no subtrees and did not return for /totalTax. A refused input gets no trace (AGENTS.md
// Never 8). The trace holds no document text (D-81: the model sees only the trace).
import type { Amounts, Finding, TaxInput, TraceNode } from '../../contracts/src/types.ts';
import type { FactGraph } from '../vendor/irs/factgraph-3.1.0.mjs';
import { graphForTaxInput, table } from './adapter.ts';
import type { ClosureRow } from './adapter.ts';
import { AMOUNT_FACTS } from './compute.ts';
import type { Engine } from './compute.ts';
import { abstractPath, buildGraph, child, elements, isLiteral, resolvePath, squash } from './dictionary-graph.ts';
import type { DictionaryGraph, XmlElement } from './dictionary-graph.ts';
import { collectionIds, getFact } from './facts.ts';
import { decimalToCents, roundToWholeDollar } from './money.ts';
import { scopeGuard } from './scope-guard.ts';
import type { Guard } from './scope-guard.ts';

export class TraceError extends Error {
  readonly code = 'TRACE';
  readonly field: string;
  constructor(field: string, message: string) {
    super(`TRACE: ${field} ${message}`);
    this.name = 'TraceError';
    this.field = field;
  }
}

/** Parse the shipped dictionary once; the result is reused for every trace. */
export const loadTraceDictionary = (xml: string): DictionaryGraph => buildGraph(xml);

/**
 * /jobs/*\/income is shown as the W-2's box 1. Under the D-50 device the engine's job income
 * equals box 1 (T-ENG-04, 300 households); its own formula (pay periods, projections) is
 * estimator machinery the user never sees.
 */
const JOB_INCOME = '/jobs/*/income';

const ROWS: ReadonlyMap<string, ClosureRow & { fields?: string[] }> = new Map(table.rows.map((row) => [row.path, row]));
const AMOUNT_OF: ReadonlyMap<string, keyof Amounts> = new Map(
  (Object.entries(AMOUNT_FACTS) as [keyof Amounts, string][]).map(([field, path]) => [path, field]),
);
const DAY_PARTS = ['/day', '/month', '/year', '/ordinal'];

type Child = { path: string } | { constant: { operation: string; value: string } };
interface Expanded {
  node: Omit<TraceNode, 'children' | 'truncated'>;
  children: Child[];
}

/** One walk over one graph. Each fact is expanded once and shared by every tree built from it. */
export class Tracer {
  private readonly memo = new Map<string, Expanded>();
  private readonly graph: FactGraph;
  private readonly dictionary: DictionaryGraph;
  private readonly w2ByJob: ReadonlyMap<string, number>;

  constructor(graph: FactGraph, dictionary: DictionaryGraph, w2ByJob: ReadonlyMap<string, number> = new Map()) {
    this.graph = graph;
    this.dictionary = dictionary;
    this.w2ByJob = w2ByJob;
  }

  /** The tree under `path`, `depth` levels deep. */
  tree(path: string, depth = 3): TraceNode {
    const { node, children } = this.expand(path);
    const result: TraceNode = { ...node, children: [] };
    if (children.length === 0) return result;
    if (depth <= 0) return { ...result, truncated: true };
    result.children = children.map((c) => ('constant' in c
      ? { kind: 'constant', value: c.constant.value, operation: c.constant.operation, children: [] }
      : this.tree(c.path, depth - 1)));
    return result;
  }

  /** Every fact expanded so far, with its own node (children as paths). */
  expanded(): ReadonlyMap<string, Expanded> {
    return this.memo;
  }

  /** Expand every fact under `path`, however deep. */
  expandAll(path: string): void {
    const stack = [path];
    for (let next = stack.pop(); next !== undefined; next = stack.pop()) {
      if (this.memo.has(next)) continue;
      for (const c of this.expand(next).children) if ('path' in c && !this.memo.has(c.path)) stack.push(c.path);
    }
  }

  private expand(path: string): Expanded {
    const known = this.memo.get(path);
    if (known) return known;
    const abstract = abstractPath(path);
    const fact = this.dictionary.facts.get(abstract);
    if (!fact) throw new TraceError(path, 'is not a fact of the dictionary');
    const value = this.read(path);
    const amount = AMOUNT_OF.get(path);
    const base = { path, value, ...(amount ? { amount: { field: amount, cents: this.rounded(path, value) } } : {}) };
    let expanded: Expanded;
    if (abstract === JOB_INCOME) {
      expanded = { node: { ...base, kind: 'input', fields: [`/w2s/${this.w2Index(path)}/box1Wages`] }, children: [] };
    } else if (fact.kind === 'writable') {
      const row = ROWS.get(abstract);
      if (!row || row.kind === 'absent') throw new TraceError(path, 'is written but has no row in closure-inputs.json');
      if (row.kind === 'input') {
        const fields = (row.fields ?? []).map((f) => (abstract.startsWith('/jobs/*/') ? f.replace('/w2s/*/', `/w2s/${this.w2Index(path)}/`) : f));
        if (fields.length === 0) throw new TraceError(path, 'is an input row without fields');
        expanded = { node: { ...base, kind: 'input', fields }, children: [] };
      } else {
        if (!row.basis) throw new TraceError(path, 'is fixed without a basis');
        expanded = { node: { ...base, kind: 'fixed', basis: row.basis }, children: [] };
      }
    } else {
      const derived = child(fact.node, 'Derived');
      const top = derived ? elements(derived) : [];
      const expression = top.length === 1 ? top[0] : undefined;
      if (!expression) throw new TraceError(path, 'has no single derived expression');
      const children: Child[] = [];
      this.collect(expression, path, children, expression);
      expanded = { node: { ...base, kind: 'derived', operation: expression.tag }, children: dedupe(children) };
    }
    this.memo.set(path, expanded);
    return expanded;
  }

  /** The facts and constants an expression used, on the branch the engine took. */
  private collect(node: XmlElement, factPath: string, out: Child[], top: XmlElement): void {
    if (node.tag === 'Dependency') {
      // A device row is how a W-2 is fed to the engine (D-50), not a fact about the household.
      for (const path of this.resolve(node, factPath)) if (ROWS.get(abstractPath(path))?.basis !== 'device') out.push({ path });
      return;
    }
    if (isLiteral(node)) {
      out.push({ constant: { operation: node.tag, value: squash(node.text) } });
      return;
    }
    if (node.tag === 'True' || node.tag === 'False') {
      out.push({ constant: { operation: 'Boolean', value: node.tag.toLowerCase() } });
      return;
    }
    if (node.tag === 'Filter') throw new TraceError(factPath, 'uses a Filter inside a formula, which the trace does not follow');
    if (node.tag === 'Switch') {
      for (const kase of elements(node)) {
        const when = only(child(kase, 'When'), factPath, 'When');
        const then = only(child(kase, 'Then'), factPath, 'Then');
        this.collect(when, factPath, out, top);
        if (!this.condition(when, factPath)) continue;
        this.collect(then, factPath, out, top);
        if (node === top) this.checkBranch(then, factPath);
        return;
      }
      throw new TraceError(factPath, 'has a Switch with no case true');
    }
    for (const c of elements(node)) this.collect(c, factPath, out, top);
  }

  /** A dependency as concrete fact paths: one per collection item when it names a member of every item. */
  private resolve(node: XmlElement, factPath: string): string[] {
    let path = resolvePath(factPath, (node.attrs.path ?? '').trim());
    for (const part of DAY_PARTS) {
      if (path.endsWith(part) && this.dictionary.facts.has(abstractPath(path.slice(0, -part.length)))) path = path.slice(0, -part.length);
    }
    const member = /^(\/[^/*#]+)\/\*\/(.+)$/.exec(path);
    if (!member?.[1] || !member[2]) {
      if (path.includes('/*')) throw new TraceError(factPath, `refers to ${path}, which the trace does not follow`);
      return [path];
    }
    const view = member[1];
    let collection = view;
    for (let next = this.dictionary.aliases.get(collection); next !== undefined; next = this.dictionary.aliases.get(collection)) collection = next;
    return collectionIds(this.graph, view).map((id) => `${collection}/#${id}/${member[2]}`);
  }

  /** A Switch case's condition, from the values of its facts. Anything else stops the walk. */
  private condition(node: XmlElement, factPath: string): boolean {
    switch (node.tag) {
      case 'True': return true;
      case 'False': return false;
      case 'Dependency': {
        const [path, ...more] = this.resolve(node, factPath);
        if (path === undefined || more.length > 0) throw new TraceError(factPath, 'has a condition on a collection');
        const value = this.read(path);
        if (value !== 'true' && value !== 'false') throw new TraceError(path, `is "${value}", not true or false, in a condition`);
        return value === 'true';
      }
      case 'Not': return !this.condition(only(node, factPath, 'Not'), factPath);
      case 'All': return elements(node).every((c) => this.condition(c, factPath));
      case 'Any': return elements(node).some((c) => this.condition(c, factPath));
      case 'IsComplete': {
        const [path] = this.resolve(only(node, factPath, 'IsComplete'), factPath);
        if (path === undefined) throw new TraceError(factPath, 'has an empty IsComplete');
        return getFact(this.graph, path).complete;
      }
      case 'Equal':
      case 'NotEqual': {
        const equal = compare(this.scalar(side(node, 'Left', factPath), factPath), this.scalar(side(node, 'Right', factPath), factPath)) === 0;
        return node.tag === 'Equal' ? equal : !equal;
      }
      case 'GreaterThan':
      case 'LessThan':
      case 'GreaterThanOrEqual':
      case 'LessThanOrEqual': {
        const order = compareNumbers(this.scalar(side(node, 'Left', factPath), factPath), this.scalar(side(node, 'Right', factPath), factPath), factPath);
        if (node.tag === 'GreaterThan') return order > 0;
        if (node.tag === 'LessThan') return order < 0;
        if (node.tag === 'GreaterThanOrEqual') return order >= 0;
        return order <= 0;
      }
      default:
        throw new TraceError(factPath, `has a condition the trace cannot evaluate: ${node.tag}`);
    }
  }

  private scalar(node: XmlElement, factPath: string): string {
    if (node.tag === 'Dependency') {
      const [path, ...more] = this.resolve(node, factPath);
      if (path === undefined || more.length > 0) throw new TraceError(factPath, 'compares a collection');
      return this.read(path);
    }
    if (isLiteral(node)) return squash(node.text);
    if (node.tag === 'True' || node.tag === 'False') return node.tag.toLowerCase();
    // A sum or difference inside a comparison is worked out exactly, only to tell which branch
    // the engine took; the trace never shows a number it worked out itself.
    if (node.tag === 'Add') return sumOf(elements(node).map((c) => this.scalar(c, factPath)), factPath);
    if (node.tag === 'Subtract') {
      const minuend = this.scalar(side(node, 'Minuend', factPath), factPath);
      const subtrahends = elements(only(child(node, 'Subtrahends'), factPath, 'Subtrahends', true)).map((c) => this.scalar(c, factPath));
      return sumOf([minuend, ...subtrahends.map(negate)], factPath);
    }
    throw new TraceError(factPath, `compares a ${node.tag}, which the trace does not evaluate`);
  }

  /** The case the trace took must give the fact's own value. */
  private checkBranch(then: XmlElement, factPath: string): void {
    let expected: string;
    if (then.tag === 'Dependency') {
      const [path, ...more] = this.resolve(then, factPath);
      if (path === undefined || more.length > 0) return;
      expected = this.read(path);
    } else if (isLiteral(then)) {
      expected = squash(then.text);
    } else if (then.tag === 'True' || then.tag === 'False') {
      expected = then.tag.toLowerCase();
    } else {
      return;
    }
    const actual = this.read(factPath);
    if (compare(actual, expected) !== 0) throw new TraceError(factPath, `is "${actual}", but the case the trace took gives "${expected}"`);
  }

  private read(path: string): string {
    const fact = getFact(this.graph, path);
    if (!fact.complete || fact.value === null) throw new TraceError(path, 'is incomplete; a trace exists only for a complete amount');
    return fact.value;
  }

  private rounded(path: string, value: string): number {
    const cents = decimalToCents(value);
    if (cents === null) throw new TraceError(path, `is "${value}", not a non-negative amount with two decimals`);
    return roundToWholeDollar(cents, path);
  }

  private w2Index(path: string): number {
    const id = /^\/jobs\/#([^/]+)\//.exec(path)?.[1];
    const index = id === undefined ? undefined : this.w2ByJob.get(id.toLowerCase());
    if (index === undefined) throw new TraceError(path, 'is a job with no W-2 position');
    return index;
  }
}

function only(node: XmlElement | undefined, factPath: string, what: string, itself = false): XmlElement {
  if (itself) {
    if (node === undefined) throw new TraceError(factPath, `has no ${what}`);
    return node;
  }
  const kids = node ? elements(node) : [];
  const first = kids[0];
  if (kids.length !== 1 || first === undefined) throw new TraceError(factPath, `has a ${what} without exactly one expression`);
  return first;
}

function side(node: XmlElement, tag: 'Left' | 'Right' | 'Minuend', factPath: string): XmlElement {
  return only(child(node, tag), factPath, tag);
}

/** Keep the first occurrence of each fact; constants stay as written. */
function dedupe(children: Child[]): Child[] {
  const seen = new Set<string>();
  return children.filter((c) => {
    if (!('path' in c)) return true;
    if (seen.has(c.path)) return false;
    seen.add(c.path);
    return true;
  });
}

const NUMBER = /^-?\d+(\.\d+)?$/;

/** Exact order of two decimal texts ("16100", "16100.00"), by integer arithmetic on their digits. */
function compareNumbers(a: string, b: string, factPath: string): number {
  if (!NUMBER.test(a) || !NUMBER.test(b)) throw new TraceError(factPath, `compares "${a}" and "${b}", which are not both numbers`);
  const scale = Math.max(decimals(a), decimals(b));
  const x = scaled(a, scale);
  const y = scaled(b, scale);
  return x === y ? 0 : x > y ? 1 : -1;
}
const decimals = (text: string): number => (text.split('.')[1] ?? '').length;
const scaled = (text: string, scale: number): bigint => {
  const [whole = '0', fraction = ''] = text.replace('-', '').split('.');
  const digits = BigInt(`${whole}${fraction.padEnd(scale, '0')}`);
  return text.startsWith('-') ? -digits : digits;
};

const negate = (text: string): string => (text.startsWith('-') ? text.slice(1) : `-${text}`);

/** The exact sum of decimal texts, as decimal text. */
function sumOf(values: string[], factPath: string): string {
  for (const v of values) if (!NUMBER.test(v)) throw new TraceError(factPath, `adds "${v}", which is not a number`);
  const scale = Math.max(0, ...values.map(decimals));
  const total = values.reduce((acc, v) => acc + scaled(v, scale), 0n);
  const sign = total < 0n ? '-' : '';
  const digits = (total < 0n ? -total : total).toString().padStart(scale + 1, '0');
  return scale === 0 ? `${sign}${digits}` : `${sign}${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}

/** Equality of two values: numerically when both are numbers, otherwise as text. */
function compare(a: string, b: string): number {
  if (NUMBER.test(a) && NUMBER.test(b)) return compareNumbers(a, b, '');
  return a === b ? 0 : 1;
}

export interface TraceInputOptions {
  depth?: number;
}

export type TraceResult = { status: 'refused'; refusals: Finding[] } | { status: 'ok'; trace: TraceNode };

/**
 * The trace of one output amount for a TaxInput the caller has validated. The guard runs first;
 * with any refusal the engine is not used and there is no trace (AGENTS.md Never 8).
 */
export function traceReturn(engine: Engine, dictionary: DictionaryGraph, input: TaxInput, field: keyof Amounts, options: TraceInputOptions = {}, guard: Guard = scopeGuard): TraceResult {
  const { refusals } = guard(input);
  if (refusals.length > 0) return { status: 'refused', refusals: [...refusals] };
  const tracer = tracerForTaxInput(engine, dictionary, input);
  return { status: 'ok', trace: tracer.tree(AMOUNT_FACTS[field], options.depth ?? 3) };
}

/** A Tracer over the graph the adapter builds for this TaxInput, with each job tied to its W-2. */
export function tracerForTaxInput(engine: Engine, dictionary: DictionaryGraph, input: TaxInput): Tracer {
  const { graph, jobIds } = graphForTaxInput(engine, input);
  const w2ByJob = new Map(input.w2s.map((w2, index) => {
    const job = jobIds[w2.id];
    if (job === undefined) throw new TraceError(`/w2s/${index}`, 'has no job in the graph');
    return [job.toLowerCase(), index];
  }));
  return new Tracer(graph, dictionary, w2ByJob);
}
