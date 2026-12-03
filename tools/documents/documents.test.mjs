// T-INT-07: tests for the synthetic document generator. Pure parts only, no xcrun or swift.
// Runs in `pnpm test` (offline).

import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Rng, buildDocuments, formatCents, formatCentsComma, formatCentsDollarComma, pct6_2, pct1_45, wholePct } from './values.mjs';
import { Pdf, Page, finalizePdf, textWidth, pdfEscape, PDF_HEADER } from './pdf.mjs';
import { layoutDocument, formatAmount } from './layouts.mjs';
import { buildDocumentsForTest, generate } from './generate.mjs';
import { validateTaxInput, withNoScreening, NO_SCREENING } from '../../packages/contracts/src/index.ts';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const DEV_DIR = join(repoRoot, 'tests/documents/dev');

describe('Rng', () => {
  it('produces deterministic sequence for a given seed', () => {
    const r1 = new Rng(123);
    const r2 = new Rng(123);
    for (let i = 0; i < 100; i++) {
      expect(r1.next()).toBe(r2.next());
    }
  });
  it('different seeds give different sequences', () => {
    const r1 = new Rng(123);
    const r2 = new Rng(124);
    expect(r1.next()).not.toBe(r2.next());
  });
  it('int(min, max) stays in range', () => {
    const r = new Rng(42);
    for (let i = 0; i < 1000; i++) {
      const v = r.int(-10, 10);
      expect(v).toBeGreaterThanOrEqual(-10);
      expect(v).toBeLessThanOrEqual(10);
    }
  });
  it('pick returns an element from the array', () => {
    const r = new Rng(1);
    const arr = ['a', 'b', 'c'];
    for (let i = 0; i < 100; i++) {
      expect(arr).toContain(r.pick(arr));
    }
  });
  it('shuffle permutes the array', () => {
    const r = new Rng(1);
    const arr = [1, 2, 3, 4, 5];
    const shuffled = r.shuffle([...arr]);
    expect(shuffled.sort()).toEqual(arr);
  });
});

describe('money arithmetic', () => {
  it('pct6_2 matches 6.2% rounded half up', () => {
    // 10000 cents = 100.00; 6.2% = 6.20; (10000*62+500)/1000 = 6250/1000 = 6 (floor) -> wait
    // (10000 * 62 + 500) / 1000 = 620500 / 1000 = 620 (floor) = 6.20
    expect(pct6_2(10000)).toBe(620);
    // 18450000 cents = 184500.00; 6.2% = 11439.00
    expect(pct6_2(18450000)).toBe(1143900);
  });
  it('pct1_45 matches 1.45% rounded half up', () => {
    // 20000000 cents = 200000.00; 1.45% = 2900.00
    expect(pct1_45(20000000)).toBe(290000);
  });
  it('wholePct matches whole percent rounded half up', () => {
    // 50000 cents = 500.00; 10% = 50.00
    expect(wholePct(50000, 10)).toBe(5000);
    // 12345 cents = 123.45; 7% = 8.6415 -> 8.64 (round half up)
    expect(wholePct(12345, 7)).toBe(864);
  });
  it('formatCents produces two decimals', () => {
    expect(formatCents(12345)).toBe('123.45');
    expect(formatCents(100)).toBe('1.00');
    expect(formatCents(5)).toBe('0.05');
    expect(formatCents(0)).toBe('0.00');
  });
  it('formatCentsComma adds commas', () => {
    expect(formatCentsComma(1234567)).toBe('12,345.67');
    expect(formatCentsComma(100000)).toBe('1,000.00');
  });
  it('formatCentsDollarComma adds dollar sign and commas', () => {
    expect(formatCentsDollarComma(1234567)).toBe('$12,345.67');
  });
});

