// T-INT-07: builds the synthetic document set: the PDFs, the photo and scan jobs for
// photograph.swift, and manifest.json with the ground truth.
//   node tools/documents/generate.mjs [--seed N] [--out DIR] [--pdf-only]
//   node tools/documents/generate.mjs --train --split train|validation --seed N --count K --out tests/documents/train/NAME [--variety]

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { drawVariant, layoutDocument } from './layouts.mjs';
import { Pdf } from './pdf.mjs';
import { AMOUNT_FORMATS, DEFAULT_SEED, Rng, buildTrainingValues, buildValues, layoutsForSplit } from './values.mjs';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
export const DOCUMENTS_ROOT = join(repoRoot, 'tests/documents');
export const DEFAULT_OUT = join(DOCUMENTS_ROOT, 'dev');
const TRAIN_ROOT = join(DOCUMENTS_ROOT, 'train');
const PHOTOGRAPH = join(repoRoot, 'tools/documents/photograph.swift');

/** One image per single-page source: 9 scans, 9 photos, 4 folded photos. */
export const IMAGE_KINDS = Object.freeze([
  ...Array(9).fill('scan'), ...Array(9).fill('photo'), ...Array(4).fill('folded-photo'),
]);

const DPI = 150;
const PAGE_PX = [(612 * DPI) / 72, (792 * DPI) / 72];
const round2 = (v) => Math.round(v * 100) / 100;

/** Each document's own generator for its printed identifiers. */
const documentSeed = (seed, index) => (seed + Math.imul(index + 1, 0x9e3779b1)) >>> 0;

/**
 * The documents in memory: { id, layout, pages, forms: [{ form, values, regions }], others, pdf }.
 * The same seed gives the same bytes.
 */
export function buildDocuments(seed = DEFAULT_SEED) {
  return drawDocuments(buildValues(seed), seed);
}

