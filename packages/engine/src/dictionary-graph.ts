// Dependency graph of an IRS fact dictionary, from its XML text. No Node built-ins, so it runs in
// the Worker as well as in Node (T-ENG-08). tools/audit/dictionary-graph.mjs re-exports it and
// adds the file reading the audits use. Reads the XML as data; executes nothing from it.
//
// Our own reading of the Fact Graph path rules (IRS fact-graph spec, vendored in docs/SPIKE):
// - An absolute path starts with "/". A relative path is resolved against the fact's own path
//   taken as a directory, so "../income" in /jobs/*/tax means /jobs/*/income, and ".." alone
//   means the collection item /jobs/*.
// - Inside <Filter path="/jobs">, relative paths name members of each item: "isInFuture" means
//   /jobs/*/isInFuture.
// - A fact whose definition is <Filter path="P"> is a filtered view of collection P. Its items
//   are P's items, so "/jobsAssignedToSelf/*/income" reads /jobs/*/income (plus the view itself).
// - Day facts expose /day, /month, /year and /ordinal; a dependency on one is a dependency on
//   the Day fact.
// - optionsPath="/x" on an Enum makes the fact depend on the options fact /x.
// Any dependency that does not resolve to a declared fact is an error, never skipped.

export interface XmlElement {
  tag: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
  line: number;
}
export interface XmlComment {
  comment: string;
  line: number;
}
export type XmlNode = XmlElement | XmlComment;

export interface FactReference {
  path: string;
  line: number;
  inFilter: boolean;
  /** The path as upstream wrote it, when trimming changed it. */
  written?: string;
}

export interface DictionaryFact {
  path: string;
  module: string;
  line: number;
  kind: 'writable' | 'derived';
  writableType: string;
  taxYear: string;
  name: string;
  description: string;
  hasPlaceholder: boolean;
  hasOverride: boolean;
  usesToday: boolean;
  filterOf: string | null;
  itemOf: string | null;
  refs: FactReference[];
  node: XmlElement;
  /** Declared facts this one depends on (set by buildGraph). */
  deps: string[];
  /** The collection a member fact belongs to: /jobs for /jobs/*\/x (set by buildGraph). */
  owner: string | null;
  /** deps plus owner (set by buildGraph). */
  edges: string[];
}

export interface DictionaryGraph {
  facts: Map<string, DictionaryFact>;
  /** Filtered view to the collection it filters. */
  aliases: Map<string, string>;
  quirks: { fact: string; line: number; written: string; read: string }[];
}

const ENTITIES: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const decode = (text: string): string => text.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, (_, name: string) => {
  if (name[0] !== '#') return ENTITIES[name] ?? '';
  return String.fromCodePoint(name[1] === 'x' ? Number.parseInt(name.slice(2), 16) : Number.parseInt(name.slice(1), 10));
});

export const isElement = (node: XmlNode): node is XmlElement => 'tag' in node;

/**
 * Minimal XML reader for the dictionary: elements, double- or single-quoted attributes, text,
 * comments. Throws on anything else (processing instructions, CDATA, DOCTYPE, mismatched tags).
 */
