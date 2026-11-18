// T-ENG-11: the benchmark server (tools/perf/serve.mjs). Offline: it listens on 127.0.0.1 only.
import { request } from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CSP, createPerfServer } from './serve.mjs';

const dir = mkdtempSync(join(tmpdir(), 'perf-serve-'));
const root = join(dir, 'root');
const resultsDir = join(dir, 'results');
const received = [];
let server;
let port;
beforeAll(async () => {
  mkdirSync(join(root, 'tools/perf'), { recursive: true });
  writeFileSync(join(root, 'tools/perf/index.html'), '<!doctype html>');
  writeFileSync(join(root, 'tools/perf/page.js'), 'export {};');
  writeFileSync(join(root, 'tools/perf/data.xml'), '<x/>');
  writeFileSync(join(root, 'tools/perf/notes.txt'), 'not served');
  writeFileSync(join(dir, 'outside.js'), 'outside the root');
  server = createPerfServer({ root, resultsDir, onResult: (result, name) => received.push([name, result]) });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
});
afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  rmSync(dir, { recursive: true, force: true });
});

/** A raw request, so paths reach the server exactly as written (no URL clean-up by a client). */
function send(method, path, body) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, method, path }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.end(body);
  });
}

describe('the benchmark server', () => {
  it('serves files of the build with their types, the CSP and no caching', async () => {
    const cases = [['/tools/perf/', 'text/html; charset=utf-8'], ['/tools/perf/page.js', 'text/javascript; charset=utf-8'], ['/tools/perf/data.xml', 'application/xml; charset=utf-8']];
    for (const [path, type] of cases) {
      const response = await send('GET', path);
      expect([path, response.status, response.headers['content-type']]).toEqual([path, 200, type]);
      expect([response.headers['content-security-policy'], response.headers['cache-control'], response.headers['x-content-type-options']]).toEqual([CSP, 'no-store', 'nosniff']);
    }
    expect(CSP).toBe("default-src 'self'; script-src 'self'; worker-src 'self'; connect-src 'self'; img-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  });
  it.each([
    ['a path outside the build', 'GET', '/../outside.js', 404],
    ['an encoded path outside the build', 'GET', '/%2e%2e/outside.js', 404],
    // URL parsing keeps an encoded slash, so only the server's own check stops this one.
    ['a path outside the build through an encoded slash', 'GET', '/..%2Foutside.js', 404],
    ['a file type it does not serve', 'GET', '/tools/perf/notes.txt', 404],
    ['a missing file', 'GET', '/tools/perf/missing.js', 404],
    ['a path through a file', 'GET', '/tools/perf/page.js/x.js', 404],
    ['a bad escape', 'GET', '/%E0%A4%A', 400],
    ['a write to a file', 'PUT', '/tools/perf/page.js', 405],
    ['a read of the results', 'GET', '/results', 405],
  ])('%s: refused, still with the CSP', async (_, method, path, status) => {
    const response = await send(method, path);
    expect([response.status, response.headers['content-security-policy']]).toEqual([status, CSP]);
    expect(response.body).not.toContain('outside the root');
  });
  it('saves each result posted to /results, and refuses one that is not JSON', async () => {
    expect((await send('POST', '/results', '{"outcome":"done"}')).status).toBe(204);
    expect((await send('POST', '/results', '{')).status).toBe(400);
    expect(readdirSync(resultsDir)).toEqual(['result-01.json']);
    expect(JSON.parse(readFileSync(join(resultsDir, 'result-01.json'), 'utf8'))).toEqual({ outcome: 'done' });
    expect(received).toEqual([['result-01.json', { outcome: 'done' }]]);
  });
});
