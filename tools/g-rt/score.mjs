// T-MOB-05b (D-120 i, D-128 i): judges a run on the owner's iPhone against the five G-RT criteria of
// docs/IPHONE_PLAN.md section 9, and writes the report. Every guard is applied here, not in the app:
// the app saves what each model answered and how long it took, and this scorer decides what counts.
// Criterion 5's second half (no explanation misdescribes the calculation) is the architect's: the
// report lists every explanation for reading, and says so.
//   node tools/g-rt/score.mjs <result.json>...
// Writes docs/reports/T-MOB-05b/<result name>.md and prints one line per criterion. Synthetic only.
// Not reviewed or endorsed by the IRS.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { centsToString } from '../audit/households.mjs';
import { loadManifest, repoRoot, setJson } from './build.mjs';
import { READ_BOXES } from './boxes.mjs';
import { explainGuard } from './explain-guard.mjs';
import { parseReading, readGuard, toCents } from './read-guard.mjs';

/** The targets of docs/IPHONE_PLAN.md section 9 and of D-88 (tier 1), as the scorer applies them. */
export const TARGET = Object.freeze({
  bytes: 1_000_000_000,
  explanations: 30,
  explainedAtLeast: 27,
  correctAtLeast: 0.95,
  errorAtMost: 0.01,
  documentMs: 20_000,
  firstWordMs: 5_000,
  explanationMs: 15_000,
});

/** Pair-level results the reading guard gives when the pair itself is not a candidate for the report. */
const FORMAT_FAILURES = new Set(['CODE', 'FORMAT', 'NOT_JSON', 'NOT_A_LIST']);

const sha256 = (text) => createHash('sha256').update(text).digest('hex');
const grouped = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const percent = (fraction) => (fraction === null ? 'n/a' : `${(fraction * 100).toFixed(1)}%`);
const seconds = (ms) => (ms === null ? 'n/a' : `${(ms / 1000).toFixed(1)} s`);
const isPresent = (value) => value !== null && value !== undefined;
const rate = (part, whole) => (whole === 0 ? null : part / whole);
const STOP_REASONS = new Set(['end-of-text', 'end-of-answer', 'max-tokens', 'cancelled']);

function stopReason(record) {
  const stop = record?.report?.stopReason ?? null;
  if (stop !== null && !STOP_REASONS.has(stop)) throw new Error(`G_RT_STOP_REASON: ${stop}`);
  return stop;
}

/** Nearest-rank statistics of a list in the order it was measured: the first value, the median, the 95th percentile and the maximum. */
function stats(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = (fraction) => sorted[Math.max(0, Math.ceil(fraction * sorted.length) - 1)];
  return { first: values[0], median: rank(0.5), p95: rank(0.95), max: sorted[sorted.length - 1], n: values.length };
}

const emptyTally = () => ({ printed: 0, correct: 0, wrong: 0, empty: 0, extra: 0 });

function addTally(a, b) {
  const out = emptyTally();
  for (const key of Object.keys(out)) out[key] = a[key] + b[key];
  return out;
}

/** Counts printed boxes by outcome, and boxes that are not printed but were filled (extra). */
export function tally(rows) {
  const counts = emptyTally();
  for (const row of rows) {
    if (row.printed) {
      counts.printed += 1;
      counts[row.outcome] += 1;
    } else if (row.outcome === 'extra') {
      counts.extra += 1;
    }
  }
  return counts;
}

/** The rates of a tally: correct over printed, and wrong or extra over printed (null when nothing is printed). */
function ratesOf(counts) {
  return { correct: rate(counts.correct, counts.printed), error: rate(counts.wrong + counts.extra, counts.printed) };
}

/** The synthetic form of a record's document: the manifest's form with the values and regions of the page it is read as. */
export function truthFor(record, manifest) {
  const doc = manifest.documents.find((entry) => entry.id === record.document);
  if (doc === undefined) throw new Error(`UNKNOWN_DOCUMENT: ${record.document}`);
  const forms = doc.kind === 'pdf' ? doc.forms : manifest.documents.find((entry) => entry.id === doc.source).forms;
  const form = forms.find((entry) => entry.form === record.form);
  if (form === undefined) throw new Error(`UNKNOWN_FORM_OF_DOCUMENT: ${record.document} ${record.form}`);
  return form;
}

/** Whether a box is printed on the form: it has a region there. */
export function printed(form, field) {
  const places = form.regions[field];
  return Array.isArray(places) && places.length > 0;
}

