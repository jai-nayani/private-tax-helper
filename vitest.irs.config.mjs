// Vitest configuration for the IRS UAT suites only (T-ENG-02). `pnpm test` uses the defaults,
// which do not match *.irs.mjs files.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/engine/tests/irs-uat/**/*.irs.mjs'],
    exclude: ['.claude/**', '**/node_modules/**'],
    testTimeout: 60000,
  },
});
