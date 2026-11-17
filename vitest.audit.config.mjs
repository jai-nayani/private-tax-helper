// Vitest configuration for the T-ENG-04 closure audit (300 synthetic households). It runs on
// its own, like the IRS suites, because sharing the CPU with `pnpm test` pushed the vendor
// test past its timeout. `pnpm test` uses the defaults, which do not match *.audit.mjs files.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/engine/tests/**/*.audit.mjs'],
    exclude: ['.claude/**', '**/node_modules/**'],
    testTimeout: 120000,
    hookTimeout: 120000,
  },
});