/** The W-2 box 12 pairs printed on the form, each by its index in the manifest, with both regions there. */
export function printedPairs(form) {
  const list = Array.isArray(form.values.box12) ? form.values.box12 : [];
  const out = [];
  list.forEach((pair, index) => {
    if (printed(form, `box12.${index}.code`) && printed(form, `box12.${index}.amount`)) {
      out.push({ code: pair.code, cents: BigInt(pair.amount), text: centsToString(pair.amount) });
    }
  });
  return out;
}

/** The outcome of one box: empty, correct or wrong when printed; extra when filled but not printed; null when neither. */
function outcomeOf(isPrinted, truthCents, value) {
  if (value === null) return isPrinted ? 'empty' : null;
  if (!isPrinted) return 'extra';
  return toCents(value) === truthCents ? 'correct' : 'wrong';
}

function judge(record, box, isPrinted, truthCents, truthText, proposed, value, reason) {
  return {
    document: record.document,
    kind: record.kind,
    page: record.page,
    form: record.form,
    box,
    printed: isPrinted,
    truth: truthText,
    proposed,
    value,
    reason,
    outcome: outcomeOf(isPrinted, truthCents, value),
  };
}

/** Matches each printed pair to the candidate with its code (in order); a candidate with no printed code is extra. */
function matchPairs(record, truthList, candidates) {
  const used = new Set();
  const rows = [];
  for (const truth of truthList) {
    const label = `box12 ${truth.code}`;
    const index = candidates.findIndex((candidate, i) => !used.has(i) && candidate.code === truth.code);
    if (index < 0) {
      rows.push(judge(record, label, true, truth.cents, truth.text, null, null, null));
    } else {
      used.add(index);
      const candidate = candidates[index];
      rows.push(judge(record, label, true, truth.cents, truth.text, candidate.proposed, candidate.value, candidate.reason));
    }
  }
  candidates.forEach((candidate, i) => {
    if (!used.has(i)) rows.push(judge(record, `box12 ${candidate.code}`, false, null, null, candidate.proposed, candidate.value, 'NOT_ON_FORM'));
  });
  return rows;
}

/**
 * The rows of one read record, judged twice: `after` the reading guard (what the app would keep) and
 * `before` it (every proposal that passes the format, the guard's position check aside).
 */
export function judgeRecord(record, manifest) {
  stopReason(record);
  const form = truthFor(record, manifest);
  const reading = readGuard(record.form, record.report ? parseReading(record.report.text) : null, record.words ?? []);
  const after = [];
  const before = [];
  for (const box of READ_BOXES[record.form]) {
    if (box.pairs === true) {
      const truth = printedPairs(form);
      const pairs = reading[box.key].pairs;
      const kept = pairs
        .filter((pair) => pair.kept !== null)
        .map((pair) => ({ code: pair.kept.code, value: pair.kept.amount, proposed: pair.proposed.amount, reason: pair.reason }));
      const passing = pairs
        .filter((pair) => pair.proposed !== null && !FORMAT_FAILURES.has(pair.reason))
        .map((pair) => ({ code: pair.proposed.code, value: pair.proposed.amount, proposed: pair.proposed.amount, reason: pair.reason }));
      after.push(...matchPairs(record, truth, kept));
      before.push(...matchPairs(record, truth, passing));
      continue;
    }
    const isPrinted = printed(form, box.field);
    const truthCents = isPrinted ? BigInt(form.values[box.field]) : null;
    const truthText = isPrinted ? centsToString(form.values[box.field]) : null;
    const guarded = reading[box.key];
    const passes = guarded.proposed !== null && guarded.reason !== 'FORMAT';
    after.push(judge(record, box.key, isPrinted, truthCents, truthText, guarded.proposed, guarded.kept, guarded.reason));
    before.push(judge(record, box.key, isPrinted, truthCents, truthText, guarded.proposed, passes ? guarded.proposed : null, null));
  }
  return { after, before };
}

/** Every page the option reads: the set's pages for A; for B, the pages A read from a picture. */
function expectedPages(set, result, option) {
  if (option === 'A') {
    return set.read.documents.flatMap((doc) => doc.pages.map((page) => ({ document: doc.id, kind: doc.kind, page: page.page, form: page.form })));
  }
  return (result.read ?? [])
    .filter((record) => record.option === 'A' && record.source === 'vision')
    .map((record) => ({ document: record.document, kind: record.kind, page: record.page, form: record.form }));
}

