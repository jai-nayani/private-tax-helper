// Shared helpers for the IRS UAT converters (T-ENG-02). Node built-ins only.
//
// Sources (all vendored, never modified):
//   docs/SPIKE/vendor/irs-twe/tests/twe-uat-split-withholdings-2026-04-30.csv
//   docs/SPIKE/vendor/irs-twe/tests/Scenario.scala
//   docs/SPIKE/vendor/irs-twe/tests/UatScenariosSpec.scala
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const spikeVendor = join(repoRoot, 'docs/SPIKE/vendor');
export const fixturesRoot = join(repoRoot, 'tests/fixtures/irs-uat');

export const SOURCES = {
  csv: 'irs-twe/tests/twe-uat-split-withholdings-2026-04-30.csv',
  scenarioScala: 'irs-twe/tests/Scenario.scala',
  specScala: 'irs-twe/tests/UatScenariosSpec.scala',
};

// Modules whose facts belong to the withholding group (card T-ENG-02, step 3).
export const WITHHOLDING_MODULES = new Set([
  'withholdingCalculations.xml',
  'splitWithholdingCalculations.xml',
  'w4.xml',
  'pensionForms.xml',
  'payPeriodCalculations.xml',
  'pensionPayPeriodCalculations.xml',
]);

export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** Verify the three sources against docs/SPIKE/vendor/SHA256SUMS.txt; throw on any mismatch. */
export function verifySources() {
  const manifest = new Map();
  for (const line of readFileSync(join(spikeVendor, 'SHA256SUMS.txt'), 'utf8').split('\n')) {
    const match = /^([a-f0-9]{64}) {2}(?:\.\/)?(.+)$/.exec(line);
    if (match) manifest.set(match[2], match[1]);
  }
  const hashes = {};
  for (const [key, relative] of Object.entries(SOURCES)) {
    const recorded = manifest.get(relative);
    if (!recorded) throw new Error(`Source not listed in SHA256SUMS.txt: ${relative}`);
    const actual = sha256(readFileSync(join(spikeVendor, relative)));
    if (actual !== recorded) throw new Error(`Checksum mismatch for ${relative}: ${actual} != ${recorded}`);
    hashes[key] = { file: `docs/SPIKE/vendor/${relative}`, sha256: actual };
  }
  return hashes;
}

export const readSource = (key) => readFileSync(join(spikeVendor, SOURCES[key]), 'utf8');

/**
 * RFC 4180 CSV parser: comma separator, double-quote quoting with "" as an escaped quote,
 * quoted fields may hold commas and line breaks, records end at LF or CRLF, and a final
 * line break does not start a new record. Cells are returned unmodified (a leading byte-order
 * mark stays in the first cell, as the IRS reader leaves it).
 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  let i = 0;
  const endCell = () => { row.push(cell); cell = ''; };
  const endRow = () => { endCell(); rows.push(row); row = []; };
  while (i < text.length) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i += 2; continue; }
        quoted = false; i += 1; continue;
      }
      cell += ch; i += 1; continue;
    }
    if (ch === '"' && cell.length === 0) { quoted = true; i += 1; continue; }
    if (ch === ',') { endCell(); i += 1; continue; }
    if (ch === '\r' && text[i + 1] === '\n') { endRow(); i += 2; continue; }
    if (ch === '\n') { endRow(); i += 1; continue; }
    cell += ch; i += 1;
  }
  if (quoted) throw new Error('CSV ends inside a quoted field');
  if (cell.length > 0 || row.length > 0) endRow();
  return rows;
}

/** Replace /* ... *\/ and // comments with spaces, keeping every newline so line numbers hold. */
export function blankScalaComments(text) {
  let out = '';
  let i = 0;
  let inString = false;
  while (i < text.length) {
    const ch = text[i];
    if (inString) {
      out += ch;
      if (ch === '\\') { out += text[i + 1] ?? ''; i += 2; continue; }
      if (ch === '"') inString = false;
      i += 1; continue;
    }
    if (ch === '"') { inString = true; out += ch; i += 1; continue; }
    if (ch === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      if (end < 0) throw new Error('Unterminated block comment');
      out += text.slice(i, end + 2).replace(/[^\n]/g, ' ');
      i = end + 2; continue;
    }
    if (ch === '/' && text[i + 1] === '/') {
      const end = text.indexOf('\n', i);
      const stop = end < 0 ? text.length : end;
      out += ' '.repeat(stop - i);
      i = stop; continue;
    }
    out += ch; i += 1;
  }
  return out;
}

