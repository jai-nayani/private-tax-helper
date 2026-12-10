// T-MOB-02: the Simulator that `corepack pnpm ios:test` uses (ios/scripts/xcode.mjs).
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { iosVersion, MODEL_TESTS, pickSimulator, SNAPSHOT_TEST, TEXT_REPORT_TEST, TRAIN_TEXT_TEST, xcodebuildEnv, xcodebuildRuns } from '../scripts/xcode.mjs';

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

// T-MOB-03: `corepack pnpm ios:text-report` runs the document-set test alone, and that test writes
// its report only when the test process has WRITE_TEXT_REPORT=1. xcodebuild passes the variables
// that start with TEST_RUNNER_ to the test process, without that prefix.
describe('the text report', () => {
  it('runs the document-set test alone, in one run', () => {
    expect(TEXT_REPORT_TEST).toBe('PrivateTaxHelperTests/DocumentSetTests');
    const runs = xcodebuildRuns('text-report', 'u');
    expect(runs).toHaveLength(1);
    const [run] = runs;
    expect(run).toContain(`-only-testing:${TEXT_REPORT_TEST}`);
    expect(run.at(-1)).toBe('test');
    expect(run).toContain('platform=iOS Simulator,id=u');
    expect(run.some((argument) => argument.startsWith('-skip-testing'))).toBe(false);
    expect(run.some((argument) => argument.includes(SNAPSHOT_TEST))).toBe(false);
  });
  it('asks the test process to write the report for text-report only, and keeps the other variables', () => {
    const env = { PATH: '/usr/bin', HOME: '/h' };
    expect(xcodebuildEnv('text-report', env)).toEqual({ PATH: '/usr/bin', HOME: '/h', TEST_RUNNER_WRITE_TEXT_REPORT: '1' });
    expect(xcodebuildEnv('test', env)).toEqual(env);
    expect(xcodebuildEnv('build', env)).toEqual(env);
    expect(env).toEqual({ PATH: '/usr/bin', HOME: '/h' });
  });
  it('leaves the build and test runs as they were', () => {
    expect(xcodebuildRuns('build', 'u')).toHaveLength(1);
    expect(xcodebuildRuns('test', 'u')).toHaveLength(2);
  });
});

// T-MOB-05a (D-128): the two suites that run the model need the model files in ios/models, which a
// clean clone does not have. `corepack pnpm ios:test` skips them and `corepack pnpm ios:model-test`
// runs only them, so a failure to find a model file is never hidden by a skip.
describe('the model tests', () => {
  it('are the runtime suite and the smoke suite', () => {
    // T-MOB-05b: the gate run's model suite joins the list (a deliberate change of the list).
    expect(MODEL_TESTS).toEqual(['PrivateTaxHelperTests/ModelRuntimeTests', 'PrivateTaxHelperTests/ModelSmokeTests', 'PrivateTaxHelperTests/GateRunModelTests']);
  });
  it('are skipped by the first run of test, together with the snapshot test as before', () => {
    const [first, last] = xcodebuildRuns('test', 'u');
    expect(first).toContain(`-skip-testing:${SNAPSHOT_TEST}`);
    for (const suite of MODEL_TESTS) expect(first).toContain(`-skip-testing:${suite}`);
    expect(first.at(-1)).toBe('test');
    expect(last).toContain(`-only-testing:${SNAPSHOT_TEST}`);
    expect(last.some((argument) => argument.includes('Model'))).toBe(false);
  });
  it('are the only tests of model-test, in one run', () => {
    const runs = xcodebuildRuns('model-test', 'u');
    expect(runs).toHaveLength(1);
    const [run] = runs;
    for (const suite of MODEL_TESTS) expect(run).toContain(`-only-testing:${suite}`);
    expect(run.filter((argument) => argument.startsWith('-only-testing:'))).toHaveLength(MODEL_TESTS.length);
    expect(run.at(-1)).toBe('test');
    expect(run).toContain('platform=iOS Simulator,id=u');
    expect(run.some((argument) => argument.startsWith('-skip-testing'))).toBe(false);
    expect(run.some((argument) => argument.includes(SNAPSHOT_TEST))).toBe(false);
  });
  it('leave the environment of model-test as it is', () => {
    const env = { PATH: '/usr/bin', HOME: '/h' };
    expect(xcodebuildEnv('model-test', env)).toEqual(env);
    expect(xcodebuildEnv('text-report', env)).toEqual({ ...env, TEST_RUNNER_WRITE_TEXT_REPORT: '1' });
  });
  it('leave the other actions with the runs they had', () => {
    expect(xcodebuildRuns('build', 'u')).toHaveLength(1);
    expect(xcodebuildRuns('test', 'u')).toHaveLength(2);
    expect(xcodebuildRuns('text-report', 'u')).toHaveLength(1);
  });
});

describe('training text export', () => {
  it('uses only its own suite and skips it in the ordinary test action', () => {
    expect(TRAIN_TEXT_TEST).toBe('PrivateTaxHelperTests/TrainingTextTests');
    const [run, ...rest] = xcodebuildRuns('train-text', 'u');
    expect(rest).toEqual([]);
    expect(run.filter((arg) => arg.startsWith('-only-testing:'))).toEqual([`-only-testing:${TRAIN_TEXT_TEST}`]);
    expect(run.at(-1)).toBe('test');
    expect(xcodebuildRuns('test', 'u')[0]).toContain(`-skip-testing:${TRAIN_TEXT_TEST}`);
  });

  it('passes an absolute training folder to the runner and requires the argument', () => {
    const env = { PATH: '/usr/bin' };
    const folder = 'tests/documents/train/synthetic';
    expect(xcodebuildEnv('train-text', env, folder)).toEqual({
      ...env, TEST_RUNNER_TRAINING_TEXT_DIR: resolve(folder),
    });
    expect(() => xcodebuildEnv('train-text', env)).toThrow('TRAINING_TEXT_DIR');
    expect(xcodebuildEnv('test', env, folder)).toEqual(env);
  });
});