/**
 * How long each document took: its text recognition, then every page's prompt and answer, in the
 * order the app read them. A document with a page that has no answer is not complete.
 */
function documentTimes(records) {
  const order = [];
  const byDocument = new Map();
  for (const record of records) {
    if (!byDocument.has(record.document)) {
      byDocument.set(record.document, { document: record.document, ms: record.textMs ?? 0, complete: true });
      order.push(record.document);
    }
    const entry = byDocument.get(record.document);
    if (isPresent(record.report)) entry.ms += record.report.promptMs + record.report.generateMs;
    else entry.complete = false;
  }
  return order.map((document) => byDocument.get(document));
}

/**
 * One option (A: text only; B: text with the page picture) judged over its pages. `adapterBytes` is
 * the size of the reading adapter a run used (T-MOB-05d), which is part of what the run ships.
 */
function scoreOption(option, result, set, manifest, model, adapterBytes = 0) {
  const own = (result.read ?? []).filter((record) => record.option === option);
  const pages = expectedPages(set, result, option);
  const answered = (page) => own.find((record) => record.document === page.document && record.page === page.page);
  const pagesOk = pages.filter((page) => {
    const record = answered(page);
    return record !== undefined && isPresent(record.report) && !isPresent(record.error);
  }).length;
  const missing = pages
    .filter((page) => answered(page) === undefined)
    .map((page) => ({ ...page, option, textMs: 0, words: [], report: null, error: 'MISSING' }));
  const records = [...own, ...missing];
  const rows = records.map((record) => judgeRecord(record, manifest));
  const after = tally(rows.flatMap((row) => row.after));
  const before = tally(rows.flatMap((row) => row.before));
  const byKind = {};
  const byForm = {};
  const perPage = [];
  rows.forEach((row, index) => {
    const record = records[index];
    const counts = tally(row.after);
    byKind[record.kind] = byKind[record.kind] === undefined ? counts : addTally(byKind[record.kind], counts);
    byForm[record.form] = byForm[record.form] === undefined ? counts : addTally(byForm[record.form], counts);
    perPage.push({ key: `${record.document}#${record.page}`, counts });
  });
  const notCorrect = rows
    .flatMap((row) => row.after)
    .filter((row) => row.outcome !== null && row.outcome !== 'correct');
  const documents = documentTimes(records);
  const bytes = model === null
    ? null
    : model.files.filter((file) => option === 'A' ? file.role === 'model' : true).reduce((total, file) => total + file.bytes, 0) + adapterBytes;
  return {
    option,
    bytes,
    pages: pages.length,
    pagesOk,
    endedAtAnswer: own.filter((record) => stopReason(record) === 'end-of-answer').length,
    after,
    before,
    byKind,
    byForm,
    perPage,
    notCorrect,
    documents,
    documentStats: stats(documents.map((document) => document.ms)),
    documentsComplete: documents.every((document) => document.complete),
  };
}

/** One explanation: the model's text and the guard's verdict on it, against its sheet. */
function judgeExplanation(item, records) {
  const record = records.find((entry) => entry.id === item.id);
  const text = isPresent(record) && isPresent(record.report) ? record.report.text : null;
  const guard = text === null ? { ok: false, reason: 'NO_ANSWER' } : explainGuard(text, item.sheet);
  const stop = stopReason(record);
  return { id: item.id, user: item.user, text, stop, guard };
}

function criterion(id, measured, target, met, note = null) {
  return { id, measured, target, met: met ? 'met' : 'not met', note };
}

/**
 * Judges one result (one model's run) against the five criteria. `set` is set.json's parsed object,
 * `setSha256` its bytes' SHA-256, `manifest` the documents' manifest and `catalog` ios/models/models.json.
 * Throws SET_CHANGED when the result was made with another set.
 * A result of a run with a reading adapter (T-MOB-05d, `readingAdapter` in the result) must name the
 * adapter the catalogue has for its model, by file, size and SHA-256, or ADAPTER_CHANGED is thrown;
 * only option A is scored for it, and the adapter's size is added to criterion 1.
 */
