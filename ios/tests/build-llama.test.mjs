// T-MOB-05a (D-128): the llama.cpp build (ios/scripts/build-llama.mjs): the checksum file, the stamp
// that says whether the build is done, the Metal Toolchain check, the environment of the build, and
// the committed source archive against its checksum. Runs offline and without Xcode; the build
// itself is run by `corepack pnpm ios:llama`.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ARCHIVE, buildEnv, isUpToDate, metalToolchainInstalled, OUTPUT, parseSums, repoRoot, STAMP, stampText, SUMS, WORK } from '../scripts/build-llama.mjs';

const A = 'a'.repeat(64);
const B = 'b'.repeat(64);

describe('parseSums', () => {
  it('reads one entry for each non-empty line: 64 lowercase hex, two spaces, the file name', () => {
    const sums = parseSums(`${A}  one.tar.gz\n${B}  two three.tar.gz\n\n`);
    expect([...sums]).toEqual([['one.tar.gz', A], ['two three.tar.gz', B]]);
  });
  it('reads the committed checksum file, with an entry for the archive', () => {
    const sums = parseSums(readFileSync(resolve(repoRoot, SUMS), 'utf8'));
    expect(sums.get('llama.cpp-v1.1.1.tar.gz')).toMatch(/^[0-9a-f]{64}$/);
  });
  it('refuses any other line, naming it', () => {
    const bad = [
      `${A} one.tar.gz`,                    // one space
      `${A.toUpperCase()}  one.tar.gz`,     // uppercase
      `${'a'.repeat(63)}  one.tar.gz`,      // too short
      `${A}  `,                             // no name
      'one.tar.gz',
      `# ${A}  one.tar.gz`,
    ];
    for (const line of bad) {
      expect(() => parseSums(`${A}  fine.tar.gz\n${line}\n`), line).toThrow(`BAD_SUMS: ${line}`);
    }
  });
});

describe('the stamp', () => {
  it('names the archive, the precompiled GPU library and the two slices', () => {
    expect(stampText(A)).toBe(`llama.cpp ${A} GGML_METAL_EMBED_LIBRARY=OFF ios-sim ios-device\n`);
  });
  it('says the build is done only for this archive with the framework in place', () => {
    expect(isUpToDate({ stamp: stampText(A), sha256: A, frameworkExists: true })).toBe(true);
    expect(isUpToDate({ stamp: stampText(A), sha256: A, frameworkExists: false })).toBe(false);
    expect(isUpToDate({ stamp: stampText(A), sha256: B, frameworkExists: true })).toBe(false);
    expect(isUpToDate({ stamp: null, sha256: A, frameworkExists: true })).toBe(false);
    expect(isUpToDate({ stamp: `llama.cpp ${A} ios-sim ios-device\n`, sha256: A, frameworkExists: true })).toBe(false);
  });
  it('is kept with the framework, where git ignores both', () => {
    expect(STAMP.startsWith('ios/Frameworks/')).toBe(true);
    expect(OUTPUT).toBe('ios/Frameworks/llama.xcframework');
    expect(WORK.startsWith('ios/build/')).toBe(true);
  });
});

describe('the Metal Toolchain', () => {
  it('is installed when xcodebuild says so', () => {
    expect(metalToolchainInstalled('Asset Path: /x\nBuild Version: 27B47\nStatus: installed\nToolchain Identifier: y\n')).toBe(true);
    expect(metalToolchainInstalled('Status: installed')).toBe(true);
  });
  it('is not when it is uninstalled, absent from the output, or named only inside a line', () => {
    expect(metalToolchainInstalled('Build Version: 27B47\nStatus: uninstalled\n')).toBe(false);
    expect(metalToolchainInstalled('')).toBe(false);
    expect(metalToolchainInstalled('Metal Toolchain Status: installed here\n')).toBe(false);
  });
});

describe('the environment of the build', () => {
  it('forces the precompiled GPU library, never the embedded one', () => {
    expect(buildEnv({}).GGML_METAL_EMBED_LIBRARY).toBe('OFF');
    expect(buildEnv({ GGML_METAL_EMBED_LIBRARY: 'ON' }).GGML_METAL_EMBED_LIBRARY).toBe('OFF');
  });
  it('keeps every other variable and leaves its input alone', () => {
    const env = { PATH: '/usr/bin', HOME: '/h' };
    expect(buildEnv(env)).toEqual({ PATH: '/usr/bin', HOME: '/h', GGML_METAL_EMBED_LIBRARY: 'OFF' });
    expect(env).toEqual({ PATH: '/usr/bin', HOME: '/h' });
  });
});

describe('pnpm test', () => {
  it('does not run the test files of llama.cpp\'s source, which the build unpacks under ios/build', async () => {
    const { default: config } = await import('../../vitest.config.mjs');
    expect(WORK.startsWith('ios/build/')).toBe(true);
    expect(config.test.exclude).toContain('ios/build/**');
  });
});

describe('the committed source archive', () => {
  it('has the SHA-256 its checksum file lists, so one changed byte fails here', () => {
    const actual = createHash('sha256').update(readFileSync(resolve(repoRoot, ARCHIVE))).digest('hex');
    const expected = parseSums(readFileSync(resolve(repoRoot, SUMS), 'utf8')).get('llama.cpp-v1.1.1.tar.gz');
    expect(actual).toBe(expected);
  });
});
