// Default Vitest configuration for `pnpm test`. Agent sessions keep their own git worktrees
// under .claude/worktrees/; their copies of the tests are not part of this checkout's run.
// tests/reference/ is the verifier's independent tax function (T-VER-02). Its tests use
// Node's own runner and Python; they run with `pnpm test:reference`, not under Vitest.
// ios/build/ is generated: Xcode's build output, and llama.cpp's source while `ios:llama` builds it
// (T-MOB-05a), whose own test files are not ours.
import { configDefaults, defineConfig } from 'vitest/config';

const EXCLUDE = [...configDefaults.exclude, '.claude/**', 'tests/reference/**', 'ios/build/**'];
const VENDOR = 'packages/engine/tests/vendor.test.mjs';
const PROPERTIES = 'tests/properties/**/*.test.mjs';

export default defineConfig({
  test: {
    exclude: EXCLUDE,
    // Half the cores: with one worker per core the files that build engine graphs for every
    // fixture starve the vendor test's two dictionary builds of CPU (T-ENG-06). No timeout is
    // changed; the whole run is also faster this way.
    maxWorkers: '50%',
    // Three groups, run one after the other (T-SET-04). The vendor test took 2.7 s
    // alone and passed its 5 s limit when the engine-heavy files ran beside it on a busy machine, so
    // it runs first, on its own. (Its time was the comparison of the files, since made fast; the
    // two dictionary builds take a tenth of a second.) The property tests compute about
    // 2,000 returns each for up to a minute, so they run last. Every file still runs, with the
    // same tests and the same limits.
    projects: [
      { extends: true, test: { name: 'vendor', include: [VENDOR], sequence: { groupOrder: 0 } } },
      { extends: true, test: { name: 'unit', exclude: [...EXCLUDE, VENDOR, 'tests/properties/**'], sequence: { groupOrder: 1 } } },
      { extends: true, test: { name: 'properties', include: [PROPERTIES], sequence: { groupOrder: 2 } } },
    ],
  },
});