export function score({ result, set, setSha256, manifest, catalog }) {
  if (result.setSha256 !== setSha256) {
    throw new Error(`SET_CHANGED: the result was made with set ${result.setSha256}, and this set is ${setSha256}`);
  }
  const model = catalog.models.find((entry) => entry.id === result.modelID) ?? null;
  const adapter = isPresent(result.readingAdapter) ? result.readingAdapter : null;
  if (adapter !== null) {
    const pinned = model?.readingAdapter;
    const named = `${adapter.file}, ${adapter.bytes} bytes, SHA-256 ${adapter.sha256}`;
    if (!isPresent(pinned)) {
      throw new Error(`ADAPTER_CHANGED: the result used reading adapter ${named}, and the catalogue has none for ${result.modelID ?? 'no model'}`);
    }
    if (pinned.file !== adapter.file || pinned.bytes !== adapter.bytes || pinned.sha256 !== adapter.sha256) {
      throw new Error(`ADAPTER_CHANGED: the result used reading adapter ${named}, and the catalogue has ${pinned.file}, ${pinned.bytes} bytes, SHA-256 ${pinned.sha256}`);
    }
  }
  const explainRecords = result.explain ?? [];
  const explanations = set.explain.items.map((item) => judgeExplanation(item, explainRecords));
  const explained = explanations.filter((row) => row.guard.ok).length;
  const answered = set.explain.items.filter((item) => explainRecords.some((record) => record.id === item.id && isPresent(record.report) && !isPresent(record.error))).length;
  const explanationTimes = {
    // An answer with no first word (its first token ended it) counts as waiting for the whole answer.
    firstWord: stats(explainRecords.filter((record) => isPresent(record.report)).map((record) => record.report.firstTokenMs ?? record.report.promptMs + record.report.generateMs)),
    whole: stats(explainRecords.filter((record) => isPresent(record.report)).map((record) => record.report.promptMs + record.report.generateMs)),
  };
  const loadOk = isPresent(result.load) && !isPresent(result.error);
  const limited = isPresent(result.limit);
  // A run with the reading adapter reads text only, so option B is not scored for it.
  const options = adapter === null && model !== null && model.readsImages ? ['A', 'B'] : ['A'];
  const scored = Object.fromEntries(options.map((option) => [option, scoreOption(option, result, set, manifest, model, adapter?.bytes ?? 0)]));
  // A's counts on the pages B reads, so that the two options can be compared on the same pages.
  if (scored.B !== undefined) {
    const pagesB = new Set(scored.B.perPage.map((entry) => entry.key));
    scored.A.sameAsB = scored.A.perPage.filter((entry) => pagesB.has(entry.key)).reduce((total, entry) => addTally(total, entry.counts), emptyTally());
  }
  const allRecords = [...explainRecords, ...(result.read ?? [])];
  const thermal = [...new Set(allRecords.map((record) => record.thermal).filter(isPresent))].sort();
  const availability = allRecords.map((record) => record.availableBefore).filter(isPresent);
  const peaks = allRecords.map((record) => record.report?.footprintPeak).filter(isPresent);

  const optionReports = {};
  for (const option of options) {
    const part = scored[option];
    const survives = result.finished === true && loadOk && !limited && answered === set.explain.items.length && part.pagesOk === part.pages && part.pages > 0;
    const rates = ratesOf(part.after);
    const readsMet = part.after.printed > 0 && rates.correct >= TARGET.correctAtLeast && rates.error <= TARGET.errorAtMost;
    const docStats = part.documentStats;
    const speedMet = part.documentsComplete
      && docStats !== null && docStats.max <= TARGET.documentMs
      && explanationTimes.firstWord !== null && explanationTimes.firstWord.max <= TARGET.firstWordMs
      && explanationTimes.whole !== null && explanationTimes.whole.max <= TARGET.explanationMs;
    optionReports[option] = {
      ...part,
      rates,
      criteria: [
        criterion('1 Size', part.bytes === null ? 'no model entry' : `${grouped(String(part.bytes))} bytes`,
          `at most ${grouped(String(TARGET.bytes))} bytes`, part.bytes !== null && part.bytes <= TARGET.bytes),
        criterion('2 Survives', `finished ${result.finished === true ? 'yes' : 'no'}; ${answered} of ${set.explain.items.length} explanations; ${part.pagesOk} of ${part.pages} pages${limited ? '; a limited run, not a gate result' : ''}`,
          'a full run: every explanation and every page answered, with the model loaded', survives),
        criterion('3 Reads', `correct ${percent(rates.correct)} (${part.after.correct} of ${part.after.printed} printed boxes); wrong or extra ${percent(rates.error)} (${part.after.wrong} wrong, ${part.after.extra} extra)`,
          'correct at least 95%; wrong or extra at most 1%', readsMet,
          `before the reading guard's keep rule: correct ${percent(ratesOf(part.before).correct)}, wrong or extra ${percent(ratesOf(part.before).error)}`),
        criterion('4 Speed', `documents: ${part.documents.length}, max ${seconds(docStats?.max ?? null)} (first ${seconds(docStats?.first ?? null)}, median ${seconds(docStats?.median ?? null)}, 95th ${seconds(docStats?.p95 ?? null)}); first word max ${seconds(explanationTimes.firstWord?.max ?? null)}; whole explanation max ${seconds(explanationTimes.whole?.max ?? null)}`,
          'a document at most 20 s; a first word at most 5 s; a whole explanation at most 15 s', speedMet),
        criterion('5 Explains', `${explained} of ${TARGET.explanations} pass the guard`,
          'at least 27 pass, and no explanation misdescribes the calculation', explained >= TARGET.explainedAtLeast,
          'the architect reads every explanation for misdescription; see the report'),
      ],
    };
    delete optionReports[option].perPage;
  }
  return {
    model: result.modelID ?? null,
    device: result.device ?? null,
    iOS: result.iOS ?? null,
    promptVersion: result.promptVersion ?? null,
    setSha256,
    started: result.started ?? null,
    finished: result.finished === true,
    limit: result.limit ?? null,
    error: result.error ?? null,
    load: result.load ?? null,
    thermal,
    lowestAvailableBefore: availability.length === 0 ? null : Math.min(...availability),
    highestFootprintPeak: peaks.length === 0 ? null : Math.max(...peaks),
    explanationTimes,
    explanations,
    explained,
    options: optionReports,
    // Only for a run with a reading adapter: any other report is as it was.
    ...(adapter === null ? {} : { readingAdapter: { file: adapter.file, bytes: adapter.bytes, sha256: adapter.sha256 } }),
  };
}

