// T-MOB-02: build or test the iPhone app on a Simulator, with Xcode 27 or later.
//   node ios/scripts/xcode.mjs build|test|text-report|model-test   (after `corepack pnpm ios:web`, or ios:web:benchmark for test)
//   node ios/scripts/xcode.mjs train-text <folder>   (only the synthetic training text export)
// Build output goes to ios/build (not committed). Nothing is downloaded: the project has no
// package dependencies. T-MOB-04: after either, the built app must pass check-binary.mjs (no
// network code), or the command fails.
// T-MOB-09: after the test action, every app-switcher snapshot the tests left must be one solid
// colour (check-snapshot.mjs), or the command fails.
// T-MOB-03: text-report runs only the document-set test, with WRITE_TEXT_REPORT=1 in the test
// process, so that it writes docs/reports/T-MOB-03-text.md; the binary check follows, the
// snapshot check does not (that test takes no snapshot).
// T-MOB-05a: the two suites that run the model need the model files in ios/models, which a clean
// clone does not have, so the test action skips them; model-test runs only them, then the binary
// check (the snapshot check does not apply: they take no snapshot).
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_APP, report } from './check-binary.mjs';
import { checkSnapshots, report as reportSnapshot } from './check-snapshot.mjs';

export const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const PREFERRED = 'iPhone 17';
const MIN_IOS = [26, 0];

/** The iOS version of a CoreSimulator runtime identifier such as com.apple.CoreSimulator.SimRuntime.iOS-26-2, or null. */
export function iosVersion(runtime) {
  const match = /\.iOS-(\d+)-(\d+)$/.exec(runtime);
  return match === null ? null : [Number(match[1]), Number(match[2])];
}

const atLeast = (version, minimum) => version[0] > minimum[0] || (version[0] === minimum[0] && version[1] >= minimum[1]);

/**
 * An available iPhone simulator on iOS 26 or later, from `xcrun simctl list devices available -j`:
 * the preferred model on the newest runtime if there is one, otherwise the first iPhone found.
 */
export function pickSimulator(list) {
  const candidates = Object.entries(list.devices)
    .map(([runtime, devices]) => ({ version: iosVersion(runtime), devices }))
    .filter(({ version }) => version !== null && atLeast(version, MIN_IOS))
    .sort((a, b) => b.version[0] - a.version[0] || b.version[1] - a.version[1])
    .flatMap(({ devices }) => devices.filter((device) => device.isAvailable !== false && device.name.startsWith('iPhone')));
  const chosen = candidates.find((device) => device.name === PREFERRED) ?? candidates[0];
  if (chosen === undefined) throw new Error('NO_SIMULATOR: no available iPhone simulator on iOS 26 or later; add one in Xcode, Settings, Components');
  return chosen;
}

/** The UI test that takes the app to the background, so iOS takes its app-switcher snapshot. */
export const SNAPSHOT_TEST = 'PrivateTaxHelperUITests/SnapshotTests';

/** The test that reads the synthetic document set and, with WRITE_TEXT_REPORT=1, writes its report. */
export const TEXT_REPORT_TEST = 'PrivateTaxHelperTests/DocumentSetTests';
export const TRAIN_TEXT_TEST = 'PrivateTaxHelperTests/TrainingTextTests';

/** The suites that run the model on the files in ios/models: ios:model-test runs them, ios:test skips them. */
export const MODEL_TESTS = ['PrivateTaxHelperTests/ModelRuntimeTests', 'PrivateTaxHelperTests/ModelSmokeTests', 'PrivateTaxHelperTests/GateRunModelTests'];

/**
 * The xcodebuild runs for an action. T-MOB-09: iOS deletes a scene's snapshot when the app is
 * launched again, so the snapshot test runs on its own, after every other test, and nothing
 * launches the app between it and the snapshot check.
 */
export function xcodebuildRuns(action, udid) {
  const common = [
    '-project', 'ios/PrivateTaxHelper.xcodeproj', '-scheme', 'PrivateTaxHelper',
    '-destination', `platform=iOS Simulator,id=${udid}`, '-derivedDataPath', 'ios/build',
  ];
  if (action === 'build') return [[...common, 'build']];
  if (action === 'text-report') return [[...common, `-only-testing:${TEXT_REPORT_TEST}`, 'test']];
  if (action === 'train-text') return [[...common, `-only-testing:${TRAIN_TEXT_TEST}`, 'test']];
  if (action === 'model-test') return [[...common, ...MODEL_TESTS.map((suite) => `-only-testing:${suite}`), 'test']];
  return [
    [...common, ...[SNAPSHOT_TEST, TRAIN_TEXT_TEST, ...MODEL_TESTS].map((suite) => `-skip-testing:${suite}`), 'test'],
    [...common, `-only-testing:${SNAPSHOT_TEST}`, 'test-without-building'],
  ];
}

/**
 * The environment xcodebuild runs in. xcodebuild passes TEST_RUNNER_* variables to the test
 * process without the prefix, so text-report's test sees WRITE_TEXT_REPORT=1.
 */
export function xcodebuildEnv(action, env, folder) {
  if (action === 'train-text') {
    if (!folder) throw new Error('TRAINING_TEXT_DIR: train-text requires a generated folder');
    return { ...env, TEST_RUNNER_TRAINING_TEXT_DIR: resolve(folder) };
  }
  return action === 'text-report' ? { ...env, TEST_RUNNER_WRITE_TEXT_REPORT: '1' } : env;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const action = process.argv[2];
  if (!['build', 'test', 'text-report', 'model-test', 'train-text'].includes(action)) {
    process.stderr.write('usage: node ios/scripts/xcode.mjs build|test|text-report|model-test, or train-text <folder>\n');
    process.exit(2);
  }
  const env = xcodebuildEnv(action, process.env, process.argv[3]);
  const simulator = pickSimulator(JSON.parse(execFileSync('xcrun', ['simctl', 'list', 'devices', 'available', '-j'], { encoding: 'utf8' })));
  process.stdout.write(`Simulator: ${simulator.name} (${simulator.udid})\n`);
  // T-MOB-09 (D-123 g): the snapshot check looks only at what the last run (the snapshot test)
  // left, so the time is taken just before that run. The build action takes no snapshots.
  let since = null;
  for (const run of xcodebuildRuns(action, simulator.udid)) {
    if (run.includes(`-only-testing:${SNAPSHOT_TEST}`)) since = Date.now();
    execFileSync('xcodebuild', run, { cwd: repoRoot, stdio: 'inherit', env });
  }
  if (!report(resolve(repoRoot, DEFAULT_APP))) process.exit(1);
  if (since !== null && !reportSnapshot(checkSnapshots({ udid: simulator.udid, since }))) process.exit(1);
}
