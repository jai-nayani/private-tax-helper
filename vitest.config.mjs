// Default Vitest configuration for `pnpm test`. Agent sessions keep their own git worktrees
// under .claude/worktrees/; their copies of the tests are not part of this checkout's run.
// tests/reference/ is the verifier's independent tax function (T-VER-02). Its tests use
// Node's own runner and Python; they run with `pnpm test:reference`, not under Vitest.
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, '.claude/**', 'tests/reference/**'],
  },
});