const cell = (text) => String(text ?? '').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');

/** The report in Markdown: the run, the criteria per option, every explanation, and each box that is not correct. */
export function renderReport(report) {
  const lines = [];
  const adapter = report.readingAdapter;
  lines.push(`# T-MOB-05b: G-RT measurement, ${report.model ?? 'no model'}${adapter === undefined ? '' : ` with reading adapter ${adapter.file}`}`, '');
  if (adapter !== undefined) {
    lines.push(`Reading adapter ${adapter.file}: ${grouped(String(adapter.bytes))} bytes, SHA-256 \`${adapter.sha256}\`, as the app computed it from the file it bundles and as the catalogue pins it. Option A only: the adapter reads text.`, '');
  }
  lines.push(`Device ${report.device}, iOS ${report.iOS}. Prompt ${report.promptVersion}. Set SHA-256 \`${report.setSha256}\`. Started ${report.started}.`, '');
  lines.push(`Finished: ${report.finished ? 'yes' : 'no'}. Limit: ${report.limit ?? 'none, every item'}. Error: ${report.error ?? 'none'}.`);
  if (report.limit !== null) lines.push('', 'A limited run is not a gate result.');
  lines.push('');
  if (report.load !== null) {
    const load = report.load;
    lines.push(`Load: ${load.modelID}, ${load.gpu ? 'GPU' : 'CPU'}, ${load.loadMs.toFixed(1)} ms, ${grouped(String(load.fileBytes))} file bytes, memory available before ${grouped(String(load.availableBefore))} and after ${grouped(String(load.availableAfter))} bytes.`, '');
  }
  lines.push(`Thermal states seen: ${report.thermal.join(', ') || 'none'}. Lowest memory available before a request: ${report.lowestAvailableBefore === null ? 'n/a' : grouped(String(report.lowestAvailableBefore))} bytes. Highest footprint peak: ${report.highestFootprintPeak === null ? 'n/a' : grouped(String(report.highestFootprintPeak))} bytes.`, '');
  for (const [option, part] of Object.entries(report.options)) {
    const label = option === 'A' ? 'option A (text only)' : 'option B (text with the page picture)';
    lines.push(`## Criteria: ${label}`, '');
    lines.push('| # | Criterion | Measured | Target | Status |', '|---|---|---|---|---|');
    for (const row of part.criteria) {
      lines.push(`| ${cell(row.id.split(' ')[0])} | ${cell(row.id.slice(2))} | ${cell(row.measured)} | ${cell(row.target)} | ${cell(row.met)}${row.note ? ` (${cell(row.note)})` : ''} |`);
    }
    lines.push('');
    lines.push(`Reads, after the guard: printed ${part.after.printed}, correct ${part.after.correct}, wrong ${part.after.wrong}, empty ${part.after.empty}, extra ${part.after.extra}. Before the guard: correct ${part.before.correct}, wrong ${part.before.wrong}, empty ${part.before.empty}, extra ${part.before.extra}.`);
    if (part.endedAtAnswer > 0) lines.push(`Reads with stop reason end-of-answer: ${part.endedAtAnswer}.`);
    if (part.sameAsB !== undefined) {
      lines.push(`Option A on the pages option B reads, after the guard: printed ${part.sameAsB.printed}, correct ${part.sameAsB.correct}, wrong ${part.sameAsB.wrong}, extra ${part.sameAsB.extra}.`);
    }
    for (const [kind, counts] of Object.entries(part.byKind)) lines.push(`By kind ${kind}: printed ${counts.printed}, correct ${counts.correct}, wrong ${counts.wrong}, empty ${counts.empty}, extra ${counts.extra}.`);
    for (const [form, counts] of Object.entries(part.byForm)) lines.push(`By form ${form}: printed ${counts.printed}, correct ${counts.correct}, wrong ${counts.wrong}, empty ${counts.empty}, extra ${counts.extra}.`);
    lines.push('');
  }
  lines.push(`## Explanations: ${report.explained} of ${report.explanations.length} pass the guard`, '');
  lines.push('The architect reads each text against its facts for misdescription (criterion 5). The guard checks only the rules of D-81.', '');
  for (const explanation of report.explanations) {
    const verdict = explanation.guard.ok ? 'passes the guard' : `rejected: ${explanation.guard.reason}`;
    lines.push(`### ${explanation.id}: ${verdict}`, '', '````text', explanation.user, '````', '');
    const cut = explanation.stop === 'max-tokens' ? ' (cut off at the token limit)'
      : explanation.stop === 'end-of-answer' ? ' (end-of-answer)' : '';
    lines.push(`Model text${cut}: ${explanation.text === null ? '(no answer)' : explanation.text}`, '');
  }
  for (const [option, part] of Object.entries(report.options)) {
    lines.push(`## Boxes not correct after the guard, option ${option}`, '');
    if (part.notCorrect.length === 0) {
      lines.push('None.', '');
      continue;
    }
    lines.push('| document | page | form | box | truth | proposed | kept | reason | outcome |', '|---|---|---|---|---|---|---|---|---|');
    for (const row of part.notCorrect) {
      lines.push(`| ${cell(row.document)} | ${row.page} | ${cell(row.form)} | ${cell(row.box)} | ${cell(row.truth)} | ${cell(row.proposed)} | ${cell(row.value)} | ${cell(row.reason)} | ${cell(row.outcome)} |`);
    }
    lines.push('');
  }
  return `${lines.join('\n')}\n`;
}

