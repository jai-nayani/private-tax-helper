// T-MOB-02: the Simulator that `corepack pnpm ios:test` uses (ios/scripts/xcode.mjs).
import { describe, expect, it } from 'vitest';
import { iosVersion, pickSimulator, SNAPSHOT_TEST, xcodebuildRuns } from '../scripts/xcode.mjs';

const runtime = (major, minor) => `com.apple.CoreSimulator.SimRuntime.iOS-${major}-${minor}`;
const device = (name, udid, isAvailable = true) => ({ name, udid, isAvailable });

describe('pickSimulator', () => {
  it('reads iOS versions from runtime identifiers', () => {
    expect(iosVersion(runtime(26, 2))).toEqual([26, 2]);
    expect(iosVersion('com.apple.CoreSimulator.SimRuntime.watchOS-12-0')).toBeNull();
  });
  it('takes the iPhone 17 on the newest iOS when there is one', () => {
    const list = { devices: {
      [runtime(26, 0)]: [device('iPhone 17', 'old')],
      [runtime(26, 2)]: [device('iPhone Air', 'air'), device('iPhone 17', 'new')],
    } };
    expect(pickSimulator(list).udid).toBe('new');
  });
  it('otherwise takes the first available iPhone on iOS 26 or later, never an iPad or an older iOS', () => {
    const list = { devices: {
      [runtime(18, 7)]: [device('iPhone 17', 'too-old')],
      [runtime(26, 1)]: [device('iPad Pro', 'ipad'), device('iPhone 16e', 'gone', false), device('iPhone Air', 'air')],
    } };
    expect(pickSimulator(list).udid).toBe('air');
  });
  it('stops when there is none', () => {
    expect(() => pickSimulator({ devices: { [runtime(18, 7)]: [device('iPhone 15', 'x')] } })).toThrow('NO_SIMULATOR');
  });
});

// T-MOB-09: iOS deletes a scene's app-switcher snapshot when the app is launched again, so the
// snapshot test must run alone and last, or the snapshot check finds nothing to look at.
describe('xcodebuildRuns', () => {
  it('builds once', () => {
    const runs = xcodebuildRuns('build', 'u');
    expect(runs).toHaveLength(1);
    expect(runs[0].at(-1)).toBe('build');
  });
  it('runs every other test first, then the snapshot test alone, last', () => {
    const [first, last, ...rest] = xcodebuildRuns('test', 'u');
    expect(rest).toEqual([]);
    expect(first).toContain(`-skip-testing:${SNAPSHOT_TEST}`);
    expect(first.at(-1)).toBe('test');
    expect(last).toContain(`-only-testing:${SNAPSHOT_TEST}`);
    expect(last.at(-1)).toBe('test-without-building');
    expect(first).toContain('platform=iOS Simulator,id=u');
    expect(last).toContain('platform=iOS Simulator,id=u');
  });
});
