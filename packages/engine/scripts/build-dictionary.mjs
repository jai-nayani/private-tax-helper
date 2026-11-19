import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkVendor, engineRoot, sha256, upstreamCommit, vendorRoot } from './check-vendor.mjs';

export const patchListPath = join(engineRoot, 'rules-patches.json');
export const overlayDir = join(engineRoot, 'rules-overlay');

/** The upstream merge, exactly as the IRS build and the spike merge it (no rule text changed). */
export function mergeUpstream(vendorDir = vendorRoot) {
  const factsDir = join(vendorDir, 'facts');
  const modules = readdirSync(factsDir).filter((name) => name.endsWith('.xml')).sort();
  const parts = modules.map((name) => {
    const text = readFileSync(join(factsDir, name), 'utf8');
    const match = text.match(/<Facts>([\s\S]*)<\/Facts>/);
    if (!match) throw new Error(`No <Facts> block in ${name}`);
    return `<!-- module: ${name} -->\n${match[1]}`;
  });
  return { modules, xml: `<FactDictionaryModule><Facts>\n${parts.join('\n')}\n</Facts></FactDictionaryModule>\n` };
}

const REQUIRED_TEXT = ['id', 'card', 'path', 'module', 'upstreamFactSha256', 'replacement', 'change', 'reason'];

/** The one <Fact> held by a replacement module; it must have the patch's path. */
export function replacementFact(moduleText, patch) {
  const match = moduleText.match(/<Facts>([\s\S]*)<\/Facts>/);
  if (!match) throw new Error(`${patch.id}: no <Facts> block in ${patch.replacement}`);
  const body = match[1].trim();
  const facts = body.match(/<Fact[\s>]/g) ?? [];
  if (facts.length !== 1 || !body.startsWith(`<Fact path="${patch.path}">`) || !body.endsWith('</Fact>')) {
    throw new Error(`${patch.id}: ${patch.replacement} must hold exactly one fact, ${patch.path}`);
  }
  return body;
}

/** Read rules-patches.json and each replacement module. Every field is required. */
export function loadPatches(listPath = patchListPath) {
  const list = JSON.parse(readFileSync(listPath, 'utf8'));
  if (!Array.isArray(list.patches)) throw new Error(`${listPath}: "patches" must be a list`);
  return list.patches.map((entry, index) => {
    for (const key of REQUIRED_TEXT) {
      if (typeof entry[key] !== 'string' || entry[key].trim() === '') throw new Error(`Patch ${entry.id ?? index}: "${key}" is missing`);
    }
    for (const key of ['citations', 'tests', 'fixtures']) {
      if (!Array.isArray(entry[key]) || entry[key].length === 0 || entry[key].some((v) => typeof v !== 'string' || v === '')) {
        throw new Error(`Patch ${entry.id}: "${key}" must be a list of text`);
      }
    }
    if (!/^[a-f0-9]{64}$/.test(entry.upstreamFactSha256)) throw new Error(`Patch ${entry.id}: bad upstreamFactSha256`);
    if ('irsScenariosUseUpstream' in entry && (typeof entry.irsScenariosUseUpstream !== 'string' || entry.irsScenariosUseUpstream.trim() === '')) {
      throw new Error(`Patch ${entry.id}: "irsScenariosUseUpstream" must give the reason`);
    }
    const text = readFileSync(join(dirname(listPath), entry.replacement), 'utf8');
    return { ...entry, fact: replacementFact(text, entry) };
  });
}

/**
 * The dictionary the IRS scenarios run on (test:irs, D-99, D-116): the shipped one, except that a
 * patch marked irsScenariosUseUpstream keeps the upstream fact, because the scenarios have no data
 * for what the patch reads. Built from the upstream merge, so it never drifts from the shipped one.
 */
export function scenarioDictionary(upstreamXml, patches = loadPatches(), overlays = loadOverlays()) {
  return appendOverlays(applyPatches(upstreamXml, patches.filter((p) => p.irsScenariosUseUpstream === undefined)).xml, overlays);
}

/** The module comment a position in the merged text falls under. */
function moduleAt(xml, position) {
  const comments = [...xml.slice(0, position).matchAll(/<!-- module: (\S+\.xml) -->/g)];
  return comments.length === 0 ? null : comments[comments.length - 1][1];
}

/**
 * Swap each patched fact in the upstream merge. Stops on anything unexpected: a second patch
 * for one path, a missing or duplicated upstream fact, a fact in another module, or upstream
 * text that no longer hashes to the recorded value (a new upstream release).
 */
