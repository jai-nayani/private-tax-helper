// T-ENG-11: the engine Worker's handler, host, client and browser build, run in Node. Offline and
// deterministic: the host fetches over a local HTTP server on 127.0.0.1. Expected amounts come
// from the verifier's hand fixtures only (D-65).
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { validateEngineOutput, validateTraceNode } from '../../contracts/src/index.ts';
import {
  AMOUNT_FACTS, EngineError, engineInfoFromMeta, loadEngine, loadTraceDictionary, scopeGuard, traceReturn,
} from '../../engine/src/index.ts';
import { buildWorker, repoRoot } from '../scripts/build.mjs';
import { EngineClient } from '../src/client.ts';
import { handle } from '../src/handler.ts';
import { integrityOf, startHost } from '../src/host.ts';
import { withNoScreening } from '../../../tests/support/screening.mjs';

const engineDist = new URL('../../engine/dist/', import.meta.url);
const xml = readFileSync(new URL('dictionary.xml', engineDist), 'utf8');
const metaText = readFileSync(new URL('dictionary.meta.json', engineDist), 'utf8');
const meta = JSON.parse(metaText);
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const info = engineInfoFromMeta(meta, version);
// The fixtures' frame: every screening answer is no (tests/support/screening.mjs, D-112).
const fixture = (id) => {
  const f = JSON.parse(readFileSync(new URL(`../../../tests/fixtures/hand/${id}.json`, import.meta.url), 'utf8'));
  return { ...f, input: withNoScreening(f.input) };
};
const { formLines: _, ...h66Amounts } = fixture('H66').expected;
const passGuard = () => ({ refusals: [], notices: [] });
// Any use of these fails the test: a refused or unfinished input must never reach them.
const untouchable = new Proxy({}, { get: (_t, property) => { throw new Error(`the engine was used (${String(property)})`); } });
const noTraceReader = () => { throw new Error('the trace reader was built'); };
// H01 with "yes" to self-employment: the shipped guard refuses it (H-06, T-ENG-07).
const refusedInput = () => withNoScreening(fixture('H01').input, { selfEmployment: true });
const codes = (findings) => findings.map((finding) => finding.code);
const partial = () => {
  const input = structuredClone(fixture('H01').input);
  delete input.dependents;
  return input;
};

let engine;
let traceDictionary;
beforeAll(() => {
  engine = loadEngine(xml);
  traceDictionary = loadTraceDictionary(xml);
});
const context = () => ({ engine, traceDictionary: () => traceDictionary, info });
const guarded = { engine: untouchable, traceDictionary: noTraceReader, info };

