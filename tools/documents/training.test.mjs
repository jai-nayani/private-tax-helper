// Offline checks for T-MOB-05c; tests do not start the image renderer.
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