export function applyPatches(upstreamXml, patches) {
  let xml = upstreamXml;
  const applied = [];
  const seen = new Set();
  for (const patch of patches) {
    if (seen.has(patch.path)) throw new Error(`${patch.id}: a second patch for ${patch.path}`);
    seen.add(patch.path);
    const open = `<Fact path="${patch.path}">`;
    const start = xml.indexOf(open);
    if (start < 0) throw new Error(`${patch.id}: no upstream fact ${patch.path}`);
    if (xml.indexOf(open, start + open.length) >= 0) throw new Error(`${patch.id}: more than one fact ${patch.path}`);
    const end = xml.indexOf('</Fact>', start) + '</Fact>'.length;
    const upstreamText = xml.slice(start, end);
    const module = moduleAt(xml, start);
    if (module !== patch.module) throw new Error(`${patch.id}: ${patch.path} is in ${module}, not ${patch.module}`);
    if (sha256(upstreamText) !== patch.upstreamFactSha256) {
      throw new Error(`${patch.id}: upstream ${patch.path} has changed; review the patch against the new text`);
    }
    const inserted = `<!-- patch ${patch.id} (${patch.card}): replaces upstream ${patch.path}; see rules-patches.json -->\n    ${patch.fact}`;
    xml = xml.slice(0, start) + inserted + xml.slice(end);
    applied.push({ patch, upstreamText, inserted });
  }
  return { xml, applied };
}

const CLOSING = '\n</Facts></FactDictionaryModule>\n';

/** Overlay modules (D-51), sorted by file name: the text inside <Facts> and the fact paths. */
export function loadOverlays(dir = overlayDir) {
  return readdirSync(dir).filter((name) => name.endsWith('.xml')).sort().map((name) => {
    const text = readFileSync(join(dir, name), 'utf8');
    const match = text.match(/<Facts>([\s\S]*)<\/Facts>/);
    if (!match) throw new Error(`Overlay ${name}: no <Facts> block`);
    const paths = [...match[1].matchAll(/<Fact path="([^"]+)">/g)].map((m) => m[1]);
    if (paths.length === 0) throw new Error(`Overlay ${name}: no facts`);
    return { name, sha256: sha256(text), body: match[1], paths };
  });
}

/**
 * Append each overlay module after the patched merge, under its own module comment. An overlay
 * fact may not reuse a path already in the dictionary: replacing a fact is a patch (D-99).
 */
export function appendOverlays(xml, overlays) {
  if (!xml.endsWith(CLOSING)) throw new Error('The merged dictionary does not end as the build writes it');
  const seen = new Set([...xml.matchAll(/<Fact path="([^"]+)">/g)].map((m) => m[1]));
  for (const overlay of overlays) {
    for (const path of overlay.paths) {
      if (seen.has(path)) throw new Error(`Overlay ${overlay.name}: ${path} is already defined; replacing a fact is a patch`);
      seen.add(path);
    }
  }
  const parts = overlays.map((o) => `\n<!-- module: overlay/${o.name} -->\n${o.body}`);
  return `${xml.slice(0, -CLOSING.length)}${parts.join('')}${CLOSING}`;
}

export function buildDictionary({ vendorDir = vendorRoot, outputDir = join(engineRoot, 'dist'), patchList = patchListPath, overlays = overlayDir } = {}) {
  checkVendor(vendorDir);
  const upstream = mergeUpstream(vendorDir);
  const patches = loadPatches(patchList);
  const overlayModules = loadOverlays(overlays);
  const xml = appendOverlays(applyPatches(upstream.xml, patches).xml, overlayModules);
  const metadata = {
    upstreamCommit,
    sha256: sha256(xml),
    upstreamSha256: sha256(upstream.xml),
    modules: upstream.modules,
    patches: patches.map((p) => ({
      id: p.id, card: p.card, path: p.path, module: p.module,
      upstreamFactSha256: p.upstreamFactSha256, replacementSha256: sha256(p.fact), citations: p.citations,
    })),
    overlays: overlayModules.map((o) => ({ module: `overlay/${o.name}`, sha256: o.sha256, facts: o.paths })),
  };
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'dictionary.upstream.xml'), upstream.xml);
  writeFileSync(join(outputDir, 'dictionary.xml'), xml);
  writeFileSync(join(outputDir, 'dictionary.meta.json'), JSON.stringify(metadata, null, 2) + '\n');
  return metadata;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const metadata = buildDictionary();
  console.log(`Built ${metadata.modules.length} modules, ${metadata.patches.length} patch(es) and ${metadata.overlays.length} overlay module(s); upstream SHA-256 ${metadata.upstreamSha256}; shipped SHA-256 ${metadata.sha256}`);
}
