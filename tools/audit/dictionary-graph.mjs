// Dependency graph of the IRS fact dictionary, read by default from the unmodified upstream merge
// packages/engine/dist/dictionary.upstream.xml (T-ENG-04 audits the IRS rules; D-99). Node
// built-ins only. Reads the XML as data; executes nothing from it.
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
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const dictionaryPath = join(repoRoot, 'packages/engine/dist/dictionary.upstream.xml');

const ENTITIES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const decode = (text) => text.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, (_, name) => {
  if (name[0] !== '#') return ENTITIES[name];
  return String.fromCodePoint(name[1] === 'x' ? Number.parseInt(name.slice(2), 16) : Number.parseInt(name.slice(1), 10));
});

/**
 * Minimal XML reader for the dictionary: elements, double- or single-quoted attributes, text,
 * comments. Throws on anything else (processing instructions, CDATA, DOCTYPE, mismatched tags).
 * Each element is { tag, attrs, children, text, line }; comments are { comment, line }.
 */
export function parseXml(xml) {
  const root = { tag: '#document', attrs: {}, children: [], text: '', line: 1 };
  const stack = [root];
  let index = 0;
  let line = 1;
  const advance = (to) => {
    for (let i = index; i < to; i += 1) if (xml.charCodeAt(i) === 10) line += 1;
    index = to;
  };
  while (index < xml.length) {
    const lt = xml.indexOf('<', index);
    const textEnd = lt === -1 ? xml.length : lt;
    if (textEnd > index) {
      const text = xml.slice(index, textEnd);
      if (text.trim() !== '') stack.at(-1).text += decode(text);
      advance(textEnd);
      continue;
    }
    if (xml.startsWith('<!--', index)) {
      const end = xml.indexOf('-->', index);
      if (end === -1) throw new Error(`Unterminated comment at line ${line}`);
      stack.at(-1).children.push({ comment: xml.slice(index + 4, end).trim(), line });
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
      if (open.tag !== tag) throw new Error(`Closing </${tag}> does not match <${open.tag}> (line ${startLine})`);
      advance(gt + 1);
      continue;
    }
    const selfClosing = raw.endsWith('/');
    const body = selfClosing ? raw.slice(0, -1) : raw;
    const nameMatch = /^([A-Za-z_][\w.-]*)/.exec(body);
    if (!nameMatch) throw new Error(`Bad tag at line ${startLine}`);
    const attrs = {};
    const rest = body.slice(nameMatch[0].length);
    const attrPattern = /\s+([A-Za-z_][\w.-]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
    let consumed = 0;
    for (let match = attrPattern.exec(rest); match !== null; match = attrPattern.exec(rest)) {
      if (match.index !== consumed) throw new Error(`Bad attribute syntax at line ${startLine}`);
      attrs[match[1]] = decode(match[3] ?? match[4]);
      consumed = attrPattern.lastIndex;
    }
    if (rest.slice(consumed).trim() !== '') throw new Error(`Bad attribute syntax at line ${startLine}`);
    const element = { tag: nameMatch[1], attrs, children: [], text: '', line: startLine };
    stack.at(-1).children.push(element);
    if (!selfClosing) stack.push(element);
    advance(gt + 1);
  }
  if (stack.length !== 1) throw new Error(`Unclosed <${stack.at(-1).tag}>`);
  return root;
}

const elements = (node) => node.children.filter((child) => child.tag !== undefined);
const child = (node, tag) => elements(node).find((c) => c.tag === tag);
function* walk(node) {
  yield node;
  for (const c of elements(node)) yield* walk(c);
}
const squash = (text) => text.replace(/\s+/g, ' ').trim();

/** Join a relative path onto a directory path. */
export function resolvePath(base, rel) {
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
export const abstractPath = (path) => path.replace(/\/#[^/]+/g, '/*');

/**
 * Read every <Fact> with its module, kind, type, tax-year tag, description and raw references.
 * A raw reference is { path, line, inFilter } with the path already made absolute.
 */
export function readFacts(xml) {
  const doc = parseXml(xml);
  const module = child(doc, 'FactDictionaryModule');
  const factsNode = module && child(module, 'Facts');
  if (!factsNode) throw new Error('No <FactDictionaryModule><Facts> in the dictionary');
  const facts = new Map();
  let currentModule = null;
  for (const node of factsNode.children) {
    if (node.comment !== undefined) {
      const match = /^module: (\S+\.xml)$/.exec(node.comment);
      if (match) currentModule = match[1];
      continue;
    }
    if (node.tag !== 'Fact') throw new Error(`Unexpected <${node.tag}> at line ${node.line}`);
    if (currentModule === null) throw new Error(`Fact before any module comment at line ${node.line}`);
    const path = node.attrs.path;
    if (facts.has(path)) throw new Error(`Duplicate fact ${path}`);
    const writable = child(node, 'Writable');
    const derived = child(node, 'Derived');
    if ((writable === undefined) === (derived === undefined)) throw new Error(`Fact ${path} must be writable or derived`);
    const typeNode = writable && elements(writable).find((c) => c.tag !== 'Limit');
    const refs = [];
    collectRefs(node, path, false, refs);
    const usesToday = [...walk(node)].some((n) => n.tag === 'Today');
    const top = derived && elements(derived).length === 1 ? elements(derived)[0] : null;
    const filterRoot = top?.tag === 'Filter' ? top.attrs.path : null;
    // <IndexOf><Collection>…</Collection><Index>…</Index></IndexOf> names one item of a collection.
    let itemOf = null;
    if (top?.tag === 'IndexOf') {
      const source = child(top, 'Collection') && elements(child(top, 'Collection'))[0];
      itemOf = source?.tag === 'Filter' ? source.attrs.path : source?.tag === 'Dependency' ? source.attrs.path : null;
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

function collectRefs(node, base, inFilter, refs) {
  for (const c of elements(node)) {
    if (c.tag === 'Dependency') {
      // Upstream writes one path with a trailing space ("mostRecentPayPeriodBonusAmount ").
      // We trim it so the edge is kept, and record the quirk instead of hiding it.
      const written = c.attrs.path;
      const trimmed = written.trim();
      refs.push({ path: resolvePath(base, trimmed), line: c.line, inFilter, ...(trimmed === written ? {} : { written }) });
    }
    if (c.attrs.optionsPath) refs.push({ path: c.attrs.optionsPath, line: c.line, inFilter: false });
    if (c.tag === 'Filter') {
      refs.push({ path: c.attrs.path, line: c.line, inFilter: false });
      collectRefs(c, `${c.attrs.path}/*`, true, refs);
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
export function buildGraph(xml) {
  const facts = readFacts(xml);
  const aliases = new Map();
  for (const fact of facts.values()) if (fact.filterOf) aliases.set(fact.path, fact.filterOf);
  const baseCollection = (collection) => {
    let current = collection;
    const seen = new Set();
    while (aliases.has(current)) {
      if (seen.has(current)) throw new Error(`Filter cycle at ${current}`);
      seen.add(current);
      current = aliases.get(current);
    }
    return current;
  };

  const resolveRef = (raw) => {
    const path = abstractPath(raw);
    if (facts.has(path)) return [path];
    for (const part of DAY_PARTS) {
      if (path.endsWith(part) && facts.has(path.slice(0, -part.length))) return [path.slice(0, -part.length)];
    }
    // "/collection/*" is the item itself: depend on the collection fact.
    const item = /^(\/[^/*]+)\/\*$/.exec(path);
    if (item && facts.has(item[1])) return [item[1]];
    // "/view/*/member" on a filtered view: the view's membership plus the base collection's member.
    const member = /^(\/[^/*]+)\/\*\/(.+)$/.exec(path);
    if (member && aliases.has(member[1])) {
      const target = resolveRef(`${baseCollection(member[1])}/*/${member[2]}`);
      return target === null ? null : [member[1], ...target];
    }
    // "/item/member" on an IndexOf fact: the item reference plus the base collection's member.
    const field = /^(\/[^/*]+)\/([^*].*)$/.exec(path);
    if (field && facts.get(field[1])?.itemOf) {
      const target = resolveRef(`${baseCollection(facts.get(field[1]).itemOf)}/*/${field[2]}`);
      return target === null ? null : [field[1], ...target];
    }
    return null;
  };

  const unresolved = [];
  const quirks = [];
  for (const fact of facts.values()) {
    const deps = new Set();
    for (const ref of fact.refs) {
      if (ref.written !== undefined) quirks.push({ fact: fact.path, line: ref.line, written: ref.written, read: ref.path });
      const targets = resolveRef(ref.path);
      if (targets === null) unresolved.push({ fact: fact.path, ref: ref.path, line: ref.line });
      else for (const target of targets) if (target !== fact.path) deps.add(target);
    }
    fact.deps = [...deps].sort();
    // A collection member exists only for the collection's items: /jobs/*/x belongs to /jobs.
    // Kept apart from the written dependencies; closure() follows both.
    const owner = /^(\/[^/*]+)\/\*\//.exec(fact.path);
    fact.owner = owner && facts.has(owner[1]) ? owner[1] : null;
    fact.edges = fact.owner && !deps.has(fact.owner) ? [...fact.deps, fact.owner].sort() : fact.deps;
  }
  if (unresolved.length > 0) {
    const sample = unresolved.slice(0, 10).map((u) => `${u.fact} -> ${u.ref} (line ${u.line})`).join('\n');
    throw new Error(`${unresolved.length} unresolved dependency paths:\n${sample}`);
  }
  return { facts, aliases, quirks };
}

export function loadGraph(path = dictionaryPath) {
  return buildGraph(readFileSync(path, 'utf8'));
}

const LEAF_VALUES = new Set(['Dollar', 'Int', 'Rational', 'Decimal', 'Day', 'Days', 'String', 'Enum', 'Boolean']);

/**
 * One-line rendering of a fact's definition for review, e.g.
 * Switch(When(Equal(/filingStatus, Enum(single))) Then(Dollar(16100)), …).
 * Dependency paths are shown resolved; relative paths inside a Filter are shown as written.
 */
export function formula(fact) {
  const render = (node, base) => {
    const kids = elements(node);
    if (node.tag === 'Dependency') return resolvePath(base, node.attrs.path.trim());
    if (node.tag === 'True' || node.tag === 'False') return node.tag.toLowerCase();
    if (LEAF_VALUES.has(node.tag) && kids.length === 0) return `${node.tag}(${squash(node.text)})`;
    if (node.tag === 'Filter') return `Filter[${node.attrs.path}](${kids.map((k) => render(k, `${node.attrs.path}/*`)).join(', ')})`;
    if (['Left', 'Right', 'Minuend', 'Subtrahends', 'Dividend', 'Divisors', 'Then', 'When', 'Index', 'Collection', 'Condition', 'Default', 'Multiplicand', 'Rate'].includes(node.tag) && kids.length === 1) {
      return render(kids[0], base);
    }
    const attrs = Object.entries(node.attrs).map(([k, v]) => `${k}=${v}`).join(' ');
    return `${node.tag}${attrs ? `[${attrs}]` : ''}(${kids.map((k) => render(k, base)).join(', ')})`;
  };
  const parts = [];
  for (const section of ['Writable', 'Derived', 'Placeholder', 'Override']) {
    const node = child(fact.node, section);
    if (node) parts.push(`${section}: ${elements(node).map((k) => render(k, fact.path)).join(', ')}`);
  }
  return parts.join(' | ');
}

/** Every fact the roots depend on, directly or indirectly, including the roots. */
export function closure(graph, roots) {
  const seen = new Set();
  const stack = [...roots];
  while (stack.length > 0) {
    const path = stack.pop();
    if (seen.has(path)) continue;
    const fact = graph.facts.get(path);
    if (!fact) throw new Error(`Unknown fact ${path}`);
    seen.add(path);
    stack.push(...fact.edges);
  }
  return seen;
}

/** Facts in `within` that depend, directly or indirectly, on any fact in `sources`. */
export function dependents(graph, sources, within) {
  const reverse = new Map();
  for (const path of within) {
    for (const dep of graph.facts.get(path).edges) {
      if (!within.has(dep)) continue;
      if (!reverse.has(dep)) reverse.set(dep, []);
      reverse.get(dep).push(path);
    }
  }
  const seen = new Set();
  const stack = [...sources].filter((p) => within.has(p));
  while (stack.length > 0) {
    const path = stack.pop();
    if (seen.has(path)) continue;
    seen.add(path);
    stack.push(...(reverse.get(path) ?? []));
  }
  return seen;
}
