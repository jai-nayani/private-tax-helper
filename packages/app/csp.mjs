// The app's Content-Security-Policy (D-22, D-108): every source is the app's own origin, and
// there is no 'unsafe-inline', 'unsafe-eval' or 'wasm-unsafe-eval'. One string, used by
// `vite preview` (vite.config.mjs) and by the T-ENG-11 benchmark server (tools/perf/serve.mjs).
// Headers on the real host are T-PRV-01; the explain feature's model host is D-83 and T-EXP-05.
export const APP_CSP = [
  "default-src 'self'", "script-src 'self'", "worker-src 'self'", "connect-src 'self'", "img-src 'self'", "style-src 'self'",
  "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join('; ');
