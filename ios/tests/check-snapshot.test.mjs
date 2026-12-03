// T-MOB-09 (D-123 g): the check that the app-switcher snapshot is the plain cover
// (ios/scripts/check-snapshot.mjs), on BMP images built in the test. Runs offline, without
// Xcode, simctl or sips.
import { describe, expect, it } from 'vitest';
import { readBmp, snapshotsAfter, solidColour } from '../scripts/check-snapshot.mjs';

/** The bytes of an uncompressed 24-bit BMP, from rows of [red, green, blue], top to bottom. */
function bmp(rows, { bottomUp = false } = {}) {
  const height = rows.length;
  const width = rows[0] === undefined ? 0 : rows[0].length;
  const rowBytes = width * 3;
  const paddedRow = rowBytes + ((4 - (rowBytes % 4)) % 4);
  const stored = bottomUp ? [...rows].reverse() : rows;
  const pixels = Buffer.alloc(height * paddedRow);
  for (let row = 0; row < height; row++) {
    for (let x = 0; x < width; x++) {
      const [red, green, blue] = stored[row][x];
      const i = row * paddedRow + x * 3;
      pixels[i] = blue;
      pixels[i + 1] = green;
      pixels[i + 2] = red;
    }
  }
  const header = Buffer.alloc(54);
  header.write('BM', 0, 'latin1');
  header.writeUInt32LE(54, 10);
  header.writeUInt32LE(40, 14);
  header.writeUInt32LE(width, 18);
  header.writeInt32LE(bottomUp ? height : -height, 22);
  header.writeUInt16LE(1, 26);
  header.writeUInt16LE(24, 28);
  return Buffer.concat([header, pixels]);
}

/** height rows of width, every pixel the given colour. */
const solidRows = (width, height, colour) =>
  Array.from({ length: height }, () => Array.from({ length: width }, () => [...colour]));

describe('readBmp', () => {
  it('reads a top-down image, top to bottom, as red, green, blue', () => {
    const image = readBmp(bmp(solidRows(4, 3, [120, 130, 140])));
    expect(image.width).toBe(4);
    expect(image.height).toBe(3);
    expect(image.pixels.every((pixel) => pixel.join(',') === '120,130,140')).toBe(true);
  });
  // Three pixels a row, each different: 9 bytes of pixels, padded to 12.
  const DISTINCT = [
    [[10, 20, 30], [40, 50, 60], [70, 80, 90]],
    [[11, 21, 31], [41, 51, 61], [71, 81, 91]],
  ];
  it('reads a width whose rows need padding', () => {
    const bytes = bmp(DISTINCT);
    expect(bytes.length).toBe(54 + 2 * 12);
    const image = readBmp(bytes);
    expect(image.width).toBe(3);
    expect(image.height).toBe(2);
    expect(image.pixels).toEqual(DISTINCT.flat());
  });
  it('reads a bottom-up image (positive height) in the right row order', () => {
    const image = readBmp(bmp(DISTINCT, { bottomUp: true }));
    expect(image.pixels).toEqual(DISTINCT.flat());
  });
  it('refuses a BMP that is not uncompressed 24-bit', () => {
    const thirtyTwo = bmp(DISTINCT);
    thirtyTwo.writeUInt16LE(32, 28);
    expect(() => readBmp(thirtyTwo)).toThrow(/24-bit/);
    const compressed = bmp(DISTINCT);
    compressed.writeUInt32LE(3, 30);
    expect(() => readBmp(compressed)).toThrow(/24-bit/);
  });
});

describe('solidColour', () => {
  it('passes one solid image, with its colour', () => {
    const { colour, solid } = solidColour(readBmp(bmp(solidRows(4, 3, [120, 130, 140]))), 2);
    expect(colour).toEqual([120, 130, 140]);
    expect(solid).toBe(true);
  });
  it('fails when one pixel is three levels off', () => {
    const rows = solidRows(4, 3, [120, 130, 140]);
    rows[0][0] = [123, 130, 140];
    expect(solidColour(readBmp(bmp(rows)), 2).solid).toBe(false);
  });
  it('fails a striped image', () => {
    const rows = solidRows(4, 1, [0, 0, 0]).concat(solidRows(4, 1, [255, 255, 255]));
    expect(solidColour(readBmp(bmp(rows)), 2).solid).toBe(false);
  });
});

describe('snapshotsAfter', () => {
  it('keeps the sceneID: and downscaled files newer than since, and drops the rest', () => {
    const base = '/container/Library/SplashBoard/Snapshots';
    const entries = [
      { path: `${base}/sceneID:com.example.privatetaxhelper-1/abc@3x.ktx`, mtimeMs: 100 },
      { path: `${base}/sceneID:com.example.privatetaxhelper-1/downscaled/abc@3x.ktx`, mtimeMs: 100 },
      { path: `${base}/sceneID:com.example.privatetaxhelper-1/old.ktx`, mtimeMs: 5 },
      { path: `${base}/sceneID:com.example.privatetaxhelper-1/notes.txt`, mtimeMs: 100 },
      { path: `${base}/com.example.privatetaxhelper - {DEFAULT GROUP}/launch@3x.ktx`, mtimeMs: 100 },
    ];
    expect(snapshotsAfter(entries, 10)).toEqual([
      `${base}/sceneID:com.example.privatetaxhelper-1/abc@3x.ktx`,
      `${base}/sceneID:com.example.privatetaxhelper-1/downscaled/abc@3x.ktx`,
    ]);
  });
});