function drawDocuments(docs, seed, variety = false) {
  return docs.map((doc, index) => {
    const perDocument = documentSeed(seed, index);
    // D-130 (h): every second training document keeps its plain layout, so the trained
    // templates stay in the data beside their variants.
    const variant = variety && index % 2 === 1 ? drawVariant(doc.layout, perDocument) : undefined;
    const drawn = layoutDocument(doc, { rng: new Rng(perDocument), format: AMOUNT_FORMATS[index % AMOUNT_FORMATS.length], variant });
    return {
      id: doc.id,
      layout: doc.layout,
      pages: drawn.pages.length,
      forms: drawn.forms.map((f, i) => ({ form: f.form, values: doc.forms[i].values, regions: f.regions })),
      others: drawn.others,
      pdf: new Pdf(drawn.pages).toBytes(),
      ...(variant === undefined ? {} : { variant }),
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
  return sources.map((doc, i) => imageJob(doc, kinds[i], rng, outDir));
}

function imageJob(doc, kind, rng, outDir) {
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
  renderImages(images, out);

  const manifest = {
    schemaVersion: 1,
    seed,
    generator: 'tools/documents/generate.mjs',
    documents: [
      ...docs.map(pdfEntry),
      ...images.map((image) => imageEntry(image, out)),
    ],
  };
  writeFileSync(join(out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`${docs.length} PDFs and ${images.length} images in ${relative(repoRoot, out)}`);
  return manifest;
}

function renderImages(images, out) {
  if (images.length === 0) return;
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

function pdfEntry(doc) {
  return {
    id: doc.id, kind: 'pdf', file: `pdf/${doc.id}.pdf`, sha256: sha256(doc.pdf),
    layout: doc.layout, pages: doc.pages, forms: doc.forms, others: doc.others,
    ...(doc.variant === undefined ? {} : { variant: doc.variant }),
  };
}

function imageEntry(image, out, variant) {
  const bytes = readFileSync(join(out, image.file));
  const { width, height } = jpegSize(bytes);
  return {
    id: image.id, kind: image.kind, file: image.file, sha256: sha256(bytes), source: image.source,
    page: 1, width, height, corners: image.corners, render: image.render,
    ...(variant === undefined ? {} : { variant }),
  };
}

export function trainingOutputFolder(outDir) {
  const out = typeof outDir === 'string' ? resolve(outDir) : '';
  if (!out.startsWith(`${TRAIN_ROOT}${sep}`)) throw new Error('TRAIN_OUT: --out must be inside tests/documents/train/');
  let current = DOCUMENTS_ROOT;
  for (const part of relative(DOCUMENTS_ROOT, out).split(sep)) {
    current = join(current, part);
    if (lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error(`TRAIN_OUT: symbolic link at ${current}`);
    }
  }
  return out;
}

/** Plan the PDFs and image jobs without starting the renderer. */
export function planTraining({ split, seed, count, outDir, variety = false }) {
  if (variety && split !== 'train') throw new Error('TRAIN_VARIETY: --variety requires --train --split train');
  const out = trainingOutputFolder(outDir);
  const docs = drawDocuments(buildTrainingValues({ split, seed, count }), seed, variety);
  const rng = new Rng((seed ^ 0x5bd1e995) >>> 0);
  const primary = docs.map((doc) => {
    if (doc.pages > 1) return { doc, image: null };
    const roll = rng.int(1, 10);
    const kind = roll <= 5 ? 'pdf' : roll <= 7 ? 'scan' : roll <= 9 ? 'photo' : 'folded-photo';
    if (kind === 'pdf') return { doc, image: null };
    const image = imageJob(doc, kind, rng, out);
    if (kind === 'scan') {
      const noiseSeed = rng.next();
      image.job.noiseSeed = noiseSeed;
      image.render.noiseSeed = noiseSeed;
    }
    return { doc, image };
  });
  return { out, primary };
}

export function generateTraining({ split, seed, count, outDir, variety = false }) {
  const { out, primary } = planTraining({ split, seed, count, outDir, variety });
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'pdf'), { recursive: true });
  for (const { doc } of primary) writeFileSync(join(out, 'pdf', `${doc.id}.pdf`), doc.pdf);
  renderImages(primary.flatMap(({ image }) => image === null ? [] : [image]), out);
  const manifest = {
    schemaVersion: 1, seed, generator: 'tools/documents/generate.mjs', split, count,
    layouts: layoutsForSplit(split),
    ...(variety ? { variety: true } : {}),
    documents: primary.map(({ doc, image }) => image === null ? pdfEntry(doc) : imageEntry(image, out, doc.variant)),
    // Backing PDF entries supply photo truth using the dev manifest's source reference.
    // The reader visits only documents, so each form is measured in its sampled kind once.
    sources: primary.filter(({ image }) => image !== null).map(({ doc }) => pdfEntry(doc)),
  };
  writeFileSync(join(out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`${count} ${split} documents in ${relative(repoRoot, out)}`);
  return manifest;
}

export function parseArgs(args) {
  const options = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--pdf-only') options.pdfOnly = true;
    else if (arg === '--train') options.train = true;
    else if (arg === '--variety') options.variety = true;
    else if (arg === '--split' && args[i + 1]) options.split = args[++i];
    else if (arg === '--count' && /^\d+$/.test(args[i + 1] ?? '')) options.count = Number(args[++i]);
    else if (arg === '--seed' && /^\d+$/.test(args[i + 1] ?? '')) options.seed = Number(args[++i]);
    else if (arg === '--out' && args[i + 1]) options.outDir = args[++i];
    else throw new Error(`unknown or incomplete option: ${arg}\nusage: generate.mjs [--seed N] [--out DIR] [--pdf-only], or --train --split train|validation --seed N --count K --out DIR [--variety]`);
  }
  if (options.variety && (!options.train || options.split !== 'train')) {
    throw new Error('TRAIN_VARIETY: --variety requires --train --split train');
  }
  if (options.train) {
    if (options.split === undefined || options.seed === undefined || options.count === undefined) {
      throw new Error('TRAIN_ARGUMENTS: --train requires --split, --seed and --count');
    }
    if (options.pdfOnly) throw new Error('TRAIN_ARGUMENTS: --pdf-only does not apply to --train');
  } else if (options.split !== undefined || options.count !== undefined) {
    throw new Error('TRAIN_ARGUMENTS: --split and --count require --train');
  }
  return options;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = parseArgs(process.argv.slice(2));
  if (options.train) generateTraining(options);
  else generate(options);
}
