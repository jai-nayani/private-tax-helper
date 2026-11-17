// Explicit maintenance command; ordinary tests never rewrite this snapshot.
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadEngine } from '../src/load.ts';
import { captureCases, snapshotLabel, snapshotUrl } from '../tests/cases.mjs';
import { readDictionary } from './read-dictionary.mjs';

const engine = loadEngine(readDictionary());
mkdirSync(new URL('../tests/fixtures/', import.meta.url), { recursive: true });
writeFileSync(snapshotUrl, JSON.stringify({ label: snapshotLabel, cases: captureCases(engine) }, null, 2) + '\n');
console.log(snapshotLabel);