describe('handler', () => {
  it('the shipped guard refuses a finished input without the engine (AGENTS.md Never 8)', () => {
    const reply = handle(guarded, { id: 7, kind: 'compute', input: refusedInput() });
    expect(reply.kind).toBe('compute');
    expect(validateEngineOutput(reply.output)).toEqual([]);
    expect([reply.id, reply.output.status, codes(reply.output.refusals), 'amounts' in reply.output]).toEqual([7, 'refused', ['H-06'], false]);
  });
  it('an unfinished input gets its missing fields, without the guard or the engine (D-107)', () => {
    const guard = () => { throw new Error('the guard ran'); };
    const reply = handle(guarded, { id: 1, kind: 'compute', input: partial() }, { guard });
    expect(reply.output).toEqual({ schemaVersion: 1, status: 'incomplete', refusals: [], notices: [], missing: ['/dependents'], assumedZero: [], engine: info });
    expect(handle(guarded, { id: 2, kind: 'trace', input: partial(), field: 'totalTax' }, { guard }).result)
      .toEqual({ status: 'incomplete', missing: ['/dependents'] });
  });
  it('bad input is an error reply with the contract\'s errors', () => {
    const input = structuredClone(fixture('H01').input);
    input.w2s[0].box1Wages = -1;
    const reply = handle(guarded, { id: 3, kind: 'compute', input });
    expect([reply.kind, reply.id, reply.error.code]).toEqual(['error', 3, 'BAD_TAX_INPUT']);
    expect(reply.error.errors).toEqual([{ path: '/w2s/0/box1Wages', message: 'must be at least 0' }]);
  });
  it('with the shipped guard (T-ENG-07): the 24 amounts of rounding fixture H66, with the guard\'s notices', () => {
    const reply = handle(context(), { id: 4, kind: 'compute', input: fixture('H66').input });
    expect([reply.kind, reply.output.status]).toEqual(['compute', 'ok']);
    expect(reply.output.amounts).toEqual(h66Amounts);
    expect(reply.output.notices).toEqual(scopeGuard(fixture('H66').input).notices);
  });
  it('an injected guard replaces the shipped one', () => {
    const reply = handle(context(), { id: 4, kind: 'compute', input: refusedInput() }, { guard: passGuard });
    expect([reply.output.status, reply.output.notices]).toEqual(['ok', []]);
  });
  it('a trace is traceReturn\'s, validated; a refused input gets no trace and builds no reader', () => {
    const input = fixture('H66').input;
    const reply = handle(context(), { id: 5, kind: 'trace', input, field: 'totalTax', depth: 2 }, { guard: passGuard });
    expect(reply.result.status).toBe('ok');
    expect(validateTraceNode(reply.result.trace)).toEqual([]);
    expect(reply.result).toEqual(traceReturn(engine, traceDictionary, input, 'totalTax', { depth: 2 }, passGuard));
    expect(handle(guarded, { id: 6, kind: 'trace', input: refusedInput(), field: 'agi' }).result).toEqual({ status: 'refused', refusals: scopeGuard(refusedInput()).refusals });
    expect(codes(scopeGuard(refusedInput()).refusals)).toEqual(['H-06']);
  });
  it.each([
    ['not an object', 'compute', null],
    ['an id that is not a whole number', { id: -1, kind: 'compute', input: {} }, null],
    ['no input', { id: 8, kind: 'compute' }, 8],
    ['an unknown kind', { id: 8, kind: 'explain', input: {} }, 8],
    ['an unknown field', { id: 8, kind: 'compute', input: {}, field: 'agi' }, 8],
    ['an amount that does not exist', { id: 8, kind: 'trace', input: {}, field: 'tax' }, 8],
    ['an inherited name', { id: 8, kind: 'trace', input: {}, field: 'toString' }, 8],
    ['a fractional depth', { id: 8, kind: 'trace', input: {}, field: 'agi', depth: 1.5 }, 8],
    ['a negative depth', { id: 8, kind: 'trace', input: {}, field: 'agi', depth: -1 }, 8],
  ])('a request with %s is BAD_REQUEST, answered by its id when it has one', (_, data, id) => {
    const reply = handle(guarded, data);
    expect([reply.kind, reply.id, reply.error.code]).toEqual(['error', id, 'BAD_REQUEST']);
  });
  it('an engine that stops gives its code; any other error is thrown, not turned into a reply', () => {
    const stopping = { ...context(), engine: { newGraph: () => { throw new EngineError('INCOMPLETE', '/totalTax', 'is incomplete'); } } };
    const reply = handle(stopping, { id: 9, kind: 'compute', input: fixture('H01').input }, { guard: passGuard });
    expect([reply.kind, reply.id, reply.error]).toEqual(['error', 9, { code: 'INCOMPLETE', message: 'INCOMPLETE: /totalTax is incomplete' }]);
    const broken = () => { throw new Error('a defect'); };
    expect(() => handle(context(), { id: 10, kind: 'compute', input: fixture('H01').input }, { guard: broken })).toThrow('a defect');
  });
  it('ms is the time the request took on the given clock', () => {
    let t = 100;
    const reply = handle(guarded, { id: 11, kind: 'compute', input: refusedInput() }, { now: () => (t += 5) });
    expect(reply.ms).toBe(5);
  });
});