/** `val NAME = "UUID"` constants from Scenario.scala, in file order. */
export function parseScalaIds(scenarioScala) {
  const ids = {};
  for (const match of blankScalaComments(scenarioScala).matchAll(/^val ([A-Z0-9_]+_ID) = "([0-9A-Fa-f-]{36})"/gm)) {
    ids[match[1]] = match[2];
  }
  return ids;
}

/** Resolve a Scala string literal: "..." or s"..." with $NAME / ${NAME} id constants. */
export function resolveScalaString(interpolated, body, ids) {
  if (!interpolated) {
    if (body.includes('$')) throw new Error(`Unexpected "$" in a plain string literal: ${body}`);
    return body;
  }
  return body.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/g, (_m, braced, bare) => {
    const name = braced ?? bare;
    if (!(name in ids)) throw new Error(`Unknown id constant in Scala string: ${name}`);
    return ids[name];
  });
}

/**
 * Entries of `private val NAME = Map( ... )` in Scenario.scala, in source order, as
 * [key, value] pairs with id constants resolved. Repeated keys are kept as written; the
 * caller applies Scala's Map semantics (a later entry replaces an earlier one).
 */
export function parseScalaMap(scenarioScala, name, ids) {
  const text = blankScalaComments(scenarioScala);
  const start = text.indexOf(`private val ${name} = Map(`);
  if (start < 0) throw new Error(`Map ${name} not found`);
  const bodyStart = text.indexOf('(', start) + 1;
  const end = text.indexOf('\n)', bodyStart);
  if (end < 0) throw new Error(`End of map ${name} not found`);
  const pairs = [];
  const entry = /(s?)"((?:[^"\\]|\\.)*)"\s*->\s*(s?)"((?:[^"\\]|\\.)*)"\s*,?/g;
  const body = text.slice(bodyStart, end);
  let consumed = 0;
  for (const match of body.matchAll(entry)) {
    const between = body.slice(consumed, match.index);
    if (between.trim() !== '') throw new Error(`Unparsed text in map ${name}: ${between.trim()}`);
    pairs.push([resolveScalaString(match[1] === 's', match[2], ids), resolveScalaString(match[3] === 's', match[4], ids)]);
    consumed = match.index + match[0].length;
  }
  if (body.slice(consumed).trim() !== '') throw new Error(`Unparsed text at the end of map ${name}`);
  return pairs;
}

/** Test names from `test("...") { td =>` in UatScenariosSpec.scala, in source order, with lines. */
export function parseSpecTests(specScala) {
  const text = blankScalaComments(specScala);
  const tests = [];
  const lines = text.split('\n');
  lines.forEach((line, index) => {
    const match = /^\s*test\("((?:[^"\\]|\\.)*)"\)\s*\{\s*td\s*=>\s*$/.exec(line);
    if (match) tests.push({ name: match[1], line: index + 1 });
  });
  return tests;
}

/**
 * Every statement in each test body of UatScenariosSpec.scala, in source order (T-ENG-02).
 * Besides the assertEquals / assertOffset helpers, four tests change the graph with
 * `scenario.graph.set(...)` and twelve use plain ScalaTest `assert(...)` on graph values; the
 * IRS test runs them in order, so the port must too. Any statement of another form stops the
 * converter, so nothing is skipped silently.
 *
 * Step kinds:
 *   equals | offset  the helper assertions (counted by the card)
 *   set              { factPath, value, valueType }
 *   assert           { factPath, accessor: "get" | "value.get" | "hasValue", operator?, expected? }
 */
export function parseSpecSteps(specScala, ids) {
  const text = blankScalaComments(specScala);
  const tests = parseSpecTests(specScala);
  const lines = text.split('\n');
  const helper = parseSpecAssertions(specScala, ids).assertions;
  const helperByLine = new Map(helper.map((assertion) => [assertion.line, assertion]));
  const steps = [];
  for (const test of tests) {
    // Lines of the test body: from the line after `test(...) { td =>` to its matching brace.
    let depth = 0;
    let end = -1;
    for (let index = test.line - 1; index < lines.length && end < 0; index += 1) {
      for (const ch of lines[index].replace(/"(?:[^"\\]|\\.)*"/g, '""')) {
        if (ch === '{') depth += 1;
        if (ch === '}') { depth -= 1; if (depth === 0) { end = index; break; } }
      }
    }
    if (end < 0) throw new Error(`No closing brace for test on line ${test.line}`);
    let buffer = '';
    let startLine = 0;
    let parens = 0;
    for (let index = test.line; index < end; index += 1) {
      const line = lines[index];
      const trimmed = line.trim();
      if (buffer === '') {
        if (trimmed === '' || trimmed === '{' || trimmed === '}' || trimmed === 'val scenario = td.scenario') continue;
        startLine = index + 1;
      }
      buffer += (buffer ? ' ' : '') + trimmed;
      for (const ch of trimmed.replace(/"(?:[^"\\]|\\.)*"/g, '""')) {
        if (ch === '(') parens += 1;
        if (ch === ')') parens -= 1;
      }
      if (parens > 0) continue;
      steps.push(classifyStatement(buffer, startLine, test.name, helperByLine));
      buffer = '';
    }
    if (buffer !== '') throw new Error(`Unfinished statement at line ${startLine}`);
  }
  return { tests, steps };
}

