// T-INT-07: builds the synthetic document set: the PDFs, the photo and scan jobs for
// photograph.swift, and manifest.json with the ground truth.
//   node tools/documents/generate.mjs [--seed N] [--out DIR] [--pdf-only]

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layoutDocument } from './layouts.mjs';
import { Pdf } from './pdf.mjs';
import { AMOUNT_FORMATS, DEFAULT_SEED, Rng, buildValues } from './values.mjs';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
export const DOCUMENTS_ROOT = join(repoRoot, 'tests/documents');
export const DEFAULT_OUT = join(DOCUMENTS_ROOT, 'dev');
const PHOTOGRAPH = join(repoRoot, 'tools/documents/photograph.swift');

/** One image per single-page source: 9 scans, 9 photos, 4 folded photos. */
export const IMAGE_KINDS = Object.freeze([
  ...Array(9).fill('scan'), ...Array(9).fill('photo'), ...Array(4).fill('folded-photo'),
]);

const DPI = 150;
const PAGE_PX = [(612 * DPI) / 72, (792 * DPI) / 72];
const round2 = (v) => Math.round(v * 100) / 100;

/** Each document's own generator for its printed identifiers. */
const documentRng = (seed, index) => new Rng((seed + Math.imul(index + 1, 0x9e3779b1)) >>> 0);

/**
 * The documents in memory: { id, layout, pages, forms: [{ form, values, regions }], others, pdf }.
 * The same seed gives the same bytes.
 */
export function buildDocuments(seed = DEFAULT_SEED) {
  return buildValues(seed).map((doc, index) => {
    const drawn = layoutDocument(doc, { rng: documentRng(seed, index), format: AMOUNT_FORMATS[index % AMOUNT_FORMATS.length] });
    return {
      id: doc.id,
      layout: doc.layout,
      pages: drawn.pages.length,
      forms: drawn.forms.map((f, i) => ({ form: f.form, values: doc.forms[i].values, regions: f.regions })),
      others: drawn.others,
      pdf: new Pdf(drawn.pages).toBytes(),
    };
  });
}

/** The page's corners (top-left, top-right, bottom-right, bottom-left) rotated about (cx, cy). */
function corners(cx, cy, halfW, halfH, degrees, scale = 1) {
  const a = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  return [[-halfW, -halfH], [halfW, -halfH], [halfW, halfH], [-halfW, halfH]]
    .map(([dx, dy]) => [cx + scale * (dx * cos - dy * sin), cy + scale * (dx * sin + dy * cos)]);
}

/** A flatbed scan: the page on a light lid with a 4% margin, turned at most 1.5 degrees. */
function scanJob(rng) {
  const canvas = PAGE_PX.map((v) => Math.round(v * 1.08));
  const lid = rng.int(222, 238);
  const rotation = rng.int(-150, 150) / 100;
  return {
    canvas,
    background: [lid, lid, lid],
    corners: corners(canvas[0] / 2, canvas[1] / 2, PAGE_PX[0] / 2, PAGE_PX[1] / 2, rotation),
    grayscale: true,
    blur: rng.int(0, 60) / 100,
    noise: rng.int(20, 50) / 1000,
    brightness: 0,
    contrast: 1,
    fold: null,
    extra: { rotation },
  };
}

/**
 * A photo: the page about 75 to 90% of the canvas height, tilted at most 8 degrees, each corner
 * moved on its own by up to 4% of the canvas. The page's scale is lowered, never a corner moved,
 * when a corner would leave the canvas.
 */
function photoJob(rng, folded) {
  const canvas = [1600, 2100];
  const margin = 8;
  const wanted = rng.int(750, 900) / 1000;
  const tilt = rng.int(-800, 800) / 100;
  const moves = [0, 1, 2, 3].map(() => [rng.int(-64, 64), rng.int(-84, 84)]);
  const unit = corners(0, 0, (canvas[1] * 612) / 792 / 2, canvas[1] / 2, tilt);
  let scale = wanted;
  unit.forEach(([ux, uy], i) => {
    for (const [u, m, size] of [[ux, moves[i][0], canvas[0]], [uy, moves[i][1], canvas[1]]]) {
      const centre = size / 2;
      const limit = u > 0 ? (size - margin - centre - m) / u : (margin - centre - m) / u;
      scale = Math.min(scale, limit);
    }
  });
  const placed = unit.map(([ux, uy], i) => [canvas[0] / 2 + scale * ux + moves[i][0], canvas[1] / 2 + scale * uy + moves[i][1]]);
  return {
    canvas,
    background: [rng.int(70, 190), rng.int(70, 190), rng.int(70, 190)],
    corners: placed,
    grayscale: false,
    blur: rng.int(0, 150) / 100,
    noise: 0,
    brightness: rng.int(-80, 80) / 1000,
    contrast: rng.int(900, 1150) / 1000,
    fold: folded
      ? { orientation: rng.pick(['vertical', 'horizontal']), position: rng.int(300, 700) / 1000, strength: rng.int(100, 300) / 1000 }
      : null,
    extra: { tilt, pageScale: round2(scale) },
  };
}