describe('pdf.mjs', () => {
  it('pdfEscape escapes backslash and parentheses', () => {
    expect(pdfEscape('hello')).toBe('hello');
    expect(pdfEscape('a(b)c')).toBe('a\\(b\\)c');
    expect(pdfEscape('a\\b')).toBe('a\\\\b');
  });
  it('textWidth Courier is 600/1000 em per char', () => {
    expect(textWidth('A', 'Courier', 10)).toBe(6); // 600 * 10/1000 = 6
    expect(textWidth('ABC', 'Courier', 10)).toBe(18);
  });
  it('textWidth Helvetica for amounts', () => {
    // digits and $: 556 * size/1000
    expect(textWidth('0', 'Helvetica', 10)).toBeCloseTo(5.56);
    expect(textWidth('$', 'Helvetica', 10)).toBeCloseTo(5.56);
    // , . space: 278
    expect(textWidth(',', 'Helvetica', 10)).toBeCloseTo(2.78);
    expect(textWidth('.', 'Helvetica', 10)).toBeCloseTo(2.78);
    expect(textWidth(' ', 'Helvetica', 10)).toBeCloseTo(2.78);
    // -: 333
    expect(textWidth('-', 'Helvetica', 10)).toBeCloseTo(3.33);
  });
  it('textWidth Helvetica throws for non-amount chars', () => {
    expect(() => textWidth('A', 'Helvetica', 10)).toThrow(/not in table/);
    expect(() => textWidth('a', 'Helvetica', 10)).toThrow(/not in table/);
  });
  it('one-page PDF: xref offsets point at "<n> 0 obj"', () => {
    const pdf = new Pdf();
    const page = pdf.addPage();
    page.text(100, 700, 'Hello', 'Courier', 12);
    const bytes = finalizePdf(pdf);
    // Check header
    expect(bytes.subarray(0, PDF_HEADER.length).toString('latin1')).toBe(PDF_HEADER.toString('latin1'));
    // Check xref exists
    const str = bytes.toString('latin1');
    expect(str).toContain('xref');
    expect(str).toContain('trailer');
    expect(str).toContain('startxref');
    expect(str).toContain('%%EOF');
    // First xref entry is free object
    const xrefStart = str.indexOf('xref\n');
    const xrefLines = str.slice(xrefStart).split('\n');
    expect(xrefLines[1].trim()).toBe('0 7'); // 6 objects + 1 = 7 (catalog, pages, 3 fonts, page, content)
    expect(xrefLines[2].trim()).toBe('0000000000 65535 f');
    // Each subsequent entry should be 20 bytes: "0000000123 00000 n \n"
    for (let i = 3; i < xrefLines.length - 3; i++) {
      expect(xrefLines[i].length).toBe(20);
      expect(xrefLines[i]).toMatch(/^\d{10} 00000 n $/);
    }
  });
  it('PDF strings escape \\ ( )', () => {
    const pdf = new Pdf();
    const page = pdf.addPage();
    page.text(100, 700, 'a(b)c\\d', 'Courier', 12);
    const bytes = finalizePdf(pdf);
    const str = bytes.toString('latin1');
    // The text should appear escaped in the content stream
    expect(str).toContain('a\\(b\\)c\\\\d');
  });
});

describe('buildDocuments', () => {
  it('returns 24 documents', () => {
    const docs = buildDocuments(20261202);
    expect(docs.length).toBe(24);
  });
  it('12 W-2: 4 each in w2-grid, w2-four-up, w2-list', () => {
    const docs = buildDocuments(20261202);
    const w2s = docs.filter((d) => d.type === 'W-2');
    expect(w2s.length).toBe(12);
    expect(w2s.filter((d) => d.layout === 'w2-grid').length).toBe(4);
    expect(w2s.filter((d) => d.layout === 'w2-four-up').length).toBe(4);
    expect(w2s.filter((d) => d.layout === 'w2-list').length).toBe(4);
  });
  it('5 1099-INT: at least 2 each in int-grid, int-statement', () => {
    const docs = buildDocuments(20261202);
    const ints = docs.filter((d) => d.type === '1099-INT');
    expect(ints.length).toBe(5);
    expect(ints.filter((d) => d.layout === 'int-grid').length).toBeGreaterThanOrEqual(2);
    expect(ints.filter((d) => d.layout === 'int-statement').length).toBeGreaterThanOrEqual(2);
  });
  it('5 1099-DIV: at least 2 each in div-grid, div-statement', () => {
    const docs = buildDocuments(20261202);
    const divs = docs.filter((d) => d.type === '1099-DIV');
    expect(divs.length).toBe(5);
    expect(divs.filter((d) => d.layout === 'div-grid').length).toBeGreaterThanOrEqual(2);
    expect(divs.filter((d) => d.layout === 'div-statement').length).toBeGreaterThanOrEqual(2);
  });
  it('2 consolidated', () => {
    const docs = buildDocuments(20261202);
    const cons = docs.filter((d) => d.type === 'consolidated');
    expect(cons.length).toBe(2);
    expect(cons[0].layout).toBe('consolidated');
    expect(cons[1].layout).toBe('consolidated');
  });
  it('same seed gives identical documents', () => {
    const d1 = buildDocuments(42);
    const d2 = buildDocuments(42);
    expect(JSON.stringify(d1)).toBe(JSON.stringify(d2));
  });
  it('different seed gives different values', () => {
    const d1 = buildDocuments(42);
    const d2 = buildDocuments(43);
    expect(JSON.stringify(d1)).not.toBe(JSON.stringify(d2));
  });
});