/** One line per criterion of each option, for the terminal. */
export function summaryLines(report) {
  const lines = [];
  for (const [option, part] of Object.entries(report.options)) {
    for (const row of part.criteria) lines.push(`${report.model} ${option} ${row.id}: ${row.met} (${row.measured})`);
  }
  return lines;
}

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const paths = process.argv.slice(2);
  if (paths.length === 0) {
    process.stderr.write('USAGE: node tools/g-rt/score.mjs <result.json>...\n');
    process.exitCode = 2;
  } else {
    const setText = setJson();
    const set = JSON.parse(setText);
    const setSha = sha256(setText);
    const manifest = loadManifest();
    const catalog = JSON.parse(readFileSync(join(repoRoot, 'ios/models/models.json'), 'utf8'));
    const outDir = join(repoRoot, 'docs/reports/T-MOB-05b');
    mkdirSync(outDir, { recursive: true });
    for (const path of paths) {
      const result = JSON.parse(readFileSync(path, 'utf8'));
      const report = score({ result, set, setSha256: setSha, manifest, catalog });
      const name = `${basename(path).replace(/\.json$/, '')}.md`;
      writeFileSync(join(outDir, name), renderReport(report));
      for (const line of summaryLines(report)) process.stdout.write(`${line}\n`);
    }
  }
}