/**
 * One image job per single-page document, kinds shuffled by the seeded generator:
 * [{ id, source, kind, file, job, render }].
 */
export function imageJobs(docs, seed, outDir) {
  const rng = new Rng((seed ^ 0x5bd1e995) >>> 0);
  const sources = docs.filter((d) => d.pages === 1);
  if (sources.length !== IMAGE_KINDS.length) {
    throw new Error(`${sources.length} single-page documents for ${IMAGE_KINDS.length} images`);
  }
  const kinds = rng.shuffle(IMAGE_KINDS);
  return sources.map((doc, i) => {
    const kind = kinds[i];
    const { extra, ...params } = kind === 'scan' ? scanJob(rng) : photoJob(rng, kind === 'folded-photo');
    params.corners = params.corners.map((c) => c.map(round2));
    for (const [x, y] of params.corners) {
      if (!(x >= 0 && x <= params.canvas[0] && y >= 0 && y <= params.canvas[1])) {
        throw new Error(`${doc.id}: corner ${x},${y} outside the ${params.canvas.join('x')} canvas`);
      }
    }
    const id = `${doc.id}-${kind}`;
    const file = `images/${id}.jpg`;
    const job = { pdf: join(outDir, 'pdf', `${doc.id}.pdf`), page: 1, out: join(outDir, file), dpi: DPI, ...params, quality: 0.8 };
    const { corners: placed, ...settings } = params;
    return { id, source: doc.id, kind, file, job, corners: placed, render: { dpi: DPI, ...settings, quality: 0.8, ...extra } };
  });
}

/** Width and height from a JPEG's start-of-frame marker. */
export function jpegSize(bytes) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('not a JPEG');
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) throw new Error(`JPEG marker expected at byte ${i}`);
    const marker = bytes[i + 1];
    const length = bytes.readUInt16BE(i + 2);
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) return { width: bytes.readUInt16BE(i + 7), height: bytes.readUInt16BE(i + 5) };
    i += 2 + length;
  }
  throw new Error('no start-of-frame marker');
}

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** The output folder, which must be a folder inside tests/documents/. */
export function outputFolder(outDir) {
  const out = resolve(outDir);
  const rel = relative(DOCUMENTS_ROOT, out);
  if (rel === '' || rel.startsWith('..') || isAbsolute(rel)) {
    throw new Error(`--out must be a folder inside tests/documents/, not ${outDir}`);
  }
  return out;
}

export function generate({ seed = DEFAULT_SEED, outDir = DEFAULT_OUT, pdfOnly = false } = {}) {
  const out = outputFolder(outDir);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'pdf'), { recursive: true });

  const docs = buildDocuments(seed);
  for (const doc of docs) writeFileSync(join(out, 'pdf', `${doc.id}.pdf`), doc.pdf);

  const images = pdfOnly ? [] : imageJobs(docs, seed, out);
  if (images.length > 0) {
    mkdirSync(join(out, 'images'));
    const work = mkdtempSync(join(tmpdir(), 'docgen-'));
    try {
      const jobsFile = join(work, 'jobs.json');
      writeFileSync(jobsFile, JSON.stringify({ jobs: images.map((image) => image.job) }, null, 2));
      execFileSync('xcrun', ['swift', PHOTOGRAPH, jobsFile], { stdio: 'inherit' });
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }

  const manifest = {
    schemaVersion: 1,
    seed,
    generator: 'tools/documents/generate.mjs',
    documents: [
      ...docs.map((doc) => ({
        id: doc.id,
        kind: 'pdf',
        file: `pdf/${doc.id}.pdf`,
        sha256: sha256(doc.pdf),
        layout: doc.layout,
        pages: doc.pages,
        forms: doc.forms,
        others: doc.others,
      })),
      ...images.map((image) => {
        const bytes = readFileSync(join(out, image.file));
        const { width, height } = jpegSize(bytes);
        return {
          id: image.id,
          kind: image.kind,
          file: image.file,
          sha256: sha256(bytes),
          source: image.source,
          page: 1,
          width,
          height,
          corners: image.corners,
          render: image.render,
        };
      }),
    ],
  };
  writeFileSync(join(out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`${docs.length} PDFs and ${images.length} images in ${relative(repoRoot, out)}`);
  return manifest;
}

function parseArgs(args) {
  const options = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--pdf-only') options.pdfOnly = true;
    else if (arg === '--seed' && /^\d+$/.test(args[i + 1] ?? '')) options.seed = Number(args[++i]);
    else if (arg === '--out' && args[i + 1]) options.outDir = args[++i];
    else throw new Error(`unknown or incomplete option: ${arg}\nusage: generate.mjs [--seed N] [--out DIR] [--pdf-only]`);
  }
  return options;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generate(parseArgs(process.argv.slice(2)));
}
