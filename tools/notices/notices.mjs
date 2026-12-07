// Third-party notices: writes THIRD_PARTY_NOTICES.md from the licence files of everything the
// app ships (the screens' runtime packages, the IRS rules, llama.cpp and the code compiled into
// it), so the notices are never typed by hand. Run: node tools/notices/notices.mjs
// tools/notices/notices.test.mjs fails when the file is out of date or a runtime package is
// missing. Not reviewed or endorsed by the IRS.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const OUTPUT = 'THIRD_PARTY_NOTICES.md';

/** The screens' runtime packages, each resolved from the package that depends on it. */
export const WEB_PACKAGES = [
  { name: 'react', from: 'packages/app' },
  { name: 'react-dom', from: 'packages/app' },
  { name: 'scheduler', from: 'react-dom' },
];

/** Code from llama.cpp's vendor folder that is compiled into llama.framework (its symbols are
    in the built library: stbi_*, XXH*, sha256_*). miniaudio, cpp-httplib, nlohmann/json and
    the subprocess header are in the source but not in the framework. */
export const LLAMA_VENDOR = [
  { name: 'stb_image', path: 'vendor/stb/stb_image.h', licence: 'MIT or public domain, your choice', block: true },
  { name: 'xxHash', path: 'vendor/hash/xxhash/LICENSE', licence: 'BSD 2-Clause' },
  { name: 'SHA-256 by Igor Pavlov', path: 'vendor/hash/sha256/LICENSE', licence: 'public domain' },
  { name: 'rotate-bits', path: 'vendor/hash/rotate-bits/LICENSE.md', licence: 'MIT' },
];

const LLAMA_ARCHIVE = /^llama\.cpp-(v\d+\.\d+\.\d+)\.tar\.gz$/;

/** The licence comment at the end of stb_image.h, without its comment markers and rules. */
export function stbLicence(header) {
  const start = header.lastIndexOf('This software is available under 2 licenses');
  const end = header.indexOf('*/', start);
  if (start < 0 || end < 0) throw new Error('NOTICES_STB_LICENCE_NOT_FOUND');
  return header.slice(start, end).split('\n').filter((line) => !/^-+$/.test(line.trim())).join('\n');
}

/** The Scala.js version the IRS fact graph bundle was compiled with. */
export function scalaJsVersion(bundle) {
  const match = /\["java\.vm\.version"\] = "([0-9.]+)"/.exec(bundle);
  if (!match) throw new Error('NOTICES_SCALAJS_VERSION_NOT_FOUND');
  return match[1];
}

function fence(text) {
  return ['```text', text.trim(), '```'].join('\n');
}

function webPackages(root) {
  const resolved = new Map();
  for (const { name, from } of WEB_PACKAGES) {
    const base = resolved.get(from)?.dir ?? join(root, from);
    const require = createRequire(join(base, 'package.json'));
    const dir = dirname(require.resolve(`${name}/package.json`));
    const json = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    resolved.set(name, { dir, version: json.version, licence: json.license, text: readFileSync(join(dir, 'LICENSE'), 'utf8') });
  }
  return resolved;
}

function llama(root) {
  const folder = join(root, 'ios', 'vendor', 'llama.cpp');
  const archives = readdirSync(folder).filter((f) => LLAMA_ARCHIVE.test(f));
  if (archives.length !== 1) throw new Error(`NOTICES_LLAMA_ARCHIVE: expected one archive, found ${archives.length}`);
  const archive = archives[0];
  const version = LLAMA_ARCHIVE.exec(archive)[1];
  const top = `llama.cpp-${version.slice(1)}`;
  const read = (path) => execFileSync('tar', ['-xzOf', join(folder, archive), `${top}/${path}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return {
    version,
    licence: read('LICENSE'),
    vendor: LLAMA_VENDOR.map((entry) => ({ ...entry, text: entry.block ? stbLicence(read(entry.path)) : read(entry.path) })),
  };
}

export function buildNotices(root = ROOT) {
  const web = webPackages(root);
  const irs = join(root, 'packages', 'engine', 'vendor', 'irs');
  const vendored = readFileSync(join(irs, 'VENDORED.md'), 'utf8');
  const repository = /^Repository: (.+)$/m.exec(vendored)?.[1];
  const commit = /^Commit: ([0-9a-f]{40})$/m.exec(vendored)?.[1];
  if (!repository || !commit) throw new Error('NOTICES_IRS_SOURCE_NOT_FOUND');
  const scalaJs = scalaJsVersion(readFileSync(join(irs, 'factgraph-3.1.0.mjs'), 'utf8'));
  const runtime = llama(root);

  const out = [];
  out.push('# Third-party notices', '');
  out.push('The Private tax-return helper app includes the third-party software below. Each part keeps its own');
  out.push('licence. This file is generated from the licence files themselves by');
  out.push('`node tools/notices/notices.mjs`. Do not edit it by hand.', '');

  out.push('## In the screens', '');
  const texts = new Set([...web.values()].map((p) => p.text));
  if (texts.size !== 1) throw new Error('NOTICES_WEB_LICENCES_DIFFER: list each package on its own');
  const names = WEB_PACKAGES.map(({ name }) => `${name} ${web.get(name).version}`).join(', ');
  const licences = [...new Set([...web.values()].map((p) => p.licence))].join(', ');
  out.push(`### ${names} (${licences})`, '', fence([...texts][0]), '');

  out.push('## In the rules engine', '');
  out.push('### The IRS Tax Withholding Estimator fact graph (public domain, CC0 1.0)', '');
  out.push(`From ${repository}, commit \`${commit}\`, unchanged. The IRS does not endorse, maintain or`);
  out.push('guarantee this code, and it has not reviewed or endorsed this app.', '');
  out.push(`The file \`factgraph-3.1.0.mjs\` was compiled by the IRS with Scala.js ${scalaJs}, so it contains`);
  out.push('compiled parts of the Scala.js runtime and the Scala standard library. Whether those parts need a');
  out.push('notice of their own is an open question for legal review (T-LCH-01).', '');
  out.push(fence(readFileSync(join(irs, 'LICENSE.md'), 'utf8')), '');

  out.push('## In the on-device model runtime', '');
  out.push(`### llama.cpp ${runtime.version} (MIT)`, '', fence(runtime.licence), '');
  for (const entry of runtime.vendor) {
    out.push(`### ${entry.name}, compiled into llama.cpp (${entry.licence})`, '', fence(entry.text), '');
  }

  out.push('## Model files', '');
  out.push('No model file is in a release yet. When a model is chosen, its licence is added here.');
  out.push('`ios/models/models.json` records the licence of each candidate.');
  return `${out.join('\n')}\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(join(ROOT, OUTPUT), buildNotices());
  console.log(`wrote ${OUTPUT}`);
}
