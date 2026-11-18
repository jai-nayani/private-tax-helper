// T-ENG-11 benchmark server, never shipped (D-108). Serves the benchmark build with the app's
// Content-Security-Policy (BLUEPRINT 10, without 'wasm-unsafe-eval': there is no WebAssembly) and
// no caching, and saves the results the page posts to /results. It listens on 127.0.0.1 unless
// told otherwise, sends nothing anywhere, and serves only files inside the build.
//   node tools/perf/serve.mjs [--port 8411] [--host 127.0.0.1] [--results DIR] [--exit-after N]
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { perfOutDir } from './build.mjs';

export const CSP = [
  "default-src 'self'", "script-src 'self'", "worker-src 'self'", "connect-src 'self'", "img-src 'self'", "style-src 'self'",
  "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join('; ');
export const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.css': 'text/css; charset=utf-8',
};
const MAX_RESULT_BYTES = 1_000_000;

/** A server for `root`. Each result posted to /results is written to resultsDir and passed to onResult. */
export function createPerfServer({ root, resultsDir, onResult = () => {} }) {
  const base = resolve(root);
  return createServer((request, response) => {
    response.setHeader('Content-Security-Policy', CSP);
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    const end = (status, body = '') => { response.statusCode = status; response.end(body); };
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    } catch (error) {
      if (!(error instanceof URIError)) throw error;
      end(400);
      return;
    }
    if (pathname === '/results') {
      if (request.method !== 'POST') return end(405);
      const chunks = [];
      let size = 0;
      request.on('data', (chunk) => { size += chunk.length; if (size <= MAX_RESULT_BYTES) chunks.push(chunk); });
      request.on('end', () => {
        if (size > MAX_RESULT_BYTES) return end(413);
        let result;
        try {
          result = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
          return end(400);
        }
        mkdirSync(resultsDir, { recursive: true });
        const name = `result-${String(readdirSync(resultsDir).length + 1).padStart(2, '0')}.json`;
        writeFileSync(join(resultsDir, name), `${JSON.stringify(result, null, 2)}\n`);
        onResult(result, name);
        end(204);
      });
      return undefined;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return end(405);
    const path = resolve(base, `.${pathname.endsWith('/') ? `${pathname}index.html` : pathname}`);
    const type = TYPES[extname(path)];
    let file;
    try {
      file = path.startsWith(base + sep) && type !== undefined && statSync(path).isFile() ? readFileSync(path) : null;
    } catch (error) {
      if (error?.code !== 'ENOENT' && error?.code !== 'ENOTDIR') throw error;
      file = null;
    }
    if (file === null) return end(404);
    response.setHeader('Content-Type', type);
    return end(200, request.method === 'HEAD' ? '' : file);
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const option = (name, fallback) => {
    const i = args.indexOf(name);
    return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
  };
  const host = option('--host', '127.0.0.1');
  const port = Number(option('--port', '8411'));
  const resultsDir = resolve(option('--results', join(perfOutDir, 'results')));
  const exitAfter = Number(option('--exit-after', '0'));
  let received = 0;
  const server = createPerfServer({
    root: perfOutDir,
    resultsDir,
    onResult: (result, name) => {
      received += 1;
      process.stdout.write(`${name}: ${String(result.outcome)} (${String(result.userAgent)})\n`);
      if (exitAfter > 0 && received >= exitAfter) server.close();
    },
  });
  server.listen(port, host, () => {
    process.stdout.write(`Benchmark at http://${host}:${port}/tools/perf/ ; results go to ${resultsDir}\n`);
  });
}
