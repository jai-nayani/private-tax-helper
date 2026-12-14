// T-MOB-05c (D-130): derive v3 examples from synthetic printed regions and Simulator text.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HELD_OUT_LAYOUTS, TRAIN_LAYOUTS } from '../documents/split.mjs';
import { checkTrainingSize, layoutsForSplit } from '../documents/values.mjs';
import { READ_BOXES } from '../g-rt/boxes.mjs';
import { loadManifest } from '../g-rt/build.mjs';
import { READ_MAX_TOKENS, READ_SYSTEM, readUserTemplate } from '../g-rt/prompts.mjs';
import { cleanAmount, parseReading, readGuard, toCents } from '../g-rt/read-guard.mjs';
import { printed, printedPairs, truthFor } from '../g-rt/score.mjs';
import { chatPrompt } from './chat.mjs';

export function readJsonl(file) {
  const text = readFileSync(file, 'utf8').trimEnd();
  if (text === '') throw new Error(`EMPTY_JSONL: ${file}`);
  return text.split('\n').map((line) => JSON.parse(line));
}

export const pageKey = ({ document, page }) => JSON.stringify([document, page]);
export const exampleKey = (record) => JSON.stringify([record.document, record.page, record.form]);
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Join image entries to the source PDFs without including the source PDFs as training inputs. */
export function preparePages(manifest, pageText, devManifest) {
  // The draw limit applies to source documents. The heavy mix can emit two
  // pictures of one source, while the manifest counts both picture entries.
  const drawn = manifest.imageMix === 'heavy'
    ? new Set(manifest.documents.map((doc) => doc.kind === 'pdf' ? doc.id : doc.source)).size
    : manifest.count;
  checkTrainingSize(manifest.seed, drawn);
  const allowed = layoutsForSplit(manifest.split);
  if (manifest.count !== manifest.documents.length) throw new Error('TRAIN_COUNT: manifest length differs');
  const documents = [...manifest.documents, ...(manifest.sources ?? [])];
  const docs = new Map(documents.map((doc) => [doc.id, doc]));
  if (docs.size !== documents.length) throw new Error('TRAIN_DUPLICATE_DOCUMENT');
  const hashes = new Set(devManifest.documents.map((doc) => doc.sha256));
  for (const doc of documents) {
    if (!/^[a-f0-9]{64}$/.test(doc.sha256 ?? '')) throw new Error(`TRAIN_HASH: ${doc.id}`);
    if (hashes.has(doc.sha256)) throw new Error(`TRAIN_GATE_DOCUMENT: ${doc.id}`);
    const layout = doc.kind === 'pdf' ? doc.layout : docs.get(doc.source)?.layout;
    if (manifest.split === 'train' && HELD_OUT_LAYOUTS.includes(layout)) {
      throw new Error(`TRAIN_HELD_OUT: ${doc.id} ${layout}`);
    }
    if (!allowed.includes(layout)) throw new Error(`TRAIN_LAYOUT: ${doc.id} ${layout}`);
  }
  if (manifest.layouts?.some((layout) => !allowed.includes(layout))) throw new Error('TRAIN_LAYOUTS: invalid split declaration');

  const textByPage = new Map(pageText.map((row) => [pageKey(row), row]));
  if (textByPage.size !== pageText.length) throw new Error('TRAIN_DUPLICATE_PAGE_TEXT');
  const pages = [];
  const truthManifest = { ...manifest, documents };
  for (const doc of [...manifest.documents].sort((a, b) => byText(a.id, b.id))) {
    const source = doc.kind === 'pdf' ? doc : docs.get(doc.source);
    if (source?.kind !== 'pdf') throw new Error(`TRAIN_PICTURE_SOURCE: ${doc.id}`);
    const pageCount = doc.kind === 'pdf' ? doc.pages : 1;
    if (!Number.isSafeInteger(pageCount) || pageCount < 1) throw new Error(`TRAIN_PAGE_COUNT: ${doc.id}`);
    for (let page = 1; page <= pageCount; page += 1) {
      const key = pageKey({ document: doc.id, page });
      const row = textByPage.get(key);
      if (row === undefined) throw new Error(`TRAIN_MISSING_PAGE_TEXT: ${doc.id} page ${page}`);
      if (row.kind !== doc.kind || row.layout !== source.layout || typeof row.text !== 'string' ||
          !Array.isArray(row.words) || !Array.isArray(row.pageSize) || row.pageSize.length !== 2 ||
          !['pdf-text', 'vision'].includes(row.source)) throw new Error(`TRAIN_PAGE_TEXT: ${doc.id} page ${page}`);
      textByPage.delete(key);
      const printedPage = doc.kind === 'pdf' ? page : doc.page;
      const forms = source.forms.filter((form) => Object.values(form.regions)
        .some((places) => places.some((place) => place.page === printedPage)))
        .map((form) => form.form).sort(byText);
      if (forms.length === 0 || new Set(forms).size !== forms.length ||
          forms.some((form) => !Object.hasOwn(READ_BOXES, form))) {
        throw new Error(`TRAIN_PAGE_FORM: ${doc.id} page ${page}`);
      }
      for (const form of forms) pages.push({ ...row, form, printedPage });
    }
  }
  if (textByPage.size !== 0) throw new Error('TRAIN_EXTRA_PAGE_TEXT');
  return { pages, truthManifest };
}

