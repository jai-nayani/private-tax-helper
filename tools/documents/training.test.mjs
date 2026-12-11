// Offline checks for the training generator. These tests do not start the renderer.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_OUT, DOCUMENTS_ROOT, buildDocuments, parseArgs, planTraining, trainingOutputFolder } from './generate.mjs';
import { HELD_OUT_LAYOUTS, TRAIN_LAYOUTS } from './split.mjs';
import { drawVariant } from './layouts.mjs';
import { DEFAULT_SEED, buildTrainingValues } from './values.mjs';

const args = { split: 'train', seed: DEFAULT_SEED + 41, count: 72, outDir: join(DOCUMENTS_ROOT, 'train/plan-test') };
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

describe('T-MOB-05c document splits', () => {
  it('keeps every gate PDF and its synthetic ground truth byte-identical', () => {
    const manifest = JSON.parse(readFileSync(join(DEFAULT_OUT, 'manifest.json'), 'utf8'));
    expect(manifest.seed).toBe(DEFAULT_SEED);
    const generated = buildDocuments(DEFAULT_SEED).map(({ pdf, ...doc }) => ({
      id: doc.id, kind: 'pdf', file: `pdf/${doc.id}.pdf`, sha256: hash(pdf),
      layout: doc.layout, pages: doc.pages, forms: doc.forms, others: doc.others,
    }));
    expect(generated).toEqual(manifest.documents.filter(({ kind }) => kind === 'pdf'));
  });

  it('repeats PDF bytes, region truth, image assignments and rendering parameters', () => {
    const a = planTraining(args);
    const b = planTraining(args);
    expect(a).toEqual(b);
    expect(a.primary).toHaveLength(args.count);
    for (const { doc, image } of a.primary) {
      expect(TRAIN_LAYOUTS).toContain(doc.layout);
      if (doc.pages > 1) expect(image).toBeNull();
      if (image?.kind === 'scan') expect(Number.isInteger(image.job.noiseSeed)).toBe(true);
    }
  });

  it('holds out layouts and varies optional boxes even within a trained layout', () => {
    const train = buildTrainingValues({ ...args, count: 500 });
    expect(new Set(train.map(({ layout }) => layout))).toEqual(new Set(TRAIN_LAYOUTS));
    const w2 = train.filter((doc) => doc.layout === 'w2-grid').map((doc) => doc.forms[0].values);
    expect(new Set(w2.map((value) => Object.hasOwn(value, 'box10DependentCare')))).toEqual(new Set([true, false]));
    expect(new Set(w2.map((value) => Object.hasOwn(value, 'box11Nonqualified')))).toEqual(new Set([true, false]));
    const validation = buildTrainingValues({ ...args, split: 'validation', count: 500 });
    expect(new Set(validation.map(({ layout }) => layout))).toEqual(new Set([...TRAIN_LAYOUTS, ...HELD_OUT_LAYOUTS]));
  });

  it('refuses the gate seed and protected destinations', () => {
    expect(() => planTraining({ ...args, seed: DEFAULT_SEED })).toThrow('TRAIN_SEED');
    expect(() => trainingOutputFolder(DEFAULT_OUT)).toThrow('TRAIN_OUT');
    expect(() => trainingOutputFolder(join(DOCUMENTS_ROOT, 'train'))).toThrow('TRAIN_OUT');
    expect(() => trainingOutputFolder(join(DOCUMENTS_ROOT, 'train/../dev'))).toThrow('TRAIN_OUT');
  });

  it('refuses partial arguments, unknown splits and counts above 5000', () => {
    expect(() => parseArgs(['--train', '--seed', '3', '--count', '5'])).toThrow('TRAIN_ARGUMENTS');
    expect(() => parseArgs(['--train', '--split', 'train', '--count', '5'])).toThrow('TRAIN_ARGUMENTS');
    expect(() => parseArgs(['--train', '--split', 'train', '--seed', '3'])).toThrow('TRAIN_ARGUMENTS');
    expect(() => planTraining({ ...args, split: 'other' })).toThrow('TRAIN_SPLIT');
    expect(() => planTraining({ ...args, count: 5001 })).toThrow('TRAIN_COUNT');
  });

  it('draws deterministic variants without changing document values or kinds', () => {
    const plain = planTraining(args);
    const varied = planTraining({ ...args, variety: true });
    expect(varied).toEqual(planTraining({ ...args, variety: true }));
    const traits = ({ primary }) => primary.map(({ doc, image }) => ({
      id: doc.id, layout: doc.layout, values: doc.forms.map((form) => form.values),
      kind: image?.kind ?? 'pdf', job: image?.job,
    }));
    expect(traits(varied)).toEqual(traits(plain));
    expect(plain.primary.every(({ doc }) => !Object.hasOwn(doc, 'variant'))).toBe(true);
    // Every second document (odd index) is varied; the others stay plain, byte for byte.
    varied.primary.forEach(({ doc }, i) => {
      expect(Object.hasOwn(doc, 'variant')).toBe(i % 2 === 1);
      expect(doc.pdf.equals(plain.primary[i].doc.pdf)).toBe(i % 2 === 0);
    });
    expect(new Set(varied.primary.filter(({ doc }) => doc.variant).map(({ doc }) => JSON.stringify(doc.variant))).size).toBeGreaterThan(1);
  });

  it('refuses variety outside the training split and on each held-out layout', () => {
    expect(() => parseArgs(['--variety'])).toThrow('TRAIN_VARIETY');
    expect(() => parseArgs(['--train', '--split', 'validation', '--variety'])).toThrow('TRAIN_VARIETY');
    expect(() => planTraining({ ...args, split: 'validation', variety: true })).toThrow('TRAIN_VARIETY');
    for (const layout of HELD_OUT_LAYOUTS) expect(() => drawVariant(layout, args.seed)).toThrow('VARIANT_LAYOUT');
  });
});

