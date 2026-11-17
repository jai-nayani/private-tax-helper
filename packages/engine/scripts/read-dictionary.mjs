// Node-only boundary: loadEngine itself never reads files or accesses the network.
import { readFileSync } from 'node:fs';
export function readDictionary() {
  return readFileSync(new URL('../dist/dictionary.xml', import.meta.url), 'utf8');
}
