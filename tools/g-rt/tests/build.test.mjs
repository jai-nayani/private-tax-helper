// T-MOB-05b: the measurement set (tools/g-rt/build.mjs): its bytes, its documents and its pages.
// The copy of the documents is made in a temporary folder. Offline. Synthetic data only.
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildSet, loadManifest, setJson } from '../build.mjs';
import { readUserTemplate } from '../prompts.mjs';

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const text = setJson();
const set = JSON.parse(text);
const manifest = loadManifest();

describe('the measurement set', () => {
  it('is the same bytes on every build, and has no web address in it', () => {
    expect(setJson()).toBe(text);
    expect(text).not.toMatch(/https?:\/\//);
    const first = buildSet(mkdtempSync(join(tmpdir(), 'g-rt-build-')));
    const second = buildSet(mkdtempSync(join(tmpdir(), 'g-rt-build-')));
    expect(readFileSync(first.setPath)).toEqual(readFileSync(second.setPath));
    expect(first.text).toBe(text);
  });

  it('has thirty explanation items, each with its user message and its sheet', () => {
    expect(set.explain.items.map((item) => item.id)).toEqual(Array.from({ length: 30 }, (_, index) => `e${String(index + 1).padStart(2, '0')}`));
    for (const item of set.explain.items) {
      expect(item.user.startsWith('Tax year: 2026\n')).toBe(true);
      expect(item.user).toContain('\n\nSteps:\n- Total income is ');
      expect(item.sheet.steps.length).toBeGreaterThan(0);
    }
  });

  it('lists every manifest document once, with its SHA-256 and its pages', () => {
    expect(set.read.documents.map((doc) => doc.id)).toEqual(manifest.documents.map((doc) => doc.id));
    for (const doc of set.read.documents) {
      const source = manifest.documents.find((entry) => entry.id === doc.id);
      expect(doc.sha256).toBe(source.sha256);
      expect(doc.pages.length).toBe(source.kind === 'pdf' ? source.pages : 1);
    }
    expect(set.read.documents.length).toBe(46);
  });

  it('reads every page as one of the three forms, and a two-page statement as two forms', () => {
    for (const doc of set.read.documents) {
      for (const page of doc.pages) expect(['W-2', '1099-INT', '1099-DIV']).toContain(page.form);
    }
    const consolidated = set.read.documents.find((doc) => doc.pages.length === 2);
    expect(consolidated.pages.map((page) => page.form)).toEqual(['1099-INT', '1099-DIV']);
  });

  it('carries the prompts of this version and the read templates of each form', () => {
    expect(set.promptVersion).toBe('v2');
    expect(set.read.forms['W-2'].userTemplate).toBe(readUserTemplate('W-2'));
    expect(set.read.forms['W-2'].userTemplate).toContain('- box1: 1 Wages, tips, other compensation');
    expect(set.read.forms['W-2'].userTemplate).toContain('{{TEXT}}');
    expect(set.read.textLayout).toBe('lines-gaps-level');
    expect(set.read.imageMaxSide).toBe(1024);
  });

  it('copies each document beside the set, byte for byte', () => {
    const { setPath } = buildSet(mkdtempSync(join(tmpdir(), 'g-rt-copy-')));
    const folder = setPath.replace(/set\.json$/, 'documents');
    for (const doc of manifest.documents.slice(0, 3)) {
      expect(sha256(readFileSync(join(folder, doc.file)))).toBe(doc.sha256);
    }
  });
});
