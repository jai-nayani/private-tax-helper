// Default Vitest configuration for `pnpm test`. Agent sessions keep their own git worktrees
// under .claude/worktrees/; their copies of the tests are not part of this checkout's run.
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, '.claude/**'],
  },
});