function printedText(form, field, page, check) {
  const places = form.regions[field].filter((place) => place.page === page);
  if (places.length === 0 || places.some((place) => !check(place.text))) {
    throw new Error(`TRAIN_PRINTED_VALUE: ${field} page ${page} differs from manifest values`);
  }
  return places[0].text;
}

function amount(form, field, page, cents) {
  return cleanAmount(printedText(form, field, page, (text) => toCents(cleanAmount(text)) === cents));
}

/**
 * D-130 (l): the answer with only the values the app's reading guard would keep for these words:
 * the amount is on the page as one word or as two or three neighbours on one line, and a Box 12
 * code is a word of the page. Any other value is null, and a Box 12 pair that fails is left out.
 */
function visibleOnlyAnswer(answer, form, words) {
  const reading = parseReading(answer);
  const guarded = readGuard(form, reading, words, { position: false });
  const fields = {};
  for (const box of READ_BOXES[form]) {
    fields[box.key] = box.pairs
      ? guarded[box.key].pairs.flatMap((pair, i) => (pair.kept === null ? [] : [reading[box.key][i]]))
      : guarded[box.key].kept;
  }
  const kept = JSON.stringify(fields);
  if (JSON.stringify(parseReading(kept)) !== kept) throw new Error('TRAIN_ANSWER_ROUND_TRIP: visible-only answer');
  return kept;
}

function answerFor({ form: name, printedPage: page, ...record }, manifest) {
  const form = truthFor({ ...record, form: name }, manifest);
  const fields = {};
  for (const box of READ_BOXES[name]) {
    if (box.pairs) {
      const pairs = printedPairs(form);
      // Match the gate's filtering and order, including a value repeated in multiple copies.
      const indices = (form.values.box12 ?? []).flatMap((_, index) =>
        printed(form, `box12.${index}.code`) && printed(form, `box12.${index}.amount`) ? [index] : []);
      fields[box.key] = pairs.map(({ code, cents }, i) => {
        const field = `box12.${indices[i]}`;
        return {
          code: printedText(form, `${field}.code`, page, (text) => text === code),
          amount: amount(form, `${field}.amount`, page, cents),
        };
      });
    } else {
      fields[box.key] = printed(form, box.field) ? amount(form, box.field, page, BigInt(form.values[box.field])) : null;
    }
  }
  const answer = JSON.stringify(fields);
  if (JSON.stringify(parseReading(answer)) !== answer) throw new Error(`TRAIN_ANSWER_ROUND_TRIP: ${record.document}`);
  return answer;
}

/**
 * `visibleOnly` (D-130 l): answer only the values the reading guard would keep for the page's words,
 * so that a value the reader missed is taught as null and not as a value to guess.
 */
export function makeExamples(manifest, pageText, devManifest, { visibleOnly = false } = {}) {
  const { pages, truthManifest } = preparePages(manifest, pageText, devManifest);
  return pages.map((page) => {
    const answer = answerFor(page, truthManifest);
    return {
      document: page.document, page: page.page, form: page.form, kind: page.kind, layout: page.layout,
      split: manifest.split,
      prompt: chatPrompt(READ_SYSTEM, readUserTemplate(page.form).replace('{{TEXT}}', () => page.text)),
      target: `${visibleOnly ? visibleOnlyAnswer(answer, page.form, page.words) : answer}<|im_end|>`,
      maxTokens: READ_MAX_TOKENS,
    };
  });
}

export const trainedLayout = (layout) => TRAIN_LAYOUTS.includes(layout);

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const visibleOnly = args.includes('--visible-only');
  const [folder, ...rest] = args.filter((arg) => arg !== '--visible-only');
  if (!folder || rest.length !== 0) throw new Error('usage: node tools/finetune/examples.mjs <folder> [--visible-only]');
  const manifest = JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'));
  const rows = makeExamples(manifest, readJsonl(join(folder, 'page-text.jsonl')), loadManifest(), { visibleOnly });
  writeFileSync(join(folder, 'examples.jsonl'), `${rows.map((row) => JSON.stringify(row)).join('\n')}\n`);
}