describe('W-2 value conventions', () => {
  const docs = buildDocuments(20261202);
  const w2s = docs.filter((d) => d.type === 'W-2');

  it('box1Wages in range 1,800,000 to 15,000,000', () => {
    for (const w2 of w2s) {
      expect(w2.values.box1Wages).toBeGreaterThanOrEqual(1800000);
      expect(w2.values.box1Wages).toBeLessThanOrEqual(15000000);
    }
  });
  it('box2FederalWithheld is whole percent 5..20 of box1', () => {
    for (const w2 of w2s) {
      const pct = Math.round((w2.values.box2FederalWithheld * 100) / w2.values.box1Wages);
      expect(pct).toBeGreaterThanOrEqual(5);
      expect(pct).toBeLessThanOrEqual(20);
    }
  });
  it('box12: 0 to 3 entries, codes from allowed set, no repeats, amounts 100.00 to 10,000.00', () => {
    for (const w2 of w2s) {
      expect(w2.values.box12.length).toBeLessThanOrEqual(3);
      const codes = w2.values.box12.map((e) => e.code);
      const uniqueCodes = new Set(codes);
      expect(codes.length).toBe(uniqueCodes.size);
      for (const code of codes) {
        expect(['C', 'D', 'E', 'AA', 'BB', 'DD', 'J']).toContain(code);
      }
      for (const entry of w2.values.box12) {
        expect(entry.amount).toBeGreaterThanOrEqual(10000);
        expect(entry.amount).toBeLessThanOrEqual(1000000);
      }
    }
  });
  it('box3 and box5 = box1 + deferral (D/E amount)', () => {
    for (const w2 of w2s) {
      let deferral = 0;
      for (const e of w2.values.box12) {
        if (e.code === 'D' || e.code === 'E') deferral += e.amount;
      }
      expect(w2.values.box3SsWages).toBe(w2.values.box1Wages + deferral);
      expect(w2.values.box5MedicareWages).toBe(w2.values.box1Wages + deferral);
    }
  });
  it('box3 capped at 18,450,000; box5 capped at 20,000,000', () => {
    for (const w2 of w2s) {
      expect(w2.values.box3SsWages).toBeLessThanOrEqual(18450000);
      expect(w2.values.box5MedicareWages).toBeLessThanOrEqual(20000000);
    }
  });
  it('box4 = 6.2% of box3 rounded half up', () => {
    for (const w2 of w2s) {
      expect(w2.values.box4SsWithheld).toBe(pct6_2(w2.values.box3SsWages));
    }
  });
  it('box6 = 1.45% of box5 rounded half up', () => {
    for (const w2 of w2s) {
      expect(w2.values.box6MedicareWithheld).toBe(pct1_45(w2.values.box5MedicareWages));
    }
  });
  it('box13.retirementPlan true when D/E/AA/BB present', () => {
    for (const w2 of w2s) {
      const hasDeferral = w2.values.box12.some((e) => ['D', 'E', 'AA', 'BB'].includes(e.code));
      expect(w2.values.box13.retirementPlan).toBe(hasDeferral);
    }
  });
  it('box13.statutoryEmployee and thirdPartySickPay are false', () => {
    for (const w2 of w2s) {
      expect(w2.values.box13.statutoryEmployee).toBe(false);
      expect(w2.values.box13.thirdPartySickPay).toBe(false);
    }
  });
  it('box7 and box8 are blank (undefined)', () => {
    for (const w2 of w2s) {
      expect(w2.values.box7SsTips).toBeUndefined();
      expect(w2.values.box8AllocatedTips).toBeUndefined();
    }
  });
  it('box10 on at least 2 docs, box11 on at least 1', () => {
    const withBox10 = w2s.filter((w) => w.values.box10DependentCare !== undefined);
    const withBox11 = w2s.filter((w) => w.values.box11Nonqualified !== undefined);
    expect(withBox10.length).toBeGreaterThanOrEqual(2);
    expect(withBox11.length).toBeGreaterThanOrEqual(1);
  });
  it('employerName contains SAMPLE or TEST', () => {
    for (const w2 of w2s) {
      expect(w2.values.employerName).toMatch(/SAMPLE|TEST/);
    }
  });
});

