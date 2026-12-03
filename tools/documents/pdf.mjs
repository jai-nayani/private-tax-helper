// T-INT-07: a minimal PDF writer, and text widths. Letter pages, PDF 1.4, one uncompressed
// content stream per page, the three standard fonts shared by every page. No dates, /ID or /Info,
// so the same drawing gives the same bytes.

const HEADER = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';

/** The resource name of each font on every page. */
export const FONT_RESOURCES = Object.freeze({ Courier: 'F1', Helvetica: 'F2', 'Helvetica-Bold': 'F3' });

/** Helvetica widths (per 1000 em) for the characters of an amount; other characters throw. */
const HELVETICA_AMOUNT_WIDTHS = Object.freeze({ $: 556, ',': 278, '.': 278, ' ': 278, '-': 333 });

/** Escape a PDF literal string: backslash and both parentheses. */
export function pdfEscape(s) {
  return s.replace(/[\\()]/g, (c) => `\\${c}`);
}

/** A number as PDF writes it: at most 2 decimals, never an exponent, never "-0.00". */
export function pdfNumber(v) {
  if (!Number.isFinite(v)) throw new Error(`not a finite number: ${v}`);
  const rounded = Math.round(v * 100) / 100;
  return (Object.is(rounded, -0) ? 0 : rounded).toFixed(2);
}

/**
 * Text width in points.
 * Courier: 600/1000 em for every character.
 * Helvetica and Helvetica-Bold: amounts only (digits and "$" 556, "," "." and space 278, "-" 333).
 */
export function textWidth(text, font, size) {
  if (font === 'Courier') return (text.length * 600 * size) / 1000;
  if (font === 'Helvetica' || font === 'Helvetica-Bold') {
    let units = 0;
    for (const ch of text) {
      if (ch >= '0' && ch <= '9') units += 556;
      else if (ch in HELVETICA_AMOUNT_WIDTHS) units += HELVETICA_AMOUNT_WIDTHS[ch];
      else throw new Error(`no Helvetica width for "${ch}" in "${text}"`);
    }
    return (units * size) / 1000;
  }
  throw new Error(`unknown font ${font}`);
}

/** One page's drawing commands. */
export class Page {
  constructor() {
    this.ops = [];
  }

  /** Text with its baseline starting at (x, y). Printable ASCII only. */
  text(x, y, text, font, size) {
    const resource = FONT_RESOURCES[font];
    if (!resource) throw new Error(`unknown font ${font}`);
    if (!/^[\x20-\x7e]*$/.test(text)) throw new Error(`text is not printable ASCII: ${JSON.stringify(text)}`);
    this.ops.push(`BT /${resource} ${pdfNumber(size)} Tf 1 0 0 1 ${pdfNumber(x)} ${pdfNumber(y)} Tm (${pdfEscape(text)}) Tj ET`);
  }

  /** A stroked line of width w. */
  line(x1, y1, x2, y2, w = 0.5) {
    this.ops.push(`${pdfNumber(w)} w ${pdfNumber(x1)} ${pdfNumber(y1)} m ${pdfNumber(x2)} ${pdfNumber(y2)} l S`);
  }

  /** A stroked rectangle. */
  rect(x, y, w, h, lineWidth = 0.5) {
    this.ops.push(`${pdfNumber(lineWidth)} w ${pdfNumber(x)} ${pdfNumber(y)} ${pdfNumber(w)} ${pdfNumber(h)} re S`);
  }

  /** A light gray filled rectangle; the fill colour goes back to black after it. */
  fillRect(x, y, w, h) {
    this.ops.push(`0.9 g ${pdfNumber(x)} ${pdfNumber(y)} ${pdfNumber(w)} ${pdfNumber(h)} re f 0 g`);
  }

  toString() {
    return this.ops.join('\n');
  }
}

/** A document of pages; toBytes() writes the file. */
export class Pdf {
  constructor(pages = []) {
    this.pages = pages;
  }

  addPage() {
    const page = new Page();
    this.pages.push(page);
    return page;
  }

  /**
   * The whole file as latin1 bytes. Objects: 1 catalog, 2 pages, 3 to 5 the fonts, then one page
   * object per page, then the content streams in page order.
   */
  toBytes() {
    const n = this.pages.length;
    if (n === 0) throw new Error('a PDF needs at least one page');
    const firstPage = 6;
    const firstContent = firstPage + n;
    const fonts = Object.entries(FONT_RESOURCES).map(([name, resource], i) => ({ name, resource, obj: 3 + i }));
    const fontDict = fonts.map((f) => `/${f.resource} ${f.obj} 0 R`).join(' ');

    const bodies = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      `<< /Type /Pages /Kids [${this.pages.map((_, i) => `${firstPage + i} 0 R`).join(' ')}] /Count ${n} >>`,
      ...fonts.map((f) => `<< /Type /Font /Subtype /Type1 /BaseFont /${f.name} /Encoding /WinAnsiEncoding >>`),
      ...this.pages.map((_, i) =>
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << ${fontDict} >> >> /Contents ${firstContent + i} 0 R >>`),
    ];
    const objects = bodies.map((body, i) => Buffer.from(`${i + 1} 0 obj\n${body}\nendobj\n`, 'latin1'));
    for (const [i, page] of this.pages.entries()) {
      const stream = Buffer.from(page.toString(), 'latin1');
      objects.push(Buffer.concat([
        Buffer.from(`${firstContent + i} 0 obj\n<< /Length ${stream.length} >>\nstream\n`, 'latin1'),
        stream,
        Buffer.from('\nendstream\nendobj\n', 'latin1'),
      ]));
    }

    const parts = [Buffer.from(HEADER, 'latin1')];
    let offset = parts[0].length;
    const offsets = [];
    for (const object of objects) {
      offsets.push(offset);
      parts.push(object);
      offset += object.length;
    }
    const size = objects.length + 1;
    const xref = ['xref\n', `0 ${size}\n`, '0000000000 65535 f \n', ...offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`)].join('');
    parts.push(Buffer.from(`${xref}trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF\n`, 'latin1'));
    return Buffer.concat(parts);
  }
}
