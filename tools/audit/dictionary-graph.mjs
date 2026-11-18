// Dependency graph of the IRS fact dictionary, read by default from the unmodified upstream merge
// packages/engine/dist/dictionary.upstream.xml (T-ENG-04 audits the IRS rules; D-99). Reads the
// XML as data; executes nothing from it.
//
// The reader itself lives in packages/engine/src/dictionary-graph.ts since T-ENG-08, because the
// trace runs it in the Worker; this module re-exports it and adds what reads files. The path
// rules it follows are written at the top of that file.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildGraph } from '../../packages/engine/src/dictionary-graph.ts';

export {
  abstractPath, buildGraph, closure, dependents, formula, parseXml, readFacts, resolvePath,
} from '../../packages/engine/src/dictionary-graph.ts';

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const dictionaryPath = join(repoRoot, 'packages/engine/dist/dictionary.upstream.xml');

export function loadGraph(path = dictionaryPath) {
  return buildGraph(readFileSync(path, 'utf8'));
}