describe('1099-INT value conventions', () => {
  const docs = buildDocuments(20261202);
  const ints = docs.filter((d) => d.type === '1099-INT');

  it('box1Interest in range 100 to 400000', () => {
    for (const int of ints) {
      expect(int.values.box1Interest).toBeGreaterThanOrEqual(100);
      expect(int.values.box1Interest).toBeLessThanOrEqual(400000);
    }
  });
  it('box3, box4, box8 each present on at least one', () => {
    const with3 = ints.filter((i) => i.values.box3TreasuryInterest !== undefined);
    const with4 = ints.filter((i) => i.values.box4FederalWithheld !== undefined);
    const with8 = ints.filter((i) => i.values.box8TaxExemptInterest !== undefined);
    expect(with3.length).toBeGreaterThanOrEqual(1);
    expect(with4.length).toBeGreaterThanOrEqual(1);
    expect(with8.length).toBeGreaterThanOrEqual(1);
  });
  it('payerName contains SAMPLE or TEST', () => {
    for (const int of ints) {
      expect(int.values.payerName).toMatch(/SAMPLE|TEST/);
    }
  });
});

describe('1099-DIV value conventions', () => {
  const docs = buildDocuments(20261202);
  const divs = docs.filter((d) => d.type === '1099-DIV');

  it('box1aOrdinary in range 500 to 600000', () => {
    for (const div of divs) {
      expect(div.values.box1aOrdinary).toBeGreaterThanOrEqual(500);
      expect(div.values.box1aOrdinary).toBeLessThanOrEqual(600000);
    }
  });
  it('box1bQualified <= box1aOrdinary', () => {
    for (const div of divs) {
      expect(div.values.box1bQualified).toBeLessThanOrEqual(div.values.box1aOrdinary);
    }
  });
  it('box2a, box4, box5, box7, box12 each on at least one', () => {
    const with2a = divs.filter((d) => d.values.box2aCapGainDistributions !== undefined);
    const with4 = divs.filter((d) => d.values.box4FederalWithheld !== undefined);
    const with5 = divs.filter((d) => d.values.box5Section199A !== undefined);
    const with7 = divs.filter((d) => d.values.box7ForeignTax !== undefined);
    const with12 = divs.filter((d) => d.values.box12ExemptInterestDividends !== undefined);
    expect(with2a.length).toBeGreaterThanOrEqual(1);
    expect(with4.length).toBeGreaterThanOrEqual(1);
    expect(with5.length).toBeGreaterThanOrEqual(1);
    expect(with7.length).toBeGreaterThanOrEqual(1);
    expect(with12.length).toBeGreaterThanOrEqual(1);
  });
  it('payerName contains SAMPLE or TEST', () => {
    for (const div of divs) {
      expect(div.values.payerName).toMatch(/SAMPLE|TEST/);
    }
  });
});

