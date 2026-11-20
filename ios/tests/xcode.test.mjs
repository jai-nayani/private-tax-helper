// T-MOB-02: the Simulator that `corepack pnpm ios:test` uses (ios/scripts/xcode.mjs).
import { describe, expect, it } from 'vitest';
import { iosVersion, pickSimulator } from '../scripts/xcode.mjs';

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