function classifyStatement(statement, line, test, helperByLine) {
  if (/^scenario\.assert(?:Equals|Offset)\(/.test(statement)) {
    const assertion = helperByLine.get(line);
    if (!assertion || assertion.test !== test) throw new Error(`Helper assertion on line ${line} not matched`);
    return assertion;
  }
  const literal = '(true|false|-?\\d+(?:\\.\\d+)?|"(?:[^"\\\\]|\\\\.)*")';
  let match = new RegExp(`^scenario\\.graph\\.set\\("([^"]+)",\\s*${literal}\\)$`).exec(statement);
  if (match) {
    const raw = match[2];
    const valueType = raw === 'true' || raw === 'false' ? 'boolean' : raw.startsWith('"') ? 'string' : 'number';
    return { test, kind: 'set', factPath: match[1], value: valueType === 'string' ? JSON.parse(raw) : raw, valueType, line };
  }
  match = new RegExp(`^assert\\(scenario\\.graph\\.get\\("([^"]+)"\\)\\.(get|value\\.get)\\s*(==|===)\\s*${literal}\\)$`).exec(statement);
  if (match) {
    return { test, kind: 'assert', factPath: match[1], accessor: match[2], operator: match[3], expected: match[4], line };
  }
  match = /^assert\(scenario\.graph\.get\("([^"]+)"\)\.hasValue\)$/.exec(statement);
  if (match) return { test, kind: 'assert', factPath: match[1], accessor: 'hasValue', line };
  throw new Error(`Unrecognised statement in test "${test}" on line ${line}: ${statement}`);
}

/**
 * Every live assertEquals / assertOffset call in UatScenariosSpec.scala, attached to the test
 * it belongs to. Handles calls that span several lines. Comments are ignored.
 */
export function parseSpecAssertions(specScala, ids) {
  const text = blankScalaComments(specScala);
  const tests = parseSpecTests(specScala);
  const lineStarts = [0];
  for (let i = 0; i < text.length; i += 1) if (text[i] === '\n') lineStarts.push(i + 1);
  const lineOf = (offset) => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= offset) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  };
  const number = '(-?(?:\\d+(?:\\.\\d+)?|\\.\\d+))';
  const call = new RegExp(
    // A trailing comma before ")" is legal Scala and occurs in one multi-line call.
    `scenario\\.assert(Equals|Offset)\\(\\s*(s?)"((?:[^"\\\\]|\\\\.)*)"\\s*,\\s*${number}\\s*(?:,\\s*${number}\\s*)?,?\\s*\\)`,
    'g',
  );
  const assertions = [];
  for (const match of text.matchAll(call)) {
    const line = lineOf(match.index);
    const owner = [...tests].reverse().find((test) => test.line < line);
    if (!owner) throw new Error(`Assertion on line ${line} is outside any test`);
    const kind = match[1] === 'Equals' ? 'equals' : 'offset';
    if ((kind === 'offset') !== (match[5] !== undefined)) throw new Error(`Wrong argument count on line ${line}`);
    assertions.push({
      test: owner.name,
      kind,
      factPath: resolveScalaString(match[2] === 's', match[3], ids),
      expected: match[4],
      ...(kind === 'offset' ? { offset: match[5] } : {}),
      line,
    });
  }
  // Every remaining "assert" in live code must have been matched; anything else is a parse gap.
  const live = [...text.matchAll(/scenario\.assert(?:Equals|Offset)\(/g)].length;
  if (live !== assertions.length) throw new Error(`Matched ${assertions.length} of ${live} assertion calls`);
  return { tests, assertions };
}

/** Abstract fact path: each collection member "#<id>" becomes "*". */
export const abstractPath = (path) => path.replace(/#[^/]+/g, '*');

export function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
}

export const columnFile = (column) => `col-${String(column).padStart(3, '0')}.json`;

/** For each test name, the first column whose second-row cell equals it (`rows(1).indexOf`). */
export function scenarioColumns(rows, testNames) {
  const namesRow = rows[1];
  if (!namesRow) throw new Error('The CSV has no second row');
  return testNames.map((name) => {
    const column = namesRow.indexOf(name);
    if (column < 0) throw new Error(`No column named "${name}" in the second row`);
    return { column, name };
  });
}