describe('layoutDocument returns pages, regions, others', () => {
  const docs = buildDocuments(20261202);
  const rng = new Rng(20261202);

  it('each layout produces at least one page', () => {
    for (const doc of docs) {
      const { pages } = layoutDocument(doc, rng);
      expect(pages.length).toBeGreaterThanOrEqual(1);
      if (doc.type === 'consolidated') {
        expect(pages.length).toBe(2);
      } else {
        expect(pages.length).toBe(1);
      }
    }
  });
  it('regions has entries for ground-truth fields', () => {
    for (const doc of docs) {
      const { regions } = layoutDocument(doc, rng);
      if (doc.type === 'W-2') {
        expect(regions.box1Wages).toBeDefined();
        expect(regions.box2FederalWithheld).toBeDefined();
        expect(regions.employerName).toBeDefined();
      }
      if (doc.type === '1099-INT') {
        expect(regions.box1Interest).toBeDefined();
        expect(regions.payerName).toBeDefined();
      }
      if (doc.type === '1099-DIV') {
        expect(regions.box1aOrdinary).toBeDefined();
        expect(regions.box1bQualified).toBeDefined();
        expect(regions.payerName).toBeDefined();
      }
      if (doc.type === 'consolidated') {
        expect(regions.box1Interest).toBeDefined();
        expect(regions.box1aOrdinary).toBeDefined();
      }
    }
  });
  it('each region has page, bbox, text', () => {
    for (const doc of docs) {
      const { regions } = layoutDocument(doc, rng);
      for (const [key, places] of Object.entries(regions)) {
        for (const place of places) {
          expect(typeof place.page).toBe('number');
          expect(Array.isArray(place.bbox)).toBe(true);
          expect(place.bbox.length).toBe(4);
          expect(typeof place.text).toBe('string');
        }
      }
    }
  });
  it('w2-four-up has 4 regions per field (one per copy)', () => {
    const doc = docs.find((d) => d.id === 'w2-four-up-01');
    const { regions } = layoutDocument(doc, rng);
    expect(regions['box1Wages.copy0']).toBeDefined();
    expect(regions['box1Wages.copy1']).toBeDefined();
    expect(regions['box1Wages.copy2']).toBeDefined();
    expect(regions['box1Wages.copy3']).toBeDefined();
  });
  it('formatAmount varies between three formats', () => {
    const r = new Rng(1);
    const formats = new Set();
    for (let i = 0; i < 100; i++) {
      formats.add(formatAmount(r, 1234567));
    }
    // Should have at least 2 different formats (ideally all 3)
    expect(formats.size).toBeGreaterThanOrEqual(2);
  });
});

describe('buildDocumentsForTest', () => {
  it('returns documents with pdfBytes, pages, regions, others', () => {
    const results = buildDocumentsForTest(20261202);
    expect(results.length).toBe(24);
    for (const r of results) {
      expect(r.pdfBytes).toBeInstanceOf(Buffer);
      expect(r.pdfBytes.length).toBeGreaterThan(0);
      expect(r.pages).toBeGreaterThanOrEqual(1);
      expect(r.regions).toBeDefined();
      expect(r.others).toBeDefined();
    }
  });
  it('same seed gives identical pdfBytes', () => {
    const r1 = buildDocumentsForTest(42);
    const r2 = buildDocumentsForTest(42);
    for (let i = 0; i < 24; i++) {
      expect(r1[i].pdfBytes.equals(r2[i].pdfBytes)).toBe(true);
    }
  });
});