function expectShare(count, total, share, label) {
  expect(Math.abs(count / total - share), label).toBeLessThanOrEqual(0.06);
}

function expectRange(value, min, max, label) {
  expect(value, label).toBeGreaterThanOrEqual(min);
  expect(value, label).toBeLessThanOrEqual(max);
}

function expectPhotoCorners({ id, job, render }, minScale, maxMove) {
  const { canvas, corners } = job;
  const radians = render.tilt * (Math.PI / 180);
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const halfH = canvas[1] / 2;
  const halfW = halfH * 612 / 792;
  const offsets = [[-halfW, -halfH], [halfW, -halfH], [halfW, halfH], [-halfW, halfH]];
  // Find one scale consistent with the rounded metadata and every corner's move limit.
  const rounding = 0.0050001;
  let min = render.pageScale - rounding;
  let max = Math.min(0.90, render.pageScale + rounding);
  let meetsMargin = false;
  corners.forEach((corner, index) => {
    const [x, y] = offsets[index];
    const rotated = [x * cos - y * sin, x * sin + y * cos];
    corner.forEach((coordinate, axis) => {
      expectRange(coordinate, 8, canvas[axis] - 8, `${id} corner ${index}, axis ${axis}`);
      meetsMargin ||= coordinate === 8 || coordinate === canvas[axis] - 8;
      const offset = coordinate - canvas[axis] / 2;
      const room = maxMove[axis] + rounding;
      const a = (offset - room) / rotated[axis];
      const b = (offset + room) / rotated[axis];
      min = Math.max(min, Math.min(a, b));
      max = Math.min(max, Math.max(a, b));
    });
  });
  expect(min, `${id} scale and corner moves`).toBeLessThanOrEqual(max);
  if (render.pageScale < minScale) expect(meetsMargin, `${id} reduced page scale`).toBe(true);
}

