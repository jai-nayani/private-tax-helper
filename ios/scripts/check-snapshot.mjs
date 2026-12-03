// T-MOB-09 (D-123 g): iOS saves a picture of the screen for the app switcher when the app leaves
// the foreground, and keeps that file in the app's own folder after the app closes. While the app
// is not active, the screen is a plain cover (an opaque view of the system background, nothing
// else), so every such picture must be one solid colour. This decodes the snapshot files iOS
// wrote during the UI tests and fails unless each is one solid colour within the tolerance.
// It runs only after a test run, on the Simulator, against the app's own data container:
//   the snapshots are under <data>/Library/SplashBoard/Snapshots/sceneID:*/  (and downscaled/)
//   the launch images under com.example.privatetaxhelper - {DEFAULT GROUP}/ are not snapshots
//   sips -s format bmp decodes a .ktx into an uncompressed 24-bit BMP
// The pure parts (readBmp, solidColour, snapshotsAfter) are tested offline in
// ios/tests/check-snapshot.test.mjs, with no Xcode, simctl or sips.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

export const BUNDLE_ID = 'com.example.privatetaxhelper';
export const TOLERANCE = 2;

/**
 * Reads an uncompressed 24-bit BMP into { width, height, pixels }, with rows top to bottom and
 * each pixel as [red, green, blue]. sips writes the pixel data at the offset in bytes 10-13
 * (54 here), the width in bytes 18-21, and the height in bytes 22-25 as a signed integer:
 * negative means the rows run top to bottom, positive means bottom to top. Each row is padded to
 * a multiple of 4 bytes, and each pixel is stored blue, green, red.
 */
export function readBmp(buffer) {
  if (buffer.length < 34) throw new Error('not a BMP: shorter than its header');
  if (buffer.readUInt16LE(0) !== 0x4d42) throw new Error('not a BMP: the magic is not BM');
  // Bits per pixel (bytes 28-29) and compression (bytes 30-33): any other layout would be misread.
  if (buffer.readUInt16LE(28) !== 24 || buffer.readUInt32LE(30) !== 0) throw new Error('not an uncompressed 24-bit BMP');
  const offset = buffer.readUInt32LE(10);
  const width = buffer.readUInt32LE(18);
  const signedHeight = buffer.readInt32LE(22);
  const height = Math.abs(signedHeight);
  if (width === 0 || height === 0) throw new Error('not a BMP: zero width or height');
  const rowBytes = width * 3;
  const paddedRow = rowBytes + ((4 - (rowBytes % 4)) % 4);
  if (buffer.length < offset + height * paddedRow) throw new Error('not a BMP: the pixel data is shorter than the header says');
  const pixels = [];
  for (let row = 0; row < height; row++) {
    const fileRow = signedHeight < 0 ? row : height - 1 - row;
    const start = offset + fileRow * paddedRow;
    for (let x = 0; x < width; x++) {
      const i = start + x * 3;
      pixels.push([buffer[i + 2], buffer[i + 1], buffer[i]]);
    }
  }
  return { width, height, pixels };
}

/**
 * The most common colour of the image, and whether every pixel is within the tolerance of it in
 * each channel. The colour is the one that appears most often (the first on a tie), so a screen
 * that shows anything but one flat colour fails.
 */
export function solidColour(image, tolerance) {
  const counts = new Map();
  for (const pixel of image.pixels) counts.set(pixel.join(','), (counts.get(pixel.join(',')) ?? 0) + 1);
  let key = null;
  let most = -1;
  for (const [candidate, count] of counts) if (count > most) { most = count; key = candidate; }
  const colour = key === null ? [0, 0, 0] : key.split(',').map(Number);
  const solid = image.pixels.every((pixel) => pixel.every((value, channel) => Math.abs(value - colour[channel]) <= tolerance));
  return { colour, solid };
}

/**
 * From a list of { path, mtimeMs }, the .ktx files under a "sceneID:" folder (including its
 * downscaled/ folder) that were modified after since. Older files, non-.ktx files and the
 * {DEFAULT GROUP} launch images are dropped.
 */
export function snapshotsAfter(entries, since) {
  return entries
    .filter(({ path, mtimeMs }) => path.endsWith('.ktx') && mtimeMs > since)
    .filter(({ path }) => path.split(/[\\/]/).some((segment) => segment.startsWith('sceneID:')))
    .map(({ path }) => path)
    .sort();
}

/** Every .ktx under dir (recursively), with its modification time, as { path, mtimeMs }. */
function ktxEntries(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    const stat = statSync(path);
    return stat.isDirectory() ? ktxEntries(path) : name.endsWith('.ktx') ? [{ path, mtimeMs: stat.mtimeMs }] : [];
  });
}

/**
 * Checks that the snapshots iOS took of this simulator's app after since are all one solid
 * colour. Finds the app's data container with `xcrun simctl`, lists the .ktx files under the
 * app's sceneID: snapshot folder, including its downscaled/ copy, that were modified after
 * since, decodes each with sips into a new temporary folder (never inside the repository), and
 * fails unless each is one solid colour within the tolerance. Returns what it checked (the
 * count, the pixel sizes and the colour) and, for a failure, the reason and the path of the
 * decoded image, which is kept so it can be looked at.
 */
export function checkSnapshots({ udid, since }) {
  const data = execFileSync('xcrun', ['simctl', 'get_app_container', udid, BUNDLE_ID, 'data'], { encoding: 'utf8' }).trim();
  const snapshotsDir = join(data, 'Library', 'SplashBoard', 'Snapshots');
  const entries = existsSync(snapshotsDir) ? ktxEntries(snapshotsDir) : [];
  const selected = snapshotsAfter(entries, since);
  if (selected.length === 0) {
    return { ok: false, count: 0, images: [], reason: 'no snapshot was taken, so the check could not tell' };
  }
  const temp = mkdtempSync(join(tmpdir(), 'check-snapshot-'));
  const images = [];
  let decoded = null;
  let error = null;
  for (const path of selected) {
    decoded = join(temp, `${basename(path).replace(/\.ktx$/, '')}-${images.length}.bmp`);
    try {
      execFileSync('sips', ['-s', 'format', 'bmp', path, '--out', decoded], { stdio: ['ignore', 'pipe', 'pipe'] });
      const image = readBmp(readFileSync(decoded));
      const { colour, solid } = solidColour(image, TOLERANCE);
      images.push({ path, width: image.width, height: image.height, colour });
      if (!solid) { error = `the screen is not one solid colour (tolerance ${TOLERANCE})`; break; }
    } catch (caught) {
      error = `could not check the snapshot: ${caught.message}`;
      break;
    }
  }
  if (error === null) {
    rmSync(temp, { recursive: true, force: true });
    return { ok: true, count: images.length, images };
  }
  return { ok: false, count: images.length, images, reason: error, decoded };
}

const rgb = (colour) => `rgb(${colour[0]}, ${colour[1]}, ${colour[2]})`;

/** Prints the result of checkSnapshots and returns false if anything was found. */
export function report(result) {
  if (result.ok) {
    const lines = result.images.map((image) =>
      `  ${image.path}: ${image.width}x${image.height}, one solid colour (${rgb(image.colour)})`);
    process.stdout.write(`check-snapshot: ${result.count} snapshot(s) are one solid colour (tolerance ${TOLERANCE}):\n${lines.join('\n')}\n`);
    return true;
  }
  const extra = result.decoded ? `\n  look at: ${result.decoded}` : '';
  process.stderr.write(`check-snapshot: the app's screen is in the app-switcher snapshot (D-123 g):\n  ${result.reason}${extra}\n`);
  return false;
}