describe('committed set (tests/documents/dev/)', () => {
  // These tests run against the committed files, if they exist
  const manifestPath = join(DEV_DIR, 'manifest.json');
  const manifestExists = statSync(manifestPath, { throwIfNoEntry: false })?.isFile() ?? false;

  if (manifestExists) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

    it('manifest has schemaVersion, seed, generator, documents', () => {
      expect(manifest.schemaVersion).toBe(1);
      expect(typeof manifest.seed).toBe('number');
      expect(manifest.generator).toBe('tools/documents/generate.mjs');
      expect(Array.isArray(manifest.documents)).toBe(true);
    });

    it('every manifest file exists with correct sha256', () => {
      const { createHash } = require('node:crypto');
      for (const doc of manifest.documents) {
        const file = join(DEV_DIR, doc.file);
        const stat = statSync(file, { throwIfNoEntry: false });
        expect(stat).toBeTruthy();
        const data = readFileSync(file);
        const sha = createHash('sha256').update(data).digest('hex');
        expect(sha).toBe(doc.sha256);
      }
    });

    it('no file in the folder is missing from the manifest (except manifest.json)', () => {
      const walk = (dir) => {
        const files = [];
        for (const name of require('node:fs').readdirSync(dir)) {
          const path = join(dir, name);
          const stat = statSync(path);
          if (stat.isDirectory()) {
            files.push(...walk(path));
          } else {
            files.push(relative(DEV_DIR, path));
          }
        }
        return files;
      };
      const allFiles = walk(DEV_DIR).filter((f) => f !== 'manifest.json');
      const manifestFiles = manifest.documents.map((d) => d.file);
      for (const f of allFiles) {
        expect(manifestFiles).toContain(f);
      }
    });

    it('every committed PDF equals buildDocuments(manifest.seed) bytes', () => {
      const rebuilt = buildDocumentsForTest(manifest.seed);
      for (const doc of manifest.documents) {
        if (doc.kind !== 'pdf') continue;
        const rebuiltDoc = rebuilt.find((r) => r.id === doc.id);
        expect(rebuiltDoc).toBeDefined();
        const file = join(DEV_DIR, doc.file);
        const committed = readFileSync(file);
        expect(rebuiltDoc.pdfBytes.equals(committed)).toBe(true);
      }
    });

    it('values pass validateTaxInput when wrapped into TaxInput', () => {
      // Build a TaxInput from all forms in the manifest
      const w2s = [];
      const ints = [];
      const divs = [];
      let w2Counter = 0, intCounter = 0, divCounter = 0;

      for (const doc of manifest.documents) {
        if (doc.kind !== 'pdf') continue;
        for (const form of doc.forms) {
          if (form.form === 'W-2') {
            w2s.push({ ...form.values, id: form.values.id || `w2-${w2Counter++}`, owner: 'primary' });
          } else if (form.form === '1099-INT') {
            ints.push({ ...form.values, id: form.values.id || `int-${intCounter++}`, owner: 'primary' });
          } else if (form.form === '1099-DIV') {
            divs.push({ ...form.values, id: form.values.id || `div-${divCounter++}`, owner: 'primary' });
          }
        }
      }

      const taxInput = {
        schemaVersion: 1,
        taxYear: 2026,
        filingStatus: 'single',
        primary: { age65OrOlder: false, blind: false, claimedOnAnotherReturn: false, hasValidSsn: true },
        dependents: { childTaxCreditChildren: 0, otherDependents: 0 },
        w2s,
        f1099Int: ints,
        f1099Div: divs,
        screening: NO_SCREENING,
      };

      const result = validateTaxInput(taxInput);
      expect(result).toEqual([]);
    });

    it('PDF content streams: each region text drawn at its bbox', () => {
      // Parse each PDF's content streams with a simple regex over Tm/Tj
      // This is a basic check - we verify that for each region, the text appears
      // at the expected position in the content stream
      for (const doc of manifest.documents) {
        if (doc.kind !== 'pdf') continue;
        const file = join(DEV_DIR, doc.file);
        const bytes = readFileSync(file);
        const str = bytes.toString('latin1');

        // Find all content streams (between "stream\n" and "\nendstream")
        const streamMatches = str.match(/stream\n([\s\S]*?)\nendstream/g) || [];
        let foundTexts = new Set();

        for (const stream of streamMatches) {
          // Look for Tm and Tj operators
          // Pattern: numbers Tm (text) Tj
          const tjRegex = /([\d.-]+)\s+([\d.-]+)\s+Tm\s*\(([^)]*)\)\s*Tj/g;
          let match;
          while ((match = tjRegex.exec(stream)) !== null) {
            const x = parseFloat(match[1]);
            const y = parseFloat(match[2]);
            const text = match[3].replace(/\\([\\()])/g, '$1'); // unescape
            foundTexts.add(`${x.toFixed(2)},${y.toFixed(2)}:${text}`);
          }
        }

        // Check each region
        for (const form of doc.forms) {
          for (const [key, places] of Object.entries(form.regions)) {
            for (const place of places) {
              const x = place.bbox[0];
              const y = place.bbox[1] + 0.25 * place.bbox[3]; // baseline = y + 0.25*height
              const found = [...foundTexts].some((ft) => {
                const [coord, text] = ft.split(':');
                const [fx, fy] = coord.split(',').map(parseFloat);
                return Math.abs(fx - x) < 0.01 && Math.abs(fy - y) < 0.01 && text === place.text;
              });
              expect(found).toBe(true);
            }
          }
        }
      }
    });

    it('region text read back as cents equals the value', () => {
      for (const doc of manifest.documents) {
        if (doc.kind !== 'pdf') continue;
        for (const form of doc.forms) {
          for (const [key, places] of Object.entries(form.regions)) {
            for (const place of places) {
              // Parse cents from text (remove $, commas)
              const centsText = place.text.replace(/[$,]/g, '');
              const cents = Math.round(parseFloat(centsText) * 100);
              // Find the corresponding value in form.values
              const value = getNestedValue(form.values, key);
              if (typeof value === 'number') {
                expect(cents).toBe(value);
              }
            }
          }
        }
      }
    });

    it('every amount-like text drawn is a region or an other', () => {
      for (const doc of manifest.documents) {
        if (doc.kind !== 'pdf') continue;
        const file = join(DEV_DIR, doc.file);
        const bytes = readFileSync(file);
        const str = bytes.toString('latin1');

        const streamMatches = str.match(/stream\n([\s\S]*?)\nendstream/g) || [];
        const amountRegex = /^\$?[\d,]+\.\d{2}$/;

        for (const stream of streamMatches) {
          const tjRegex = /([\d.-]+)\s+([\d.-]+)\s+Tm\s*\(([^)]*)\)\s*Tj/g;
          let match;
          while ((match = tjRegex.exec(stream)) !== null) {
            const text = match[3].replace(/\\([\\()])/g, '$1');
            if (amountRegex.test(text)) {
              // Check if it's a region or other
              let found = false;
              for (const form of doc.forms) {
                for (const places of Object.values(form.regions)) {
                  for (const place of places) {
                    if (place.text === text) { found = true; break; }
                  }
                  if (found) break;
                }
                if (found) break;
                for (const other of doc.others) {
                  if (other.text === text) { found = true; break; }
                }
                if (found) break;
              }
              expect(found).toBe(true);
            }
          }
        }
      }
    });

    it('every page has the footer', () => {
      for (const doc of manifest.documents) {
        if (doc.kind !== 'pdf') continue;
        const file = join(DEV_DIR, doc.file);
        const bytes = readFileSync(file);
        const str = bytes.toString('latin1');
        expect(str).toContain('SYNTHETIC TEST DOCUMENT - NOT A REAL TAX FORM');
      }
    });

    it('no unmasked SSN printed', () => {
      for (const doc of manifest.documents) {
        if (doc.kind !== 'pdf') continue;
        const file = join(DEV_DIR, doc.file);
        const bytes = readFileSync(file);
        const str = bytes.toString('latin1');
        // Check for \d{3}-\d{2}-\d{4} pattern (unmasked SSN)
        expect(str).not.toMatch(/\b\d{3}-\d{2}-\d{4}\b/);
      }
    });

    it('every NN-NNNNNNN identifier starts with 00-', () => {
      for (const doc of manifest.documents) {
        if (doc.kind !== 'pdf') continue;
        const file = join(DEV_DIR, doc.file);
        const bytes = readFileSync(file);
        const str = bytes.toString('latin1');
        // Look for patterns like NN-NNNNNNN
        const matches = str.match(/\b\d{2}-\d{7}\b/g) || [];
        for (const m of matches) {
          expect(m.startsWith('00-')).toBe(true);
        }
      }
    });

    it('coverage: counts and layouts', () => {
      const pdfs = manifest.documents.filter((d) => d.kind === 'pdf');
      const w2s = pdfs.filter((d) => d.forms[0]?.form === 'W-2');
      const ints = pdfs.filter((d) => d.forms[0]?.form === '1099-INT');
      const divs = pdfs.filter((d) => d.forms[0]?.form === '1099-DIV');
      const cons = pdfs.filter((d) => d.forms.length > 1);

      expect(w2s.length).toBe(12);
      expect(w2s.filter((d) => d.layout === 'w2-grid').length).toBe(4);
      expect(w2s.filter((d) => d.layout === 'w2-four-up').length).toBe(4);
      expect(w2s.filter((d) => d.layout === 'w2-list').length).toBe(4);
      expect(ints.length).toBe(5);
      expect(ints.filter((d) => d.layout === 'int-grid').length).toBeGreaterThanOrEqual(2);
      expect(ints.filter((d) => d.layout === 'int-statement').length).toBeGreaterThanOrEqual(2);
      expect(divs.length).toBe(5);
      expect(divs.filter((d) => d.layout === 'div-grid').length).toBeGreaterThanOrEqual(2);
      expect(divs.filter((d) => d.layout === 'div-statement').length).toBeGreaterThanOrEqual(2);
      expect(cons.length).toBe(2);
    });

    it('optional boxes coverage', () => {
      const pdfs = manifest.documents.filter((d) => d.kind === 'pdf');
      const w2s = pdfs.filter((d) => d.forms[0]?.form === 'W-2');
      let box10Count = 0, box11Count = 0;
      for (const w2 of w2s) {
        const form = w2.forms[0];
        if (form.regions.box10DependentCare) box10Count++;
        if (form.regions.box11Nonqualified) box11Count++;
      }
      expect(box10Count).toBeGreaterThanOrEqual(2);
      expect(box11Count).toBeGreaterThanOrEqual(1);
    });

    it('images coverage: 9 scan, 9 photo, 4 folded-photo', () => {
      const images = manifest.documents.filter((d) => d.kind !== 'pdf');
      expect(images.length).toBe(22);
      const scans = images.filter((d) => d.kind === 'scan');
      const photos = images.filter((d) => d.kind === 'photo');
      const folded = images.filter((d) => d.kind === 'folded-photo');
      expect(scans.length).toBe(9);
      expect(photos.length).toBe(9);
      expect(folded.length).toBe(4);
    });

    it('each image: JPEG magic, dimensions match manifest, size <= 600KB, corners inside', () => {
      for (const doc of manifest.documents) {
        if (doc.kind === 'pdf') continue;
        const file = join(DEV_DIR, doc.file);
        const stat = statSync(file);
        expect(stat.size).toBeLessThanOrEqual(600 * 1024);

        const buf = readFileSync(file);
        // JPEG magic FF D8 FF
        expect(buf[0]).toBe(0xFF);
        expect(buf[1]).toBe(0xD8);
        expect(buf[2]).toBe(0xFF);

        // Dimensions from SOF marker
        let width = 0, height = 0;
        for (let j = 0; j < buf.length - 1; j++) {
          if (buf[j] === 0xFF && buf[j + 1] === 0xC0) {
            height = buf.readUInt16BE(j + 3);
            width = buf.readUInt16BE(j + 5);
            break;
          }
        }
        expect(width).toBe(doc.width);
        expect(height).toBe(doc.height);

        // Corners inside image
        for (const corner of doc.corners) {
          expect(corner[0]).toBeGreaterThanOrEqual(0);
          expect(corner[0]).toBeLessThanOrEqual(width);
          expect(corner[1]).toBeGreaterThanOrEqual(0);
          expect(corner[1]).toBeLessThanOrEqual(height);
        }
      }
    });
  } else {
    it('skipped: tests/documents/dev/ not yet generated', () => {
      // This test will pass once the architect runs the generator
      expect(true).toBe(true);
    });
  }
});

// Helper to get nested value by path like "box12.0.amount"
function getNestedValue(obj, path) {
  return path.split('.').reduce((o, k) => o?.[k], obj);
}
