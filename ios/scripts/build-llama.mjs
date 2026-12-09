// T-MOB-05a (D-128): builds llama.cpp, the model runtime of the iPhone app, from the source archive
// committed in ios/vendor/llama.cpp/. The archive's SHA-256 is checked first; it is unpacked under
// ios/build/, built with its own build-xcframework.sh for the Simulator and for an iPhone, and the
// result goes to ios/Frameworks/llama.xcframework (not committed). GGML_METAL_EMBED_LIBRARY=OFF
// gives a precompiled GPU library inside the framework (D-128 d); that needs Apple's Metal
// Toolchain, which this script never downloads. The build needs no network. A stamp file records
// what was built, so a second run does nothing.
//   node ios/scripts/build-llama.mjs
// Not reviewed or endorsed by the IRS.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
export const ARCHIVE = 'ios/vendor/llama.cpp/llama.cpp-v1.1.1.tar.gz';
export const SUMS = 'ios/vendor/llama.cpp/SHA256SUMS';
export const WORK = 'ios/build/llama.cpp';
export const OUTPUT = 'ios/Frameworks/llama.xcframework';
export const STAMP = 'ios/Frameworks/llama.stamp';

/** The checksum file's entries: each non-empty line is 64 lowercase hex, two spaces, a file name. */
export function parseSums(text) {
  const sums = new Map();
  for (const line of text.split('\n')) {
    if (line === '') continue;
    const match = /^([0-9a-f]{64}) {2}(\S.*)$/.exec(line);
    if (match === null) throw new Error(`BAD_SUMS: ${line}`);
    sums.set(match[2], match[1]);
  }
  return sums;
}

/** What the stamp file holds after a build of the archive with this hash. */
export function stampText(sha256) {
  return `llama.cpp ${sha256} GGML_METAL_EMBED_LIBRARY=OFF ios-sim ios-device\n`;
}

/** The build is done when the stamp names this archive and the framework is there. */
export function isUpToDate({ stamp, sha256, frameworkExists }) {
  return stamp === stampText(sha256) && frameworkExists;
}

/** Whether the output of `xcodebuild -showComponent MetalToolchain` says it is installed. */
export function metalToolchainInstalled(output) {
  return /^Status: installed$/m.test(output);
}

/** The environment of the build: the precompiled GPU library, never the embedded one. */
export function buildEnv(env) {
  return { ...env, GGML_METAL_EMBED_LIBRARY: 'OFF' };
}

function main() {
  const archive = resolve(repoRoot, ARCHIVE);
  const sha256 = createHash('sha256').update(readFileSync(archive)).digest('hex');
  const expected = parseSums(readFileSync(resolve(repoRoot, SUMS), 'utf8')).get('llama.cpp-v1.1.1.tar.gz');
  if (expected !== sha256) {
    process.stderr.write(`LLAMA_ARCHIVE_CHANGED: ${ARCHIVE} has SHA-256 ${sha256}, but ${SUMS} lists ${expected ?? 'nothing'}\n`);
    process.exit(1);
  }

  const output = resolve(repoRoot, OUTPUT);
  const stampFile = resolve(repoRoot, STAMP);
  const stamp = existsSync(stampFile) ? readFileSync(stampFile, 'utf8') : null;
  if (isUpToDate({ stamp, sha256, frameworkExists: existsSync(output) })) {
    process.stdout.write(`llama.xcframework is up to date (${OUTPUT})\n`);
    return;
  }

  const component = execFileSync('xcodebuild', ['-showComponent', 'MetalToolchain'], { encoding: 'utf8' });
  if (!metalToolchainInstalled(component)) {
    process.stderr.write(
      'LLAMA_NO_METAL_TOOLCHAIN: Apple\'s Metal Toolchain is not installed, and the GPU code cannot be precompiled without it.\n'
      + 'Installing it is a download from Apple (about 839 MB) that the owner must approve:\n'
      + '  xcodebuild -downloadComponent MetalToolchain\n',
    );
    process.exit(1);
  }

  const work = resolve(repoRoot, WORK);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  execFileSync('tar', ['-xzf', archive, '-C', work]);
  execFileSync('./build-xcframework.sh', ['ios-sim', 'ios-device'], {
    cwd: join(work, 'llama.cpp-1.1.1'),
    env: buildEnv(process.env),
    stdio: 'inherit',
  });
  rmSync(output, { recursive: true, force: true });
  cpSync(join(work, 'llama.cpp-1.1.1/build-apple/llama.xcframework'), output, { recursive: true });
  writeFileSync(stampFile, stampText(sha256));
  // The unpacked source and its build take about 2 GB and are not needed once the framework is
  // copied; a failed build leaves them in place to be looked at.
  rmSync(work, { recursive: true, force: true });
  process.stdout.write(`built ${OUTPUT}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