describe('T-MOB-05f picture variety', () => {
  const larger = { ...args, seed: 20261217, count: 600 };
  const cli = ['--train', '--split', 'train', '--seed', '3', '--count', '5'];

  it('retains the deterministic default plan with both picture options off', () => {
    const first = planTraining(args);
    expect(planTraining({ ...args, imageMix: undefined, wide: false })).toEqual(first);
    expect(planTraining(args)).toEqual(first);
  });

  it('draws the heavy picture mix with distinct jobs for two views of a PDF', () => {
    const { primary } = planTraining({ ...larger, imageMix: 'heavy' });
    const singlePage = primary.filter(({ doc }) => doc.pages === 1);
    const multiPage = primary.filter(({ doc }) => doc.pages > 1);
    expect(multiPage.length).toBeGreaterThan(0);
    for (const entry of multiPage) expect(entry).toEqual({ doc: entry.doc, image: null });
    expectShare(singlePage.filter(({ image }) => image === null).length, singlePage.length, 0.15, 'PDFs');
    expectShare(singlePage.filter(({ image, second }) => image !== null && second === undefined).length,
      singlePage.length, 0.35, 'one picture');
    expectShare(singlePage.filter(({ second }) => second !== undefined).length, singlePage.length, 0.50, 'two pictures');

    const pictures = [];
    for (const { doc, image, second } of singlePage) {
      if (image === null) {
        expect(second).toBeUndefined();
        continue;
      }
      expect(image.id).toBe(`${doc.id}-${image.kind}`);
      expect(image.source).toBe(doc.id);
      pictures.push(image);
      if (second === undefined) continue;
      expect(second.kind).not.toBe(image.kind);
      expect(second.id).toBe(`${doc.id}-${second.kind}-2`);
      expect(second.source).toBe(doc.id);
      expect(second.job.pdf).toBe(image.job.pdf);
      expect(second.job).not.toEqual({ ...image.job, out: second.job.out });
      pictures.push(second);
    }
    for (const [kind, share] of [['scan', 0.25], ['photo', 0.45], ['folded-photo', 0.30]]) {
      expectShare(pictures.filter((picture) => picture.kind === kind).length, pictures.length, share, kind);
    }
    const ids = [...primary.map(({ doc }) => doc.id), ...pictures.map(({ id }) => id)];
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(pictures.map(({ file }) => file)).size).toBe(pictures.length);
    expect(new Set(pictures.map(({ job }) => job.out)).size).toBe(pictures.length);
    expect(new Set(pictures.map(({ job }) => JSON.stringify(job))).size).toBe(pictures.length);
    for (const { id, kind, file, job, render } of pictures) {
      expect(file).toBe(`images/${id}.jpg`);
      if (kind !== 'scan') continue;
      expect(Number.isInteger(job.noiseSeed)).toBe(true);
      expect(render.noiseSeed).toBe(job.noiseSeed);
    }
  });

  it.each([false, true])('keeps every planned job in range with wide images set to %s', (wide) => {
    const { primary } = planTraining({ ...larger, wide });
    const pictures = primary.flatMap(({ image, second }) => {
      expect(second).toBeUndefined();
      return image === null ? [] : [image];
    });
    const scans = pictures.filter(({ kind }) => kind === 'scan');
    const photos = pictures.filter(({ kind }) => kind !== 'scan');
    expect(scans.length).toBeGreaterThan(0);
    expect(photos.length).toBeGreaterThan(0);
    expect(photos.some(({ kind }) => kind === 'folded-photo')).toBe(true);
    for (const { id, job, render } of pictures) {
      expectRange(job.quality, wide ? 0.60 : 0.8, wide ? 0.90 : 0.8, `${id} JPEG quality`);
      expect(render.quality).toBe(job.quality);
    }
    for (const { id, job, render } of scans) {
      expectRange(Math.abs(render.rotation), 0, wide ? 2.5 : 1.5, `${id} rotation`);
      expectRange(job.blur, 0, wide ? 1 : 0.6, `${id} blur`);
      expectRange(job.noise, 0.02, wide ? 0.07 : 0.05, `${id} noise`);
      for (const lid of job.background) expectRange(lid, wide ? 210 : 222, wide ? 240 : 238, `${id} lid`);
    }
    for (const picture of photos) {
      const { id, job, render } = picture;
      expectRange(Math.abs(render.tilt), 0, wide ? 10 : 8, `${id} tilt`);
      expectRange(render.pageScale, 0, 0.9, `${id} page scale`);
      expectPhotoCorners(picture, wide ? 0.70 : 0.75, wide ? [96, 126] : [64, 84]);
      expectRange(job.blur, 0, wide ? 2 : 1.5, `${id} blur`);
      expectRange(Math.abs(job.brightness), 0, wide ? 0.12 : 0.08, `${id} brightness`);
      expectRange(job.contrast, wide ? 0.85 : 0.90, wide ? 1.20 : 1.15, `${id} contrast`);
      if (picture.kind === 'folded-photo') {
        expectRange(job.fold.position, wide ? 0.25 : 0.30, wide ? 0.75 : 0.70, `${id} fold position`);
        expectRange(job.fold.strength, 0.10, wide ? 0.40 : 0.30, `${id} fold strength`);
      }
    }
    if (wide) {
      expect(scans.some(({ render }) => Math.abs(render.rotation) > 1.5)).toBe(true);
      expect(photos.some(({ render }) => Math.abs(render.tilt) > 8)).toBe(true);
      expect(photos.some(({ job }) => job.blur > 1.5)).toBe(true);
      expect(pictures.some(({ job }) => job.quality !== 0.8)).toBe(true);
    }
  });

  it('keeps the held-out layouts out of the training split with both options enabled', () => {
    const { primary } = planTraining({ ...args, imageMix: 'heavy', wide: true });
    for (const { doc } of primary) expect(TRAIN_LAYOUTS).toContain(doc.layout);
  });

  it('accepts a heavy validation mix and wide training images on their own', () => {
    const validation = ['--train', '--split', 'validation', '--seed', '3', '--count', '5'];
    expect(parseArgs([...validation, '--image-mix', 'heavy'])).toMatchObject({ split: 'validation', imageMix: 'heavy' });
    expect(parseArgs([...cli, '--wide-images'])).toMatchObject({ wide: true });
    expect(planTraining({ ...args, split: 'validation', imageMix: 'heavy' }).primary).toHaveLength(args.count);
  });

  it('refuses invalid picture options in the CLI and in direct planning', () => {
    expect(() => parseArgs([...cli, '--image-mix', 'unknown'])).toThrow('TRAIN_IMAGE_MIX');
    expect(() => parseArgs([...cli, '--image-mix'])).toThrow('TRAIN_IMAGE_MIX');
    expect(() => planTraining({ ...args, imageMix: 'unknown' })).toThrow('TRAIN_IMAGE_MIX');
    expect(() => parseArgs(['--train', '--split', 'validation', '--wide-images'])).toThrow('TRAIN_WIDE_IMAGES');
    expect(() => planTraining({ ...args, split: 'validation', wide: true })).toThrow('TRAIN_WIDE_IMAGES');
    expect(() => parseArgs(['--image-mix', 'heavy'])).toThrow('TRAIN_IMAGE_MIX');
    expect(() => parseArgs(['--wide-images', '--split', 'train'])).toThrow('TRAIN_WIDE_IMAGES');
  });
});
