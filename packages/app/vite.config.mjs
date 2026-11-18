// T-APP-01: the web app's build (D-54). Vite's own esbuild compiles TSX with React's automatic
// runtime, so there is no React plugin (and no fast refresh in development). `base: './'` makes
// every asset URL relative, so the build runs from any folder of a static host.
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { APP_CSP } from './csp.mjs';
import { PRODUCT_NAME } from './src/product.ts';

const root = dirname(fileURLToPath(import.meta.url));
const PLACEHOLDER = '__PRODUCT_NAME__';

/** Writes the product name (D-78) into index.html, so the name lives in one constant. */
function productName() {
  const escaped = PRODUCT_NAME.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  return {
    name: 'product-name',
    transformIndexHtml(html) {
      if (!html.includes(PLACEHOLDER)) throw new Error(`index.html has no ${PLACEHOLDER}`);
      return html.replaceAll(PLACEHOLDER, escaped);
    },
  };
}

export default defineConfig({
  root,
  base: './',
  publicDir: 'public',
  esbuild: { jsx: 'automatic' },
  plugins: [productName()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    // Every browser the app supports has modulepreload; the polyfill would add a fetch.
    modulePreload: { polyfill: false },
  },
  server: { host: '127.0.0.1', port: 8413, strictPort: true },
  // The production build, served with the app's CSP. CSS in development is injected as <style>
  // elements, which style-src 'self' blocks, so the development server sends no CSP.
  preview: {
    host: '127.0.0.1', port: 8412, strictPort: true,
    headers: { 'Content-Security-Policy': APP_CSP, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' },
  },
});
