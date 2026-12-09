// T-MOB-05b (D-120 i): builds the measurement set the app reads on the owner's iPhone: the 30
// explanation sheets with their user messages, the prompts, and the 46 synthetic documents with the
// form each page is read as. Deterministic: the same bytes on every run, with no time or machine
// data in them. The set is written as tools/g-rt/set.json, with the documents copied beside it under
// tools/g-rt/documents. `corepack pnpm ios:web:g-rt` puts it in the app's web folder (Debug only).
//   node tools/g-rt/build.mjs <outDir>
// Needs packages/engine/dist (corepack pnpm build:dictionary). Synthetic only. Not reviewed or
// endorsed by the IRS.
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { READ_BOXES } from './boxes.mjs';
import { explainHouseholds, SEED } from './households.mjs';
import { explainSheet, renderSheet } from './explain-sheet.mjs';
import { EXPLAIN_MAX_TOKENS, EXPLAIN_SYSTEM, IMAGE_MAX_SIDE, PROMPT_VERSION, READ_MAX_TOKENS, READ_SYSTEM, TEXT_LAYOUT, readUserTemplate } from './prompts.mjs';

export const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
export const documentsDir = join(repoRoot, 'tests/documents/dev');
export const SET_FILE = 'set.json';

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** The manifest of the synthetic documents: their ground truth and where each value is on the page. */
export function loadManifest() {
  return JSON.parse(readFileSync(join(documentsDir, 'manifest.json'), 'utf8'));
}

/**
 * Each document with the form each of its pages is read as. A PDF page is read as the form whose
 * regions are on that page; a picture is read as the form of the PDF it was made from.
 */
function documentEntries(manifest) {
  const byId = new Map(manifest.documents.map((doc) => [doc.id, doc]));
  return manifest.documents.map((doc) => {
    let pages;
    if (doc.kind === 'pdf') {
      pages = Array.from({ length: doc.pages }, (_, index) => {
        const page = index + 1;
        const forms = doc.forms
          .filter((form) => Object.values(form.regions).some((places) => places.some((place) => place.page === page)))
          .map((form) => form.form);
        if (forms.length !== 1) throw new Error(`PAGE_FORM: ${doc.id} page ${page} has ${forms.length} forms`);
        return { page, form: forms[0] };
      });
    } else {
      const source = byId.get(doc.source);
      if (source === undefined || source.kind !== 'pdf' || source.forms.length !== 1) throw new Error(`PICTURE_SOURCE: ${doc.id}`);
      pages = [{ page: 1, form: source.forms[0].form }];
    }
    return { id: doc.id, kind: doc.kind, file: `documents/${doc.file}`, sha256: doc.sha256, pages };
  });
}

/** The whole set as an object, in the order its JSON is written. */
export function setObject() {
  const manifest = loadManifest();
  const items = explainHouseholds().map(({ id, input, amounts }) => {
    const sheet = explainSheet(id, input, amounts);
    return { id, user: renderSheet(sheet), sheet };
  });
  return {
    schemaVersion: 1,
    promptVersion: PROMPT_VERSION,
    seed: SEED,
    explain: { system: EXPLAIN_SYSTEM, maxTokens: EXPLAIN_MAX_TOKENS, items },
    read: {
      system: READ_SYSTEM,
      maxTokens: READ_MAX_TOKENS,
      imageMaxSide: IMAGE_MAX_SIDE,
      textLayout: TEXT_LAYOUT,
      forms: Object.fromEntries(Object.keys(READ_BOXES).map((form) => [form, { userTemplate: readUserTemplate(form) }])),
      documents: documentEntries(manifest),
    },
  };
}

/** The set's JSON text: two-space indent and a final newline, so that the same set gives the same bytes. */
export function setJson() {
  return `${JSON.stringify(setObject(), null, 2)}\n`;
}

/**
 * Writes outDir/tools/g-rt/set.json and copies every document of the manifest beside it, under
 * tools/g-rt/documents. A copied document whose SHA-256 is not the manifest's is an error.
 */
export function buildSet(outDir) {
  const text = setJson();
  const setDir = join(outDir, 'tools/g-rt');
  mkdirSync(setDir, { recursive: true });
  writeFileSync(join(setDir, SET_FILE), text);
  for (const doc of loadManifest().documents) {
    const source = join(documentsDir, doc.file);
    const target = join(setDir, 'documents', doc.file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source, target);
    if (sha256(readFileSync(target)) !== doc.sha256) throw new Error(`DOCUMENT_CHANGED: ${doc.file}`);
  }
  return { setPath: join(setDir, SET_FILE), text };
}

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const outDir = process.argv[2];
  if (outDir === undefined) {
    process.stderr.write('USAGE: node tools/g-rt/build.mjs <outDir>\n');
    process.exitCode = 2;
  } else {
    const { setPath } = buildSet(resolve(outDir));
    process.stdout.write(`Wrote ${setPath}\n`);
  }
}