export function parseXml(xml: string): XmlElement {
  const root: XmlElement = { tag: '#document', attrs: {}, children: [], text: '', line: 1 };
  const stack: XmlElement[] = [root];
  const top = (): XmlElement => {
    const element = stack[stack.length - 1];
    if (element === undefined) throw new Error('XML stack is empty');
    return element;
  };
  let index = 0;
  let line = 1;
  const advance = (to: number): void => {
    for (let i = index; i < to; i += 1) if (xml.charCodeAt(i) === 10) line += 1;
    index = to;
  };
  while (index < xml.length) {
    const lt = xml.indexOf('<', index);
    const textEnd = lt === -1 ? xml.length : lt;
    if (textEnd > index) {
      const text = xml.slice(index, textEnd);
      if (text.trim() !== '') top().text += decode(text);
      advance(textEnd);
      continue;
    }
    if (xml.startsWith('<!--', index)) {
      const end = xml.indexOf('-->', index);
      if (end === -1) throw new Error(`Unterminated comment at line ${line}`);
      top().children.push({ comment: xml.slice(index + 4, end).trim(), line });
      advance(end + 3);
      continue;
    }
    if (xml.startsWith('<?', index) || xml.startsWith('<!', index)) {
      throw new Error(`Unsupported XML construct at line ${line}`);
    }
    const gt = xml.indexOf('>', index);
    if (gt === -1) throw new Error(`Unterminated tag at line ${line}`);
    const raw = xml.slice(index + 1, gt);
    const startLine = line;
    if (raw.startsWith('/')) {
      const tag = raw.slice(1).trim();
      const open = stack.pop();
      if (open === undefined || open.tag !== tag) throw new Error(`Closing </${tag}> does not match <${open?.tag ?? ''}> (line ${startLine})`);
      advance(gt + 1);
      continue;
    }
    const selfClosing = raw.endsWith('/');
    const body = selfClosing ? raw.slice(0, -1) : raw;
    const nameMatch = /^([A-Za-z_][\w.-]*)/.exec(body);
    if (!nameMatch || nameMatch[1] === undefined) throw new Error(`Bad tag at line ${startLine}`);
    const attrs: Record<string, string> = {};
    const rest = body.slice(nameMatch[0].length);
    const attrPattern = /\s+([A-Za-z_][\w.-]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
    let consumed = 0;
    for (let match = attrPattern.exec(rest); match !== null; match = attrPattern.exec(rest)) {
      if (match.index !== consumed || match[1] === undefined) throw new Error(`Bad attribute syntax at line ${startLine}`);
      attrs[match[1]] = decode(match[3] ?? match[4] ?? '');
      consumed = attrPattern.lastIndex;
    }
    if (rest.slice(consumed).trim() !== '') throw new Error(`Bad attribute syntax at line ${startLine}`);
    const element: XmlElement = { tag: nameMatch[1], attrs, children: [], text: '', line: startLine };
    top().children.push(element);
    if (!selfClosing) stack.push(element);
    advance(gt + 1);
  }
  if (stack.length !== 1) throw new Error(`Unclosed <${top().tag}>`);
  return root;
}

export const elements = (node: XmlElement): XmlElement[] => node.children.filter(isElement);
export const child = (node: XmlElement, tag: string): XmlElement | undefined => elements(node).find((c) => c.tag === tag);
function* walk(node: XmlElement): Generator<XmlElement> {
  yield node;
  for (const c of elements(node)) yield* walk(c);
}
export const squash = (text: string): string => text.replace(/\s+/g, ' ').trim();

/** Join a relative path onto a directory path. */
export function resolvePath(base: string, rel: string): string {
  if (rel.startsWith('/')) return rel;
  const parts = base.split('/').filter(Boolean);
  for (const segment of rel.split('/')) {
    if (segment === '..') {
      if (parts.length === 0) throw new Error(`Path ${rel} climbs above the root from ${base}`);
      parts.pop();
    } else if (segment !== '.' && segment !== '') {
      parts.push(segment);
    }
  }
  return `/${parts.join('/')}`;
}

/** Collection item references ("/jobs/#uuid/x") use "*" in declarations. */
export const abstractPath = (path: string): string => path.replace(/\/#[^/]+/g, '/*');

type DeclaredFact = Omit<DictionaryFact, 'deps' | 'owner' | 'edges'> & Partial<Pick<DictionaryFact, 'deps' | 'owner' | 'edges'>>;

/**
 * Read every <Fact> with its module, kind, type, tax-year tag, description and raw references.
 * A raw reference is { path, line, inFilter } with the path already made absolute.
 */
export function readFacts(xml: string): Map<string, DeclaredFact> {
  const doc = parseXml(xml);
  const module = child(doc, 'FactDictionaryModule');
  const factsNode = module && child(module, 'Facts');
  if (!factsNode) throw new Error('No <FactDictionaryModule><Facts> in the dictionary');
  const facts = new Map<string, DeclaredFact>();
  let currentModule: string | null = null;
  for (const node of factsNode.children) {
    if (!isElement(node)) {
      const match = /^module: (\S+\.xml)$/.exec(node.comment);
      if (match && match[1] !== undefined) currentModule = match[1];
      continue;
    }
    if (node.tag !== 'Fact') throw new Error(`Unexpected <${node.tag}> at line ${node.line}`);
    if (currentModule === null) throw new Error(`Fact before any module comment at line ${node.line}`);
    const path = node.attrs.path;
    if (path === undefined) throw new Error(`Fact without a path at line ${node.line}`);
    if (facts.has(path)) throw new Error(`Duplicate fact ${path}`);
    const writable = child(node, 'Writable');
    const derived = child(node, 'Derived');
    if ((writable === undefined) === (derived === undefined)) throw new Error(`Fact ${path} must be writable or derived`);
    const typeNode = writable && elements(writable).find((c) => c.tag !== 'Limit');
    const refs: FactReference[] = [];
    collectRefs(node, path, false, refs);
    const usesToday = [...walk(node)].some((n) => n.tag === 'Today');
    const topNodes = derived ? elements(derived) : [];
    const top = topNodes.length === 1 ? topNodes[0] : undefined;
    const filterRoot = top?.tag === 'Filter' ? (top.attrs.path ?? null) : null;
    // <IndexOf><Collection>…</Collection><Index>…</Index></IndexOf> names one item of a collection.
    let itemOf: string | null = null;
    if (top?.tag === 'IndexOf') {
      const collection = child(top, 'Collection');
      const source = collection && elements(collection)[0];
      itemOf = source?.tag === 'Filter' || source?.tag === 'Dependency' ? (source.attrs.path ?? null) : null;
      if (itemOf === null) throw new Error(`Cannot read the collection of IndexOf in ${path}`);
    }
    facts.set(path, {
      path,
      module: currentModule,
      line: node.line,
      kind: writable ? 'writable' : 'derived',
      writableType: typeNode ? typeNode.tag + (typeNode.attrs.optionsPath ? `(${typeNode.attrs.optionsPath})` : '') : '',
      taxYear: squash(child(node, 'TaxYear')?.text ?? ''),
      name: squash(child(node, 'Name')?.text ?? ''),
      description: squash(child(node, 'Description')?.text ?? ''),
      hasPlaceholder: child(node, 'Placeholder') !== undefined,
      hasOverride: child(node, 'Override') !== undefined,
      usesToday,
      filterOf: filterRoot,
      itemOf,
      refs,
      node,
    });
  }
  return facts;
}

function collectRefs(node: XmlElement, base: string, inFilter: boolean, refs: FactReference[]): void {
  for (const c of elements(node)) {
    if (c.tag === 'Dependency') {
      // Upstream writes one path with a trailing space ("mostRecentPayPeriodBonusAmount ").
      // We trim it so the edge is kept, and record the quirk instead of hiding it.
      const written = c.attrs.path ?? '';
      const trimmed = written.trim();
      refs.push({ path: resolvePath(base, trimmed), line: c.line, inFilter, ...(trimmed === written ? {} : { written }) });
    }
    if (c.attrs.optionsPath) refs.push({ path: c.attrs.optionsPath, line: c.line, inFilter: false });
    if (c.tag === 'Filter') {
      const filtered = c.attrs.path ?? '';
      refs.push({ path: filtered, line: c.line, inFilter: false });
      collectRefs(c, `${filtered}/*`, true, refs);
    } else {
      collectRefs(c, base, inFilter, refs);
    }
  }
}

const DAY_PARTS = ['/day', '/month', '/year', '/ordinal'];

/**
 * Build the graph: facts plus resolved dependency edges. Each raw reference becomes one or more
 * declared fact paths. Throws if any reference cannot be resolved.
 */
export function buildGraph(xml: string): DictionaryGraph {
  const declared = readFacts(xml);
  const aliases = new Map<string, string>();
  for (const fact of declared.values()) if (fact.filterOf) aliases.set(fact.path, fact.filterOf);
  const baseCollection = (collection: string): string => {
    let current = collection;
    const seen = new Set<string>();
    for (let next = aliases.get(current); next !== undefined; next = aliases.get(current)) {
      if (seen.has(current)) throw new Error(`Filter cycle at ${current}`);
      seen.add(current);
      current = next;
    }
    return current;
  };

  const resolveRef = (raw: string): string[] | null => {
    const path = abstractPath(raw);
    if (declared.has(path)) return [path];
    for (const part of DAY_PARTS) {
      if (path.endsWith(part) && declared.has(path.slice(0, -part.length))) return [path.slice(0, -part.length)];
    }
    // "/collection/*" is the item itself: depend on the collection fact.
    const item = /^(\/[^/*]+)\/\*$/.exec(path);
    if (item?.[1] !== undefined && declared.has(item[1])) return [item[1]];
    // "/view/*/member" on a filtered view: the view's membership plus the base collection's member.
    const member = /^(\/[^/*]+)\/\*\/(.+)$/.exec(path);
    if (member?.[1] !== undefined && member[2] !== undefined && aliases.has(member[1])) {
      const target = resolveRef(`${baseCollection(member[1])}/*/${member[2]}`);
      return target === null ? null : [member[1], ...target];
    }
    // "/item/member" on an IndexOf fact: the item reference plus the base collection's member.
    const field = /^(\/[^/*]+)\/([^*].*)$/.exec(path);
    const itemOf = field?.[1] !== undefined ? declared.get(field[1])?.itemOf : undefined;
    if (field?.[1] !== undefined && field[2] !== undefined && itemOf) {
      const target = resolveRef(`${baseCollection(itemOf)}/*/${field[2]}`);
      return target === null ? null : [field[1], ...target];
    }
    return null;
  };

  const unresolved: { fact: string; ref: string; line: number }[] = [];
  const quirks: DictionaryGraph['quirks'] = [];
  const facts = new Map<string, DictionaryFact>();
  for (const fact of declared.values()) {
    const deps = new Set<string>();
    for (const ref of fact.refs) {
      if (ref.written !== undefined) quirks.push({ fact: fact.path, line: ref.line, written: ref.written, read: ref.path });
      const targets = resolveRef(ref.path);
      if (targets === null) unresolved.push({ fact: fact.path, ref: ref.path, line: ref.line });
      else for (const target of targets) if (target !== fact.path) deps.add(target);
    }
    const sortedDeps = [...deps].sort();
    // A collection member exists only for the collection's items: /jobs/*/x belongs to /jobs.
    // Kept apart from the written dependencies; closure() follows both.
    const ownerMatch = /^(\/[^/*]+)\/\*\//.exec(fact.path);
    const owner = ownerMatch?.[1] !== undefined && declared.has(ownerMatch[1]) ? ownerMatch[1] : null;
    const edges = owner && !deps.has(owner) ? [...sortedDeps, owner].sort() : sortedDeps;
    // The same object, completed, so callers that held a declared fact see the edges too.
    Object.assign(fact, { deps: sortedDeps, owner, edges });
    facts.set(fact.path, fact as DictionaryFact);
  }
  if (unresolved.length > 0) {
    const sample = unresolved.slice(0, 10).map((u) => `${u.fact} -> ${u.ref} (line ${u.line})`).join('\n');
    throw new Error(`${unresolved.length} unresolved dependency paths:\n${sample}`);
  }
  return { facts, aliases, quirks };
}

const LEAF_VALUES = new Set(['Dollar', 'Int', 'Rational', 'Decimal', 'Day', 'Days', 'String', 'Enum', 'Boolean']);
const WRAPPERS = ['Left', 'Right', 'Minuend', 'Subtrahends', 'Dividend', 'Divisors', 'Then', 'When', 'Index', 'Collection', 'Condition', 'Default', 'Multiplicand', 'Rate'];

/** True for a literal value element such as <Dollar>16100</Dollar>. */
export const isLiteral = (node: XmlElement): boolean => LEAF_VALUES.has(node.tag) && elements(node).length === 0;

/**
 * One-line rendering of a fact's definition for review, e.g.
 * Switch(When(Equal(/filingStatus, Enum(single))) Then(Dollar(16100)), …).
 * Dependency paths are shown resolved; relative paths inside a Filter are shown as written.
 */
export function formula(fact: Pick<DictionaryFact, 'path' | 'node'>): string {
  const render = (node: XmlElement, base: string): string => {
    const kids = elements(node);
    if (node.tag === 'Dependency') return resolvePath(base, (node.attrs.path ?? '').trim());
    if (node.tag === 'True' || node.tag === 'False') return node.tag.toLowerCase();
    if (isLiteral(node)) return `${node.tag}(${squash(node.text)})`;
    if (node.tag === 'Filter') return `Filter[${node.attrs.path ?? ''}](${kids.map((k) => render(k, `${node.attrs.path ?? ''}/*`)).join(', ')})`;
    const only = kids.length === 1 ? kids[0] : undefined;
    if (WRAPPERS.includes(node.tag) && only !== undefined) return render(only, base);
    const attrs = Object.entries(node.attrs).map(([k, v]) => `${k}=${v}`).join(' ');
    return `${node.tag}${attrs ? `[${attrs}]` : ''}(${kids.map((k) => render(k, base)).join(', ')})`;
  };
  const parts: string[] = [];
  for (const section of ['Writable', 'Derived', 'Placeholder', 'Override']) {
    const node = child(fact.node, section);
    if (node) parts.push(`${section}: ${elements(node).map((k) => render(k, fact.path)).join(', ')}`);
  }
  return parts.join(' | ');
}

/** Every fact the roots depend on, directly or indirectly, including the roots. */
export function closure(graph: DictionaryGraph, roots: Iterable<string>): Set<string> {
  const seen = new Set<string>();
  const stack = [...roots];
  for (let path = stack.pop(); path !== undefined; path = stack.pop()) {
    if (seen.has(path)) continue;
    const fact = graph.facts.get(path);
    if (!fact) throw new Error(`Unknown fact ${path}`);
    seen.add(path);
    stack.push(...fact.edges);
  }
  return seen;
}

/** Facts in `within` that depend, directly or indirectly, on any fact in `sources`. */
export function dependents(graph: DictionaryGraph, sources: Iterable<string>, within: Set<string>): Set<string> {
  const reverse = new Map<string, string[]>();
  for (const path of within) {
    for (const dep of graph.facts.get(path)?.edges ?? []) {
      if (!within.has(dep)) continue;
      const list = reverse.get(dep);
      if (list) list.push(path);
      else reverse.set(dep, [path]);
    }
  }
  const seen = new Set<string>();
  const stack = [...sources].filter((p) => within.has(p));
  for (let path = stack.pop(); path !== undefined; path = stack.pop()) {
    if (seen.has(path)) continue;
    seen.add(path);
    stack.push(...(reverse.get(path) ?? []));
  }
  return seen;
}
