// T-APP-01: the app's Content-Security-Policy is one string, allows only its own origin, and is
// the one both servers send.
import { describe, expect, it } from 'vitest';
import { CSP as BENCHMARK_CSP } from '../../../tools/perf/serve.mjs';
import { APP_CSP } from '../csp.mjs';
import config from '../vite.config.mjs';

const directives = Object.fromEntries(APP_CSP.split('; ').map((directive) => {
  const [name, ...sources] = directive.split(' ');
  return [name, sources];
}));

describe('the CSP', () => {
  it("allows only the app's own origin, and nothing inline or evaluated", () => {
    expect(directives).toEqual({
      'default-src': ["'self'"], 'script-src': ["'self'"], 'worker-src': ["'self'"], 'connect-src': ["'self'"], 'img-src': ["'self'"],
      'style-src': ["'self'"], 'object-src': ["'none'"], 'base-uri': ["'none'"], 'form-action': ["'none'"], 'frame-ancestors': ["'none'"],
    });
    expect(APP_CSP).not.toMatch(/unsafe|blob:|data:|\*|https?:/);
  });

  it('is the one the preview server and the benchmark server send', () => {
    expect(config.preview.headers['Content-Security-Policy']).toBe(APP_CSP);
    expect(BENCHMARK_CSP).toBe(APP_CSP);
  });
});
