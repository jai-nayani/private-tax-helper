// T-INT-07: buildDocuments(seed), imageJobs(...), and the command line.
// Exports buildDocuments(seed) for tests, and runs the generator when invoked as a script.

import { mkdirSync, rmSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { buildDocuments } from './values.mjs';
import { Pdf, Page, finalizePdf, textWidth } from './pdf.mjs';
import { layoutDocument } from './layouts.mjs';
import { formatCents, formatCentsComma, formatCentsDollarComma } from './values.mjs';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const DEFAULT_OUT = join(repoRoot, 'tests/documents/dev');

/** Convert a Pdf instance to bytes and write to file. */
function writePdf(pdf, file) {
  const bytes = finalizePdf(pdf);
  writeFileSync(file, bytes);
  return bytes;
}

/** Compute SHA-256 of file contents. */
function sha256File(file) {
  const data = readFileSync(file);
  return createHash('sha256').update(data).digest('hex');
}

/** Build a single PDF for a document. Returns { bytes, pages, regions, others, layout }. */
function buildPdf(doc, rng) {
  const { pages, regions, others } = layoutDocument(doc, rng);
  const pdf = new Pdf();
  for (const page of pages) {
    pdf.addPage();
    // We need to copy the page's ops. Since Page is just a container of ops,
    // we can create a new Page and copy ops, but the pdf.mjs Page class doesn't
    // expose a way to do that easily. Let's modify the approach: layouts return
    // Page objects that we can add to the Pdf. But Pdf.addPage() creates its own Page.
    // Instead, let's make the layout functions accept a Pdf instance and draw directly.
  }
  // Actually, let's change the approach: the layout functions will draw onto
  // Page objects we provide. But the current implementation creates new Page instances.
  // Simplest: have layout functions return a Pdf that already has the pages added.
  // But we need the Pdf class to accept pre-made pages. Let's just use a different approach:
  // We'll create a Pdf, then manually set its pages array.

  const pdfDoc = new Pdf();
  // Override the internal pages array
  pdfDoc.pages = pages;
  const bytes = writePdf(pdfDoc, null); // We'll write to file separately

  return { bytes, pages: pages.length, regions, others, layout: doc.layout };
}

/** Actually write the PDF to a file and return bytes. */
function writePdfToFile(doc, rng, outDir) {
  const { pages, regions, others } = layoutDocument(doc, rng);
  const pdf = new Pdf();
  pdf.pages = pages;
  const bytes = finalizePdf(pdf);
  const file = join(outDir, 'pdf', `${doc.id}.pdf`);
  mkdirSync(join(outDir, 'pdf'), { recursive: true });
  writeFileSync(file, bytes);
  return { bytes, pages: pages.length, regions, others, layout: doc.layout };
}

/** Generate image job parameters for a single-page source PDF. */
function imageJobsForSource(doc, layoutResult, rng) {
  // 9 scan, 9 photo, 4 folded-photo across all single-page sources
  // We'll assign kinds in generate.mjs based on a global counter
  return null; // filled in by generate.mjs
}

/** Main generator function. */
export function generate({ seed = 20261202, outDir = DEFAULT_OUT, pdfOnly = false } = {}) {
  // outDir must be inside tests/documents/
  const docsRoot = join(repoRoot, 'tests/documents');
  const resolvedOut = resolve(outDir);
  const resolvedDocs = resolve(docsRoot);
  if (!resolvedOut.startsWith(resolvedDocs)) {
    throw new Error(`--out must be inside tests/documents/, got ${outDir}`);
  }

  // Remove and recreate only that folder
  if (statSync(resolvedOut, { throwIfNoEntry: false })) {
    rmSync(resolvedOut, { recursive: true, force: true });
  }
  mkdirSync(resolvedOut, { recursive: true });

  const docs = buildDocuments(seed);
  const manifest = {
    schemaVersion: 1,
    seed,
    generator: 'tools/documents/generate.mjs',
    documents: [],
  };

  // We need to assign image kinds (9 scan, 9 photo, 4 folded-photo) across
  // all 22 single-page source PDFs (12 W-2 + 5 INT + 5 DIV = 22).
  // The 2 consolidated are 2 pages each, so they don't get images.
  // Total single-page sources: 22. Kinds: 9 scan, 9 photo, 4 folded-photo = 22.

  const singlePageDocs = docs.filter((d) => d.type !== 'consolidated');
  const consolidatedDocs = docs.filter((d) => d.type === 'consolidated');

  // Shuffle the single-page docs to assign kinds randomly but deterministically
  const rng = new (require('./values.mjs').Rng)(seed + 1);
  const shuffled = rng.shuffle([...singlePageDocs]);
  const kinds = [];
  for (let i = 0; i < 9; i++) kinds.push('scan');
  for (let i = 0; i < 9; i++) kinds.push('photo');
  for (let i = 0; i < 4; i++) kinds.push('folded-photo');
  // kinds is already in order; we'll use the shuffled order

  // First pass: build all PDFs, collect layout results
  const pdfResults = new Map();
  for (const doc of docs) {
    const result = writePdfToFile(doc, new (require('./values.mjs').Rng)(seed + doc.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0)), resolvedOut);
    pdfResults.set(doc.id, result);
  }

  // Second pass: create image jobs for single-page sources
  const jobs = [];
  for (let i = 0; i < singlePageDocs.length; i++) {
    const doc = singlePageDocs[i];
    const kind = kinds[i];
    const pdfFile = join(resolvedOut, 'pdf', `${doc.id}.pdf`);
    const outFile = join(resolvedOut, 'images', `${doc.id}-${kind}.jpg`);
    mkdirSync(join(resolvedOut, 'images'), { recursive: true });

    // Build job parameters
    const job = {
      pdf: pdfFile,
      page: 1,
      out: outFile,
      dpi: 150,
      // canvas, background, corners, etc. will be filled below
      quality: 0.8,
    };

    if (kind === 'scan') {
      // scan: canvas = page at 150 dpi; rotation within 1.5 deg; grayscale; blur 0-0.6; noise 0.02-0.05
      const pageW = 612 * 150 / 72; // 1275
      const pageH = 792 * 150 / 72; // 1650
      job.canvas = [Math.round(pageW), Math.round(pageH)];
      job.background = [255, 255, 255];
      // rotation within 1.5 degrees
      const angle = (rng.int(-150, 150) / 100) * Math.PI / 180; // radians
      // For small rotation, corners are slightly rotated
      const cx = pageW / 2;
      const cy = pageH / 2;
      const corners = [
        [0, 0], [pageW, 0], [pageW, pageH], [0, pageH]
      ].map(([x, y]) => {
        const dx = x - cx;
        const dy = y - cy;
        const rx = dx * Math.cos(angle) - dy * Math.sin(angle) + cx;
        const ry = dx * Math.sin(angle) + dy * Math.cos(angle) + cy;
        return [Math.round(rx), Math.round(ry)];
      });
      job.corners = corners;
      job.grayscale = true;
      job.blur = rng.int(0, 60) / 100;
      job.noise = 0.02 + rng.int(0, 30) / 1000;
      job.brightness = 0;
      job.contrast = 1;
      job.fold = null;
    } else if (kind === 'photo') {
      // photo: canvas 1600x2100; perspective quad; page 75-90% of canvas; tilt up to 8 deg; corners moved independently up to 4% of canvas; non-white background; blur 0-1.5; brightness -0.08 to 0.08; contrast 0.9-1.15
      job.canvas = [1600, 2100];
      // background colour not white
      job.background = [
        rng.int(180, 240),
        rng.int(180, 240),
        rng.int(180, 240),
      ];
      // page about 75-90% of canvas
      const scale = 0.75 + rng.int(0, 150) / 1000;
      const pageW = 612 * 150 / 72;
      const pageH = 792 * 150 / 72;
      const targetW = pageW * scale;
      const targetH = pageH * scale;
      // Center on canvas
      const cx = 800;
      const cy = 1050;
      // Base corners
      const base = [
        [cx - targetW / 2, cy - targetH / 2],
        [cx + targetW / 2, cy - targetH / 2],
        [cx + targetW / 2, cy + targetH / 2],
        [cx - targetW / 2, cy + targetH / 2],
      ];
      // Tilt up to 8 degrees
      const tilt = (rng.int(-800, 800) / 100) * Math.PI / 180;
      const tilted = base.map(([x, y]) => {
        const dx = x - cx;
        const dy = y - cy;
        const rx = dx * Math.cos(tilt) - dy * Math.sin(tilt) + cx;
        const ry = dx * Math.sin(tilt) + dy * Math.cos(tilt) + cy;
        return [rx, ry];
      });
      // Move corners independently up to 4% of canvas (64px)
      const maxMove = 64;
      const corners = tilted.map(([x, y]) => [
        Math.round(x + (rng.int(-maxMove, maxMove))),
        Math.round(y + (rng.int(-maxMove, maxMove))),
      ]);
      // Ensure all corners inside canvas
      for (const c of corners) {
        c[0] = Math.max(0, Math.min(1600, c[0]));
        c[1] = Math.max(0, Math.min(2100, c[1]));
      }
      job.corners = corners;
      job.grayscale = false;
      job.blur = rng.int(0, 150) / 100;
      job.noise = 0;
      job.brightness = -0.08 + rng.int(0, 160) / 1000;
      job.contrast = 0.9 + rng.int(0, 250) / 1000;
      job.fold = null;
    } else if (kind === 'folded-photo') {
      // folded-photo: a photo with a fold
      const pageW = 612 * 150 / 72;
      const pageH = 792 * 150 / 72;
      const scale = 0.75 + rng.int(0, 150) / 1000;
      const targetW = pageW * scale;
      const targetH = pageH * scale;
      const cx = 800;
      const cy = 1050;
      const base = [
        [cx - targetW / 2, cy - targetH / 2],
        [cx + targetW / 2, cy - targetH / 2],
        [cx + targetW / 2, cy + targetH / 2],
        [cx - targetW / 2, cy + targetH / 2],
      ];
      const tilt = (rng.int(-800, 800) / 100) * Math.PI / 180;
      const tilted = base.map(([x, y]) => {
        const dx = x - cx;
        const dy = y - cy;
        const rx = dx * Math.cos(tilt) - dy * Math.sin(tilt) + cx;
        const ry = dx * Math.sin(tilt) + dy * Math.cos(tilt) + cy;
        return [rx, ry];
      });
      const maxMove = 64;
      const corners = tilted.map(([x, y]) => [
        Math.round(x + (rng.int(-maxMove, maxMove))),
        Math.round(y + (rng.int(-maxMove, maxMove))),
      ]);
      for (const c of corners) {
        c[0] = Math.max(0, Math.min(1600, c[0]));
        c[1] = Math.max(0, Math.min(2100, c[1]));
      }
      job.canvas = [1600, 2100];
      job.background = [
        rng.int(180, 240),
        rng.int(180, 240),
        rng.int(180, 240),
      ];
      job.corners = corners;
      job.grayscale = false;
      job.blur = rng.int(0, 150) / 100;
      job.noise = 0;
      job.brightness = -0.08 + rng.int(0, 160) / 1000;
      job.contrast = 0.9 + rng.int(0, 250) / 1000;
      // fold: vertical or horizontal crease at 30-70%, strength 0.1-0.3
      const orientation = rng.bool(1, 2) ? 'vertical' : 'horizontal';
      const position = 0.3 + rng.int(0, 400) / 1000;
      const strength = 0.1 + rng.int(0, 200) / 1000;
      job.fold = { orientation, position, strength };
    }

    jobs.push(job);
  }

  // Write jobs JSON to temp file and run photograph.swift
  if (!pdfOnly && jobs.length > 0) {
    const tempDir = mkdirSync(join(tmpdir(), `docgen-${Date.now()}`), { recursive: true });
    const jobsFile = join(tempDir, 'jobs.json');
    writeFileSync(jobsFile, JSON.stringify({ jobs }, null, 2));

    const swiftScript = join(repoRoot, 'tools/documents/photograph.swift');
    execFileSync('xcrun', ['swift', swiftScript, jobsFile], { stdio: 'inherit' });

    rmSync(tempDir, { recursive: true, force: true });
  }

  // Third pass: build manifest
  for (const doc of docs) {
    const result = pdfResults.get(doc.id);
    const pdfFile = join(resolvedOut, 'pdf', `${doc.id}.pdf`);
    const pdfSha = sha256File(pdfFile);

    if (doc.type !== 'consolidated') {
      manifest.documents.push({
        id: doc.id,
        kind: 'pdf',
        file: `pdf/${doc.id}.pdf`,
        sha256: pdfSha,
        layout: result.layout,
        pages: result.pages,
        forms: [{
          form: doc.type,
          values: doc.values,
          regions: result.regions,
        }],
        others: result.others,
      });

      // Find the image for this source
      const imageDoc = manifest.documents.find((d) => d.id.startsWith(doc.id + '-'));
      // Actually images are added separately below
    } else {
      // Consolidated: two forms
      manifest.documents.push({
        id: doc.id,
        kind: 'pdf',
        file: `pdf/${doc.id}.pdf`,
        sha256: pdfSha,
        layout: result.layout,
        pages: result.pages,
        forms: [
          { form: '1099-INT', values: doc.values.int, regions: result.regions },
          { form: '1099-DIV', values: doc.values.div, regions: result.regions },
        ],
        others: result.others,
      });
    }
  }

  // Add image entries to manifest
  for (let i = 0; i < singlePageDocs.length; i++) {
    const doc = singlePageDocs[i];
    const kind = kinds[i];
    const imageFile = join(resolvedOut, 'images', `${doc.id}-${kind}.jpg`);
    const imageSha = sha256File(imageFile);
    const stat = statSync(imageFile);

    // Read JPEG dimensions from SOF marker
    const buf = readFileSync(imageFile);
    let width = 0, height = 0;
    for (let j = 0; j < buf.length - 1; j++) {
      if (buf[j] === 0xFF && buf[j + 1] === 0xC0) {
        // SOF0 marker
        height = buf.readUInt16BE(j + 3);
        width = buf.readUInt16BE(j + 5);
        break;
      }
    }

    // Find the job for corners and render params
    const job = jobs[i];

    manifest.documents.push({
      id: `${doc.id}-${kind}`,
      kind,
      file: `images/${doc.id}-${kind}.jpg`,
      sha256: imageSha,
      source: doc.id,
      page: 1,
      width,
      height,
      corners: job.corners,
      render: {
        dpi: job.dpi,
        canvas: job.canvas,
        background: job.background,
        grayscale: job.grayscale,
        blur: job.blur,
        noise: job.noise,
        brightness: job.brightness,
        contrast: job.contrast,
        fold: job.fold,
        quality: job.quality,
      },
    });
  }

  // Write manifest
  const manifestFile = join(resolvedOut, 'manifest.json');
  writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');

  console.log(`Generated ${docs.length} PDFs and ${singlePageDocs.length} images in ${resolvedOut}`);
  return { outDir: resolvedOut, manifest };
}

/** buildDocuments(seed) for tests - returns documents in memory with PDF bytes. */
export function buildDocumentsForTest(seed = 20261202) {
  const docs = buildDocuments(seed);
  const results = [];
  for (const doc of docs) {
    const docRng = new (require('./values.mjs').Rng)(seed + doc.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0));
    const { pages, regions, others } = layoutDocument(doc, docRng);
    const pdf = new Pdf();
    pdf.pages = pages;
    const bytes = finalizePdf(pdf);
    results.push({
      ...doc,
      pdfBytes: bytes,
      pages: pages.length,
      regions,
      others,
    });
  }
  return results;
}

// Command line
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let seed = 20261202;
  let outDir = DEFAULT_OUT;
  let pdfOnly = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--seed' && i + 1 < args.length) {
      seed = parseInt(args[++i], 10);
    } else if (args[i] === '--out' && i + 1 < args.length) {
      outDir = args[++i];
    } else if (args[i] === '--pdf-only') {
      pdfOnly = true;
    }
  }
  generate({ seed, outDir, pdfOnly });
}
