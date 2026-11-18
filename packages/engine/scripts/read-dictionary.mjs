// Node-only boundary: loadEngine itself never reads files or accesses the network.
import { readFileSync } from 'node:fs';

/** The shipped dictionary: the upstream merge with every patch in rules-patches.json applied. */
export function readDictionary() {
  return readFileSync(new URL('../dist/dictionary.xml', import.meta.url), 'utf8');
}

/** The unmodified upstream merge, for comparing against the IRS rules as published. */
export function readUpstreamDictionary() {
  return readFileSync(new URL('../dist/dictionary.upstream.xml', import.meta.url), 'utf8');
}
