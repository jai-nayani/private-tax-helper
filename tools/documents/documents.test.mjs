// T-INT-07: the synthetic document generator and the committed set in tests/documents/dev/.
// Offline; needs neither xcrun nor Swift: images are only read, never made.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateTaxInput } from '../../packages/contracts/src/index.ts';
import { withNoScreening } from '../../tests/support/screening.mjs';
import { DEFAULT_OUT, DOCUMENTS_ROOT, IMAGE_KINDS, buildDocuments, imageJobs, jpegSize, outputFolder, planTraining } from './generate.mjs';
import { BOUNDS, FOOTER_TEXT, layoutDocument, variantBoxNumbers } from './layouts.mjs';
import { FONT_RESOURCES, Page, Pdf, pdfEscape, pdfNumber, textWidth } from './pdf.mjs';
import { TRAIN_LAYOUTS } from './split.mjs';
import {
  AMOUNT_FORMATS, BOX12_CODES, DEFAULT_SEED, Rng, buildValues, formatCents, formatCentsComma, formatCentsDollarComma,
  pct1_45, pct6_2, wholePct,
} from './values.mjs';

const FONTS = Object.fromEntries(Object.entries(FONT_RESOURCES).map(([name, resource]) => [resource, name]));
const AMOUNT = /^\$?[\d,]+\.\d{2}$/;
const near = (a, b) => Math.abs(a - b) <= 0.01;
const without = (object, ...keys) => Object.fromEntries(Object.entries(object).filter(([key]) => !keys.includes(key)));
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const overlap = (a, b) => a.page === b.page
  && a.bbox[0] < b.bbox[0] + b.bbox[2] && b.bbox[0] < a.bbox[0] + a.bbox[2]
  && a.bbox[1] < b.bbox[1] + b.bbox[3] && b.bbox[1] < a.bbox[1] + a.bbox[3];

/** Cents from printed text ("$52,340.17" -> 5234017), integers only. */
function cents(text) {
  const match = /^\$?([\d,]+)\.(\d{2})$/.exec(text);
  if (!match) throw new Error(`not an amount: ${text}`);
  return Number(match[1].replaceAll(',', '')) * 100 + Number(match[2]);
}

