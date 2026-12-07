// Tests for tools/notices/notices.mjs: THIRD_PARTY_NOTICES.md is current, and every runtime
// package of every workspace package has a notice. Not reviewed or endorsed by the IRS.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OUTPUT, ROOT, WEB_PACKAGES, buildNotices, scalaJsVersion, stbLicence } from './notices.mjs';

describe('third-party notices', () => {
  it('THIRD_PARTY_NOTICES.md is what the generator writes now', () => {
    expect(readFileSync(join(ROOT, OUTPUT), 'utf8')).toBe(buildNotices());
  });

  it('covers every runtime dependency of every workspace package', () => {
    const covered = new Set(WEB_PACKAGES.map(({ name }) => name));
    const missing = [];
    for (const folder of readdirSync(join(ROOT, 'packages'))) {
      const json = JSON.parse(readFileSync(join(ROOT, 'packages', folder, 'package.json'), 'utf8'));
      for (const name of Object.keys(json.dependencies ?? {})) {
        if (!name.startsWith('@private-tax-helper/') && !covered.has(name)) missing.push(`${folder}: ${name}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('names the llama.cpp version that is committed', () => {
    const archive = readdirSync(join(ROOT, 'ios', 'vendor', 'llama.cpp')).find((f) => f.endsWith('.tar.gz'));
    const version = /^llama\.cpp-(v[0-9.]+)\.tar\.gz$/.exec(archive)[1];
    expect(buildNotices()).toContain(`### llama.cpp ${version} (MIT)`);
  });

  it('keeps each copyright line of the licences it copies', () => {
    const notices = buildNotices();
    for (const line of ['Copyright (c) Meta Platforms, Inc. and affiliates.', 'Copyright (c) 2023-2026 The ggml authors',
      'Copyright (c) 2017 Sean Barrett', 'Copyright (c) 2012-2021 Yann Collet', 'Igor Pavlov : Public domain']) {
      expect(notices).toContain(line);
    }
  });

  it('cuts the stb_image licence out of its comment', () => {
    const header = 'code\n/*\n-----\nThis software is available under 2 licenses -- choose.\n-----\nALTERNATIVE A\n-----\n*/\n';
    expect(stbLicence(header)).toBe('This software is available under 2 licenses -- choose.\nALTERNATIVE A\n');
    expect(() => stbLicence('no licence here')).toThrow('NOTICES_STB_LICENCE_NOT_FOUND');
  });

  it('reads the Scala.js version from the bundle', () => {
    expect(scalaJsVersion('result["java.vm.version"] = "1.19.0";')).toBe('1.19.0');
    expect(() => scalaJsVersion('nothing')).toThrow('NOTICES_SCALAJS_VERSION_NOT_FOUND');
  });
});