/** A local HTTP server for the dictionary files, on 127.0.0.1 only. */
async function serveFiles(files) {
  const server = createServer((request, response) => {
    const name = request.url.slice(1);
    if (!Object.hasOwn(files, name)) {
      response.statusCode = 404;
      response.end();
      return;
    }
    response.end(files[name]);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { base: new URL(`http://127.0.0.1:${server.address().port}/`), close: () => new Promise((resolve) => server.close(resolve)) };
}
/** A Worker scope in the same thread: what the host posts, and a way to send it messages. */
function fakeScope() {
  const posted = [];
  let listener;
  return {
    posted,
    scope: { postMessage: (message) => posted.push(structuredClone(message)), addEventListener: (_type, fn) => { listener = fn; } },
    send: (data) => listener({ data: structuredClone(data) }),
  };
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const tampered = (() => {
  const i = xml.indexOf('<Fact ');
  return `${xml.slice(0, i)}<Fact  ${xml.slice(i + '<Fact '.length)}`;
})();

describe('host', () => {
  let good;
  beforeAll(async () => { good = await serveFiles({ 'dictionary.xml': xml, 'dictionary.meta.json': metaText }); });
  afterAll(() => good.close());

  it('integrity is the SHA-256 of the dictionary, as Subresource Integrity writes it', () => {
    expect(integrityOf(meta.sha256)).toBe(`sha256-${createHash('sha256').update(xml).digest('base64')}`);
    expect(() => integrityOf('abc')).toThrow('BAD_DICTIONARY_META');
  });
  it('posts ready with the metadata\'s engine info, then answers requests sent during the load, in order', async () => {
    const { posted, scope, send } = fakeScope();
    const started = startHost(scope, { base: good.base });
    send({ id: 0, kind: 'compute', input: fixture('H01').input });
    send({ id: 1, kind: 'compute', input: partial() });
    send({ id: 2, kind: 'trace', input: partial(), field: 'agi' });
    send('not a request');
    await started;
    await settle();
    expect(posted.map((m) => [m.kind, m.id, m.output?.status ?? m.result?.status ?? m.error?.code])).toEqual([
      ['ready', undefined, undefined], ['compute', 0, 'ok'], ['compute', 1, 'incomplete'], ['trace', 2, 'incomplete'], ['error', null, 'BAD_REQUEST'],
    ]);
    expect(posted[0].engine).toEqual(info);
    expect(Object.keys(posted[0].timings)).toEqual(['importMs', 'metaMs', 'dictionaryMs', 'engineMs']);
    send({ id: 3, kind: 'compute', input: refusedInput() });
    await settle();
    expect(posted.at(-1)).toMatchObject({ kind: 'compute', id: 3, output: { status: 'refused' } });
  });
  it('the benchmark\'s guard reaches the handler: H66\'s amounts and a trace', async () => {
    const { posted, scope, send } = fakeScope();
    await startHost(scope, { base: good.base, guard: passGuard });
    send({ id: 0, kind: 'compute', input: fixture('H66').input });
    send({ id: 1, kind: 'trace', input: fixture('H66').input, field: 'totalTax', depth: 1 });
    await settle();
    expect(posted[1].output.amounts).toEqual(h66Amounts);
    expect(posted[2].result).toEqual(traceReturn(engine, traceDictionary, fixture('H66').input, 'totalTax', { depth: 1 }, passGuard));
  });
  it.each([
    ['a dictionary changed by one byte', () => ({ 'dictionary.xml': tampered, 'dictionary.meta.json': metaText }), 'NO_DICTIONARY', /does not match dictionary\.meta\.json/],
    // The 404's empty body fails the integrity check before its status is seen.
    ['no dictionary', () => ({ 'dictionary.meta.json': metaText }), 'NO_DICTIONARY', /dictionary\.xml could not be fetched, or does not match/],
    ['no metadata', () => ({ 'dictionary.xml': xml }), 'NO_DICTIONARY', /dictionary\.meta\.json: HTTP 404/],
    ['metadata that is not JSON', () => ({ 'dictionary.xml': xml, 'dictionary.meta.json': '{' }), 'BAD_DICTIONARY_META', /not JSON/],
    ['metadata without a hash', () => ({ 'dictionary.xml': xml, 'dictionary.meta.json': JSON.stringify({ ...meta, sha256: undefined }) }), 'BAD_DICTIONARY_META', /lacks/],
  ])('%s: failed, and every request gets the same error by its id', async (_, files, code, message) => {
    const server = await serveFiles(files());
    const { posted, scope, send } = fakeScope();
    const started = startHost(scope, { base: server.base });
    send({ id: 5, kind: 'compute', input: fixture('H01').input });
    await started;
    await settle();
    await server.close();
    expect(posted.map((m) => [m.kind, m.id, m.error.code])).toEqual([['failed', undefined, code], ['error', 5, code]]);
    expect(posted[0].error.message).toMatch(message);
    expect(posted[1].error).toEqual(posted[0].error);
  });
  it('a defect is answered INTERNAL by its id, and the error itself is reported', async () => {
    const reported = [];
    const { posted, scope, send } = fakeScope();
    await startHost(scope, { base: good.base, guard: () => { throw new Error('a defect'); }, report: (error) => reported.push(error) });
    send({ id: 4, kind: 'compute', input: fixture('H01').input });
    await settle();
    expect(posted.at(-1)).toEqual({ kind: 'error', id: 4, error: { code: 'INTERNAL', message: 'a defect' }, ms: 0 });
    expect(reported.map((e) => e.message)).toEqual(['a defect']);
  });
});

/** A client and a host joined as a page and its Worker are, each message cloned and delivered later. */
function joined(hostOptions) {
  const page = { message: [], error: [] };
  let toWorker;
  const scope = {
    postMessage: (message) => setTimeout(() => page.message.forEach((fn) => fn({ data: structuredClone(message) }))),
    addEventListener: (_type, fn) => { toWorker = fn; },
  };
  const worker = {
    postMessage: (message) => setTimeout(() => toWorker({ data: structuredClone(message) })),
    addEventListener: (type, fn) => page[type].push(fn),
  };
  const started = startHost(scope, hostOptions);
  return { client: new EngineClient(worker), started, fail: (message) => page.error.forEach((fn) => fn({ message })) };
}

describe('client', () => {
  let good;
  beforeAll(async () => { good = await serveFiles({ 'dictionary.xml': xml, 'dictionary.meta.json': metaText }); });
  afterAll(() => good.close());

  it('matches each reply to its request, however many are in flight', async () => {
    const { client } = joined({ base: good.base, guard: passGuard });
    const [ready, ok, incomplete, traced, bad] = await Promise.allSettled([
      client.ready,
      client.compute(fixture('H66').input),
      client.compute(partial()),
      client.trace(fixture('H66').input, 'agi', 0),
      client.compute({ ...fixture('H01').input, taxYear: 2025 }),
    ]);
    expect(ready.value.engine).toEqual(info);
    expect(ok.value.output.amounts).toEqual(h66Amounts);
    expect(incomplete.value.output.missing).toEqual(['/dependents']);
    expect([traced.value.result.trace.path, traced.value.result.trace.truncated]).toEqual([AMOUNT_FACTS.agi, true]);
    expect([bad.reason.name, bad.reason.code, bad.reason.errors]).toEqual(['WorkerError', 'BAD_TAX_INPUT', [{ path: '/taxYear', message: 'must be 2026' }]]);
  });
  it('a reply is matched by its id, not by the order requests were sent', async () => {
    const page = { message: [], error: [] };
    const sent = [];
    const client = new EngineClient({ postMessage: (message) => sent.push(message), addEventListener: (type, fn) => page[type].push(fn) });
    const first = client.compute({ n: 1 });
    const second = client.compute({ n: 2 });
    const reply = (id, status) => page.message.forEach((fn) => fn({ data: { kind: 'compute', id, output: { status }, ms: id } }));
    reply(sent[1].id, 'second');
    reply(sent[0].id, 'first');
    expect(sent.map((m) => [m.kind, m.input.n])).toEqual([['compute', 1], ['compute', 2]]);
    expect([(await first).output.status, (await second).output.status]).toEqual(['first', 'second']);
  });
  it('a load that fails rejects ready and every request with its code', async () => {
    const server = await serveFiles({ 'dictionary.meta.json': metaText });
    const { client } = joined({ base: server.base });
    await expect(client.ready).rejects.toMatchObject({ code: 'NO_DICTIONARY' });
    await expect(client.compute(fixture('H01').input)).rejects.toMatchObject({ code: 'NO_DICTIONARY' });
    await server.close();
  });
  it('a Worker error rejects ready and everything pending', async () => {
    const never = () => new Promise(() => {});
    const { client, fail } = joined({ base: good.base, fetch: never });
    const pending = [client.ready, client.compute(fixture('H01').input), client.trace(fixture('H01').input, 'agi')];
    fail('SyntaxError: the module did not load');
    for (const promise of pending) await expect(promise).rejects.toMatchObject({ code: 'WORKER_ERROR', message: 'SyntaxError: the module did not load' });
  });
});

describe('the browser build', () => {
  let out;
  beforeAll(() => { out = buildWorker(mkdtempSync(join(tmpdir(), 'engine-worker-'))); }, 60_000);
  afterAll(() => rmSync(out, { recursive: true, force: true }));
  const files = (dir) => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? files(join(dir, name)) : [join(dir, name)]));

  it('leaves no .ts specifier and no import attribute (Safari 26.6 loads no JSON module in a Worker), and copies the vendored bundle and the dictionary byte for byte', () => {
    const emitted = files(out).map((path) => relative(out, path));
    expect(emitted).toEqual(expect.arrayContaining(['packages/engine-worker/src/worker.js', 'packages/engine-worker/src/client.js', 'packages/engine/dist/dictionary.xml']));
    for (const path of emitted.filter((p) => p.endsWith('.js'))) {
      const code = readFileSync(join(out, path), 'utf8');
      expect(code, path).not.toMatch(/(?:from|import)\s*\(?\s*['"][^'"]+\.ts['"]/);
      expect(code, path).not.toMatch(/\bwith\s*\{\s*type\s*:/);
    }
    for (const path of ['packages/engine/vendor/irs/factgraph-3.1.0.mjs', 'packages/engine/dist/dictionary.xml', 'packages/engine/dist/dictionary.meta.json']) {
      expect(readFileSync(join(out, path)).equals(readFileSync(join(repoRoot, path))), path).toBe(true);
    }
  });
  it('each JSON module became a module whose default export is the same JSON, and is what the code imports', async () => {
    const generated = files(out).filter((path) => path.endsWith('.json.js')).map((path) => relative(out, path)).sort();
    expect(generated).toEqual([
      'packages/contracts/schemas/contracts.schema.json.js', 'packages/engine-worker/package.json.js', 'packages/engine/closure-inputs.json.js', 'packages/engine/scope-rules.json.js',
    ]);
    for (const path of generated) {
      const { default: value } = await import(pathToFileURL(join(out, path)).href);
      expect(value, path).toEqual(JSON.parse(readFileSync(join(repoRoot, path.slice(0, -'.js'.length)), 'utf8')));
    }
    expect(readFileSync(join(out, 'packages/engine/src/adapter.js'), 'utf8')).toContain("import closureInputs from '../closure-inputs.json.js';");
    expect(readFileSync(join(out, 'packages/engine/src/scope-guard.js'), 'utf8')).toContain("from '../scope-rules.json.js';");
  });
  it('the emitted modules, as the browser loads them, compute H66\'s 24 amounts and refuse what the guard refuses', async () => {
    const emitted = (path) => import(pathToFileURL(join(out, path)).href);
    const { handle: emittedHandle } = await emitted('packages/engine-worker/src/handler.js');
    const { loadEngine: emittedLoad, loadTraceDictionary: emittedTrace, engineInfoFromMeta: emittedInfo } = await emitted('packages/engine/src/index.js');
    const emittedContext = { engine: emittedLoad(xml), traceDictionary: () => emittedTrace(xml), info: emittedInfo(meta, version) };
    const reply = emittedHandle(emittedContext, { id: 0, kind: 'compute', input: fixture('H66').input });
    expect(reply.output.amounts).toEqual(h66Amounts);
    expect(reply.output.notices).toEqual(scopeGuard(fixture('H66').input).notices);
    const refused = emittedHandle(emittedContext, { id: 1, kind: 'compute', input: refusedInput() }).output;
    expect([refused.status, codes(refused.refusals)]).toEqual(['refused', ['H-06']]);
  });
});