/** Checks the PDF's structure; returns the text drawn on each page, in content-stream order. */
function readPdf(bytes) {
  const s = bytes.toString('latin1');
  expect(s.startsWith('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')).toBe(true);
  const startxref = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(s)?.[1]);
  expect(s.slice(startxref, startxref + 5), 'startxref points at "xref"').toBe('xref\n');
  const [, first, count] = /^xref\n(\d+) (\d+)\n/.exec(s.slice(startxref));
  expect(first).toBe('0');
  const entries = s.slice(startxref).split('\n').slice(2, 2 + Number(count)).map((line) => `${line}\n`);
  expect(entries[0]).toBe('0000000000 65535 f \n');
  entries.slice(1).forEach((entry, i) => {
    expect(entry).toMatch(/^\d{10} 00000 n \n$/);
    expect(entry.length).toBe(20);
    const offset = Number(entry.slice(0, 10));
    expect(s.slice(offset, offset + `${i + 1} 0 obj\n`.length), `xref entry ${i + 1}`).toBe(`${i + 1} 0 obj\n`);
  });
  expect(s).toContain(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n`);
  expect(s).not.toMatch(/\/ID|\/Info|\/CreationDate|\/Filter/);

  const pages = [];
  const streamHead = /\d+ 0 obj\n<< \/Length (\d+) >>\nstream\n/g;
  for (let m = streamHead.exec(s); m; m = streamHead.exec(s)) {
    const start = m.index + m[0].length;
    const end = start + Number(m[1]);
    expect(s.slice(end, end + 11), '/Length').toBe('\nendstream\n');
    const content = s.slice(start, end);
    const texts = [];
    const op = /BT \/(F\d) (\d+\.\d\d) Tf 1 0 0 1 (-?\d+\.\d\d) (-?\d+\.\d\d) Tm \(((?:\\[\\()]|[^\\()])*)\) Tj ET/g;
    for (let t = op.exec(content); t; t = op.exec(content)) {
      texts.push({ font: FONTS[t[1]], size: Number(t[2]), x: Number(t[3]), y: Number(t[4]), text: t[5].replace(/\\([\\()])/g, '$1') });
    }
    expect(texts.length, 'every BT is a text operation of the expected form').toBe(content.split('BT ').length - 1);
    expect(content, 'numbers have at most 2 decimals and no exponent').not.toMatch(/\d\.\d{3}|\de[+-]?\d/);
    pages.push(texts);
  }
  return pages;
}

/** The field paths a form prints: non-blank values, box 12 codes and amounts, checked box 13 boxes. */
function printedFields(values) {
  const fields = [];
  for (const [key, value] of Object.entries(values)) {
    if (key === 'box12') value.forEach((_, i) => fields.push(`box12.${i}.code`, `box12.${i}.amount`));
    else if (key === 'box13') fields.push(...Object.keys(value).filter((flag) => value[flag]).map((flag) => `box13.${flag}`));
    else fields.push(key);
  }
  return fields.sort();
}

const valueAt = (values, path) => path.split('.').reduce((v, k) => v?.[k], values);

/** Every check of one document's pages against its regions and others. */
function checkDocument(doc, pages) {
  expect(pages.length, doc.id).toBe(doc.pages);
  for (const [p, texts] of pages.entries()) {
    expect(texts.some((t) => t.text === FOOTER_TEXT), `${doc.id} page ${p + 1}: footer`).toBe(true);
    for (const t of texts) {
      expect(t.size >= 7 && t.size <= 11, `${doc.id}: font size ${t.size} of "${t.text}"`).toBe(true);
      expect(t.x >= BOUNDS.left && t.y >= BOUNDS.bottom && t.y <= BOUNDS.top, `${doc.id}: "${t.text}" at ${t.x},${t.y}`).toBe(true);
      if (t.font === 'Courier') expect(t.x + textWidth(t.text, 'Courier', t.size), `${doc.id}: "${t.text}"`).toBeLessThanOrEqual(BOUNDS.right);
      expect(t.text, `${doc.id}: unmasked SSN`).not.toMatch(/\b\d{3}-\d{2}-\d{4}\b/);
      for (const ein of t.text.match(/\b\d{2}-\d{7}\b/g) ?? []) expect(ein.startsWith('00-'), `${doc.id}: ${ein}`).toBe(true);
    }
  }

  const places = [];
  const drawnAt = (place, what) => {
    const size = place.bbox[3];
    const hit = pages[place.page - 1]?.find((t) => t.text === place.text && t.size === size
      && near(t.x, place.bbox[0]) && near(t.y - 0.25 * size, place.bbox[1]));
    expect(hit, `${doc.id}: ${what} "${place.text}" is not drawn at its bbox`).toBeDefined();
    expect(near(place.bbox[2], textWidth(place.text, hit.font, size)), `${doc.id}: ${what} width`).toBe(true);
    const [x, y, w, h] = place.bbox;
    expect(x >= BOUNDS.left && x + w <= BOUNDS.right && y >= BOUNDS.bottom && y + h <= BOUNDS.top, `${doc.id}: ${what} inside the margins`).toBe(true);
    places.push(place);
  };
  for (const form of doc.forms) {
    expect(Object.keys(form.regions).sort(), `${doc.id} ${form.form}: regions are exactly the printed fields`).toEqual(printedFields(form.values));
    for (const [key, list] of Object.entries(form.regions)) {
      expect(list.length, `${doc.id} ${key}: number of places`).toBe(doc.variant?.copies ?? (doc.layout === 'w2-four-up' ? 4 : 1));
      const value = valueAt(form.values, key);
      for (const place of list) {
        drawnAt(place, key);
        if (typeof value === 'number') expect(cents(place.text), `${doc.id} ${key}`).toBe(value);
        else if (typeof value === 'boolean') expect(place.text, `${doc.id} ${key}`).toBe('X');
        else expect(place.text, `${doc.id} ${key}`).toBe(value);
      }
    }
  }
  for (const other of doc.others) {
    expect(other.text, `${doc.id}: other ${other.label}`).toMatch(AMOUNT);
    drawnAt(other, other.label);
  }
  for (const [p, texts] of pages.entries()) {
    for (const t of texts.filter((x) => AMOUNT.test(x.text))) {
      const known = places.some((place) => place.page === p + 1 && place.text === t.text && near(place.bbox[0], t.x));
      expect(known, `${doc.id}: amount "${t.text}" at ${t.x},${t.y} is neither a region nor an other`).toBe(true);
    }
  }
  for (const [i, a] of places.entries()) {
    const hit = places.slice(i + 1).find((b) => overlap(a, b));
    expect(hit, `${doc.id}: "${a.text}" overlaps "${hit?.text}"`).toBeUndefined();
  }
}

describe('T-MOB-05e training variety', () => {
  const args = { split: 'train', seed: 20261215, count: 1000, variety: true, outDir: join(DOCUMENTS_ROOT, 'train/variant-check') };
  // Every second document is varied (D-130 h): 500 variants.
  const primary = planTraining(args).primary.filter(({ doc }) => doc.variant !== undefined);
  it('varies exactly every second document', () => expect(primary.length).toBe(500));
  it('covers every training family and all three W-2 arrangements', () => {
    expect(new Set(primary.map(({ doc }) => doc.layout))).toEqual(new Set(TRAIN_LAYOUTS));
    expect(new Set(primary.filter(({ doc }) => doc.layout.startsWith('w2-'))
      .map(({ doc }) => doc.variant.arrangement))).toEqual(new Set(['single', 'stacked', 'side-by-side']));
  });
  it.each(primary.map(({ doc }) => [doc.id, doc]))('%s stays in bounds, prints its boxes and keeps distinct regions', (_, doc) => {
    const pages = readPdf(doc.pdf);
    checkDocument(doc, pages);
    expect(doc.variant.copies).toBeLessThanOrEqual(2);
    pages.forEach((texts, index) => {
      const { form } = doc.forms[index];
      if (form === '1099-DIV' || (form === '1099-INT' && doc.layout === 'consolidated')) {
        expect(doc.variant.forms[index].grid).toBe(false);
      }
      const numbers = variantBoxNumbers(form);
      const recognized = texts.flatMap(({ text }) => {
        const match = /^(\d+[a-z]?)(?: |$)/.exec(text);
        return match && numbers.includes(match[1]) ? [match[1]] : [];
      });
      expect(recognized.sort()).toEqual(Array.from({ length: doc.variant.copies }, () => numbers).flat().sort());
      // Variant captions use Courier. All other text, except the existing footer,
      // uses the writer's exact metrics. One em per footer character is a safe upper bound.
      const places = texts.map(({ text, font, size, x, y }) => ({
        text, page: index + 1,
        bbox: [x, y - 0.25 * size, text === FOOTER_TEXT ? text.length * size : textWidth(text, font, size), size],
      }));
      for (const [j, a] of places.entries()) {
        const [x, y, width, height] = a.bbox;
        expect(x >= BOUNDS.left && x + width <= BOUNDS.right &&
          y >= BOUNDS.bottom && y + height <= BOUNDS.top, `${a.text} inside the page`).toBe(true);
        const hit = places.slice(j + 1).find((b) => overlap(a, b));
        expect(hit, `"${a.text}" overlaps "${hit?.text}"`).toBeUndefined();
      }
    });
  });
});

/** One TaxInput holding every form of the set, as the app would send it. */
function taxInput(docs) {
  const input = {
    schemaVersion: 1,
    taxYear: 2026,
    filingStatus: 'single',
    primary: { age65OrOlder: false, blind: false, claimedOnAnotherReturn: false, hasValidSsn: true },
    dependents: { childTaxCreditChildren: 0, otherDependents: 0 },
    w2s: [],
    f1099Int: [],
    f1099Div: [],
  };
  const lists = { 'W-2': input.w2s, '1099-INT': input.f1099Int, '1099-DIV': input.f1099Div };
  for (const doc of docs) {
    for (const [i, form] of doc.forms.entries()) lists[form.form].push({ id: `${doc.id}-${i + 1}`, owner: 'primary', ...form.values });
  }
  return withNoScreening(input);
}

describe('random numbers and money', () => {
  it('the generator is deterministic and stays in range', () => {
    const [a, b] = [new Rng(7), new Rng(7)];
    const draws = Array.from({ length: 1000 }, () => a.int(-3, 3));
    expect(draws).toEqual(Array.from({ length: 1000 }, () => b.int(-3, 3)));
    expect(new Set(draws)).toEqual(new Set([-3, -2, -1, 0, 1, 2, 3]));
    expect(new Rng(8).next()).not.toBe(new Rng(7).next());
  });
  it('percentages round half up to the cent', () => {
    expect(pct6_2(25)).toBe(2); // 1.55
    expect(pct6_2(24)).toBe(1); // 1.488
    expect(pct6_2(1_000_000)).toBe(62_000);
    expect(pct1_45(100)).toBe(1); // 1.45
    expect(pct1_45(1_000)).toBe(15); // 14.5
    expect(wholePct(12_345, 10)).toBe(1_235); // 1234.5
    expect(wholePct(12_344, 10)).toBe(1_234);
  });
  it('prints amounts in the three styles', () => {
    expect(formatCents(5_234_017)).toBe('52340.17');
    expect(formatCentsComma(5_234_017)).toBe('52,340.17');
    expect(formatCentsDollarComma(5_234_017)).toBe('$52,340.17');
    expect(formatCentsComma(5)).toBe('0.05');
    expect(formatCentsComma(100_000_000)).toBe('1,000,000.00');
    expect(() => formatCents(-1)).toThrow();
    expect(() => formatCents(1.5)).toThrow();
  });
});

describe('the PDF writer', () => {
  it('writes a one-page PDF whose xref points at every object', () => {
    const page = new Page();
    page.text(36, 700, 'A (test) \\ line', 'Courier', 9);
    page.rect(36, 600, 100, 20);
    const bytes = new Pdf([page]).toBytes();
    expect(readPdf(bytes)).toEqual([[{ font: 'Courier', size: 9, x: 36, y: 700, text: 'A (test) \\ line' }]]);
    expect(bytes.toString('latin1')).toContain('xref\n0 8\n');
  });
  it('keeps content streams in page order', () => {
    const pdf = new Pdf();
    pdf.addPage().text(40, 40, 'one', 'Helvetica', 7);
    pdf.addPage().text(40, 40, 'two', 'Helvetica-Bold', 8);
    expect(readPdf(pdf.toBytes()).map((texts) => texts.map((t) => `${t.font} ${t.text}`))).toEqual([['Helvetica one'], ['Helvetica-Bold two']]);
  });
  it('escapes strings and writes plain numbers', () => {
    expect(pdfEscape('a\\b(c)')).toBe('a\\\\b\\(c\\)');
    expect(pdfNumber(1e-7)).toBe('0.00');
    expect(pdfNumber(-0.001)).toBe('0.00');
    expect(pdfNumber(123.456)).toBe('123.46');
    expect(() => pdfNumber(Number.NaN)).toThrow();
    expect(() => new Page().text(0, 0, 'café', 'Courier', 9)).toThrow();
    expect(() => new Page().text(0, 0, 'x', 'Times', 9)).toThrow();
    expect(() => new Pdf().toBytes()).toThrow();
  });
  it('measures Courier and Helvetica amounts, and refuses other Helvetica text', () => {
    expect(textWidth('ABC', 'Courier', 10)).toBe(18);
    expect(textWidth('$1,234.50', 'Helvetica', 10)).toBeCloseTo((556 * 7 + 278 * 2) / 100, 10);
    expect(textWidth('-', 'Helvetica', 10)).toBeCloseTo(3.33, 10);
    expect(() => textWidth('Box 1', 'Helvetica', 10)).toThrow();
    expect(() => textWidth('1', 'Times', 10)).toThrow();
  });
});

describe('the values', () => {
  const docs = buildValues(DEFAULT_SEED);
  const forms = (name) => docs.flatMap((d) => d.forms.filter((f) => f.form === name).map((f) => f.values));
  const count = (layout) => docs.filter((d) => d.layout === layout).length;

  it('has the 24 documents in their layouts, numbered from 01 within each layout', () => {
    expect(docs.length).toBe(24);
    for (const layout of ['w2-grid', 'w2-four-up', 'w2-list']) expect(count(layout)).toBe(4);
    for (const layout of ['int-grid', 'int-statement', 'div-grid', 'div-statement']) expect(count(layout)).toBeGreaterThanOrEqual(2);
    expect(count('int-grid') + count('int-statement')).toBe(5);
    expect(count('div-grid') + count('div-statement')).toBe(5);
    expect(count('consolidated')).toBe(2);
    for (const doc of docs) {
      const n = docs.filter((d) => d.layout === doc.layout).indexOf(doc) + 1;
      expect(doc.id).toBe(`${doc.layout}-${String(n).padStart(2, '0')}`);
    }
    for (const doc of docs.filter((d) => d.layout === 'consolidated')) {
      expect(doc.forms.map((f) => f.form)).toEqual(['1099-INT', '1099-DIV']);
      expect(doc.forms[0].values.payerName).toBe(doc.forms[1].values.payerName);
    }
  });
  it('W-2 values follow the conventions', () => {
    const w2s = forms('W-2');
    expect(w2s.length).toBe(12);
    for (const w of w2s) {
      expect(w.employerName).toMatch(/SAMPLE|TEST/);
      expect(w.box1Wages).toBeGreaterThanOrEqual(1_800_000);
      expect(w.box1Wages).toBeLessThanOrEqual(15_000_000);
      const percents = Array.from({ length: 16 }, (_, i) => BigInt(i + 5));
      expect(percents.some((p) => BigInt(w.box2FederalWithheld) === (BigInt(w.box1Wages) * p + 50n) / 100n)).toBe(true);
      expect(w.box12.length).toBeLessThanOrEqual(3);
      expect(new Set(w.box12.map((e) => e.code)).size).toBe(w.box12.length);
      for (const e of w.box12) {
        expect(BOX12_CODES).toContain(e.code);
        expect(e.amount).toBeGreaterThanOrEqual(10_000);
        expect(e.amount).toBeLessThanOrEqual(1_000_000);
      }
      const deferrals = w.box12.filter((e) => e.code === 'D' || e.code === 'E').reduce((s, e) => s + e.amount, 0);
      expect(w.box3SsWages).toBe(w.box1Wages + deferrals);
      expect(w.box5MedicareWages).toBe(w.box3SsWages);
      expect(w.box3SsWages).toBeLessThanOrEqual(18_450_000);
      expect(w.box5MedicareWages).toBeLessThanOrEqual(20_000_000);
      expect(BigInt(w.box4SsWithheld)).toBe((BigInt(w.box3SsWages) * 62n + 500n) / 1000n);
      expect(BigInt(w.box6MedicareWithheld)).toBe((BigInt(w.box5MedicareWages) * 145n + 5000n) / 10000n);
      expect(w.box13).toEqual({
        statutoryEmployee: false,
        retirementPlan: w.box12.some((e) => ['D', 'E', 'AA', 'BB'].includes(e.code)),
        thirdPartySickPay: false,
      });
      for (const blank of ['box7SsTips', 'box8AllocatedTips', 'box14b']) expect(w).not.toHaveProperty(blank);
    }
    expect(w2s.filter((w) => 'box10DependentCare' in w).length).toBeGreaterThanOrEqual(2);
    expect(w2s.filter((w) => 'box11Nonqualified' in w).length).toBeGreaterThanOrEqual(1);
    expect(w2s.some((w) => w.box13.retirementPlan) && w2s.some((w) => !w.box13.retirementPlan)).toBe(true);
    expect(w2s.some((w) => w.box12.length === 0) && w2s.some((w) => w.box12.length === 3)).toBe(true);
  });
  it('1099-INT and 1099-DIV values follow the conventions', () => {
    const ints = forms('1099-INT');
    const divs = forms('1099-DIV');
    expect([ints.length, divs.length]).toEqual([7, 7]);
    const intKeys = ['payerName', 'box1Interest', 'box3TreasuryInterest', 'box4FederalWithheld', 'box8TaxExemptInterest'];
    for (const v of ints) {
      expect(v.payerName).toMatch(/SAMPLE|TEST/);
      expect(v.box1Interest).toBeGreaterThanOrEqual(100);
      expect(v.box1Interest).toBeLessThanOrEqual(400_000);
      for (const key of Object.keys(v)) expect(intKeys).toContain(key);
    }
    for (const key of intKeys) expect(ints.some((v) => key in v), key).toBe(true);
    const divKeys = ['payerName', 'box1aOrdinary', 'box1bQualified', 'box2aCapGainDistributions', 'box4FederalWithheld', 'box5Section199A', 'box7ForeignTax', 'box12ExemptInterestDividends'];
    for (const v of divs) {
      expect(v.box1aOrdinary).toBeGreaterThanOrEqual(500);
      expect(v.box1aOrdinary).toBeLessThanOrEqual(600_000);
      expect(v.box1bQualified).toBeLessThanOrEqual(v.box1aOrdinary);
      for (const key of Object.keys(v)) expect(divKeys).toContain(key);
    }
    for (const key of divKeys) expect(divs.some((v) => key in v), key).toBe(true);
  });
  it('the same seed gives the same values; another seed other values', () => {
    expect(buildValues(DEFAULT_SEED)).toEqual(docs);
    expect(buildValues(DEFAULT_SEED + 1)).not.toEqual(docs);
  });
});

describe('the documents in memory', () => {
  const docs = buildDocuments(DEFAULT_SEED);

  it('the same seed gives the same bytes', () => {
    const again = buildDocuments(DEFAULT_SEED);
    expect(again.every((d, i) => d.id === docs[i].id && d.pdf.equals(docs[i].pdf))).toBe(true);
    expect(buildDocuments(DEFAULT_SEED + 1)[0].pdf.equals(docs[0].pdf)).toBe(false);
  });
  it.each(docs.map((d) => [d.id, d]))('%s is drawn where its ground truth says, inside the margins, nothing overlapping', (_, doc) => {
    checkDocument(doc, readPdf(doc.pdf));
  });
  it('a consolidated statement has two pages, one form on each', () => {
    for (const doc of docs.filter((d) => d.layout === 'consolidated')) {
      expect(doc.pages).toBe(2);
      for (const [i, form] of doc.forms.entries()) {
        expect(Object.values(form.regions).flat().every((place) => place.page === i + 1), `${doc.id} ${form.form}`).toBe(true);
      }
    }
  });
  it('every W-2 layout prints amounts in all three styles', () => {
    const style = (text) => (text.startsWith('$') ? '$' : text.includes(',') ? ',' : 'plain');
    for (const layout of ['w2-grid', 'w2-four-up', 'w2-list']) {
      const styles = new Set(docs.filter((d) => d.layout === layout).map((d) => style(d.forms[0].regions.box1Wages[0].text)));
      expect([layout, styles.size]).toEqual([layout, AMOUNT_FORMATS.length]);
    }
  });
  it('the values form a TaxInput that passes validateTaxInput', () => {
    expect(validateTaxInput(taxInput(docs))).toEqual([]);
  });
  it('the checks catch a region moved and a value changed', () => {
    const moved = { ...structuredClone(without(docs[0], 'pdf')), pdf: docs[0].pdf };
    moved.forms[0].regions.box1Wages[0].bbox[1] += 1;
    expect(() => checkDocument(moved, readPdf(moved.pdf))).toThrow(/box1Wages/);
    const changed = { ...structuredClone(without(docs[0], 'pdf')), pdf: docs[0].pdf };
    changed.forms[0].values.box2FederalWithheld += 1;
    expect(() => checkDocument(changed, readPdf(changed.pdf))).toThrow(/box2FederalWithheld/);
  });
  it('layoutDocument refuses an unknown layout', () => {
    expect(() => layoutDocument({ layout: 'w2-poster', forms: [] }, { rng: new Rng(1), format: formatCents })).toThrow(/unknown layout/);
  });

  describe('image jobs', () => {
    const images = imageJobs(docs, DEFAULT_SEED, DEFAULT_OUT);
    it('one image per single-page document, kinds shuffled', () => {
      expect(images.map((i) => i.source)).toEqual(docs.filter((d) => d.pages === 1).map((d) => d.id));
      expect(images.map((i) => i.kind).sort()).toEqual([...IMAGE_KINDS].sort());
      for (const kind of ['scan', 'photo']) {
        const families = new Set(images.filter((i) => i.kind === kind).map((i) => i.source.split('-')[0]));
        expect(families.size, kind).toBeGreaterThan(1);
      }
    });
    it('parameters are in their ranges and every corner is inside the canvas', () => {
      for (const { id, kind, job, corners, render } of images) {
        expect(job.out.startsWith(DEFAULT_OUT) && job.pdf.startsWith(DEFAULT_OUT), id).toBe(true);
        expect([job.dpi, job.page, job.quality], id).toEqual([150, 1, 0.8]);
        expect(job.corners, id).toEqual(corners);
        for (const [x, y] of corners) expect(x >= 0 && x <= job.canvas[0] && y >= 0 && y <= job.canvas[1], id).toBe(true);
        if (kind === 'scan') {
          expect(job.canvas[0] > 1275 && job.canvas[1] > 1650, id).toBe(true);
          expect(Math.abs(render.rotation), id).toBeLessThanOrEqual(1.5);
          expect(job.grayscale && job.fold === null, id).toBe(true);
          expect(job.blur >= 0 && job.blur <= 0.6 && job.noise >= 0.02 && job.noise <= 0.05, id).toBe(true);
        } else {
          expect(job.canvas, id).toEqual([1600, 2100]);
          expect(job.background.some((c) => c < 255), id).toBe(true);
          expect(Math.abs(render.tilt), id).toBeLessThanOrEqual(8);
          expect(render.pageScale >= 0.75 && render.pageScale <= 0.9, id).toBe(true);
          expect(job.blur >= 0 && job.blur <= 1.5 && job.brightness >= -0.08 && job.brightness <= 0.08, id).toBe(true);
          expect(job.contrast >= 0.9 && job.contrast <= 1.15 && job.noise === 0 && !job.grayscale, id).toBe(true);
          if (kind === 'folded-photo') {
            expect(['vertical', 'horizontal'], id).toContain(job.fold.orientation);
            expect(job.fold.position >= 0.3 && job.fold.position <= 0.7 && job.fold.strength >= 0.1 && job.fold.strength <= 0.3, id).toBe(true);
          } else {
            expect(job.fold, id).toBeNull();
          }
        }
      }
    });
  });
});

describe('the command line', () => {
  it('writes only inside a folder under tests/documents/', () => {
    expect(outputFolder(join(DOCUMENTS_ROOT, 'dev'))).toBe(join(DOCUMENTS_ROOT, 'dev'));
    for (const bad of [DOCUMENTS_ROOT, `${DOCUMENTS_ROOT}-x`, join(DOCUMENTS_ROOT, '..'), '/tmp/documents']) {
      expect(() => outputFolder(bad), bad).toThrow(/inside tests\/documents/);
    }
  });
  it('reads a JPEG size from its frame marker', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x08, 0x34, 0x06, 0x40, 0x03, 0, 0, 0, 0, 0]);
    expect(jpegSize(jpeg)).toEqual({ width: 1600, height: 2100 });
    expect(() => jpegSize(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toThrow();
  });
});

describe('the committed set (tests/documents/dev/)', () => {
  const manifestFile = join(DEFAULT_OUT, 'manifest.json');
  if (!existsSync(manifestFile)) {
    it('exists', () => {
      throw new Error('tests/documents/dev/ is not generated: run `corepack pnpm documents:generate` on macOS with Xcode');
    });
    return;
  }
  const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
  const docs = buildDocuments(manifest.seed);
  const pdfs = manifest.documents.filter((d) => d.kind === 'pdf');
  const images = manifest.documents.filter((d) => d.kind !== 'pdf');

  it('lists every file with its sha256, and nothing else is in the folder', () => {
    const listed = new Set(['manifest.json']);
    for (const entry of manifest.documents) {
      expect(sha256(readFileSync(join(DEFAULT_OUT, entry.file))), entry.file).toBe(entry.sha256);
      listed.add(entry.file);
    }
    const walk = (dir) => readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : [relative(DEFAULT_OUT, path)];
    });
    expect(walk(DEFAULT_OUT).sort()).toEqual([...listed].sort());
  });
  it('holds every document the generator makes, byte for byte, with the same ground truth', () => {
    expect([manifest.schemaVersion, manifest.generator]).toEqual([1, 'tools/documents/generate.mjs']);
    expect(pdfs.map((d) => d.id)).toEqual(docs.map((d) => d.id));
    for (const doc of docs) {
      const entry = pdfs.find((d) => d.id === doc.id);
      expect([entry.kind, entry.file], doc.id).toEqual(['pdf', `pdf/${doc.id}.pdf`]);
      expect(readFileSync(join(DEFAULT_OUT, entry.file)).equals(doc.pdf), `${doc.id}: PDF bytes`).toBe(true);
      expect(without(entry, 'kind', 'file', 'sha256'), doc.id).toEqual(JSON.parse(JSON.stringify(without(doc, 'pdf'))));
    }
  });
  it('the committed ground truth matches the committed PDFs', () => {
    for (const entry of pdfs) checkDocument(entry, readPdf(readFileSync(join(DEFAULT_OUT, entry.file))));
  });
  it('has 22 images, 9 scans, 9 photos and 4 folded photos, one per single-page source', () => {
    const jobs = imageJobs(docs, manifest.seed, DEFAULT_OUT);
    expect(images.map((i) => i.id)).toEqual(jobs.map((j) => j.id));
    for (const [i, image] of images.entries()) {
      expect(without(image, 'id', 'sha256', 'width', 'height'), image.id)
        .toEqual({ kind: jobs[i].kind, file: jobs[i].file, source: jobs[i].source, page: 1, corners: jobs[i].corners, render: jobs[i].render });
    }
  });
  it('every image is a JPEG of its manifest size, at most 600 KB, its corners inside', () => {
    for (const image of images) {
      const bytes = readFileSync(join(DEFAULT_OUT, image.file));
      expect([...bytes.subarray(0, 3)], image.id).toEqual([0xff, 0xd8, 0xff]);
      expect(jpegSize(bytes), image.id).toEqual({ width: image.width, height: image.height });
      expect([image.width, image.height], image.id).toEqual(image.render.canvas);
      expect(bytes.length, image.id).toBeLessThanOrEqual(600 * 1024);
      for (const [x, y] of image.corners) expect(x >= 0 && x <= image.width && y >= 0 && y <= image.height, image.id).toBe(true);
    }
  });
});
