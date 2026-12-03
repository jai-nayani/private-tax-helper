// T-MOB-02: build or test the iPhone app on a Simulator, with Xcode 27 or later.
//   node ios/scripts/xcode.mjs build|test       (after `corepack pnpm ios:web`, or ios:web:benchmark for test)
// Build output goes to ios/build (not committed). Nothing is downloaded: the project has no
// package dependencies. T-MOB-04: after either, the built app must pass check-binary.mjs (no
// network code), or the command fails.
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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const action = process.argv[2];
  if (action !== 'build' && action !== 'test') {
    process.stderr.write('usage: node ios/scripts/xcode.mjs build|test\n');
    process.exit(2);
  }
  const simulator = pickSimulator(JSON.parse(execFileSync('xcrun', ['simctl', 'list', 'devices', 'available', '-j'], { encoding: 'utf8' })));
  process.stdout.write(`Simulator: ${simulator.name} (${simulator.udid})\n`);
  // T-MOB-09 (D-123 g): for the test run, the snapshots the tests take are what the check looks
  // at, so the time is recorded just before xcodebuild starts. The build action takes none.
  const since = action === 'test' ? Date.now() : null;
  execFileSync('xcodebuild', [
    '-project', 'ios/PrivateTaxHelper.xcodeproj', '-scheme', 'PrivateTaxHelper',
    '-destination', `platform=iOS Simulator,id=${simulator.udid}`, '-derivedDataPath', 'ios/build', action,
  ], { cwd: repoRoot, stdio: 'inherit' });
  if (!report(resolve(repoRoot, DEFAULT_APP))) process.exit(1);
  if (since !== null && !reportSnapshot(checkSnapshots({ udid: simulator.udid, since }))) process.exit(1);
}
