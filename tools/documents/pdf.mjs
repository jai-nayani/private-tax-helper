// T-INT-07: a minimal PDF writer, and text widths. Letter pages, PDF 1.4, uncompressed content streams.
// All text is printable ASCII only. Escapes \ ( ) in strings.

/** Escape PDF string: backslash and parentheses. */
export function pdfEscape(s) {
  return s.replace(/[\\()]/g, (c) => `\\${c}`);
}

/** Text width in points.
 * Courier: 600/1000 em for every character.
 * Helvetica: only for amounts. Digits and "$" 556, "," "." and space 278, "-" 333. Throw for any other character.
 */
export function textWidth(text, font, size) {
  const em = size / 1000;
  if (font === 'Courier') {
    return text.length * 600 * em;
  }
  if (font === 'Helvetica' || font === 'Helvetica-Bold') {
    let w = 0;
    for (const ch of text) {
      const code = ch.charCodeAt(0);
      if (code >= 48 && code <= 57) { // 0-9
        w += 556;
      } else if (code === 36) { // $
        w += 556;
      } else if (code === 44 || code === 46 || code === 32) { // , . space
        w += 278;
      } else if (code === 45) { // -
        w += 333;
      } else {
        throw new Error(`Helvetica width: character "${ch}" (U+${code.toString(16).padStart(4, '0')}) not in table`);
      }
    }
    return w * em;
  }
  throw new Error(`unknown font ${font}`);
}

/** A page's drawing commands as a string (uncompressed content stream). */
export class Page {
  constructor() {
    this.ops = [];
  }

  /** Set font and size. */
  setFont(name, size) {
    const map = { Courier: '/F1', 'Helvetica': '/F2', 'Helvetica-Bold': '/F3' };
    this.ops.push(`${map[name]} ${size} Tf`);
  }

  /** Draw text at (x, y) baseline. y is the baseline; text is drawn with Tj. */
  text(x, y, text, font, size) {
    this.ops.push(`BT ${font} ${size} Tf 1 0 0 1 ${x.toFixed(4)} ${y.toFixed(4)} Tm (${pdfEscape(text)}) Tj ET`);
  }

  /** Draw a line from (x1, y1) to (x2, y2) with width w. */
  line(x1, y1, x2, y2, w = 0.5) {
    this.ops.push(`${w.toFixed(2)} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  }

  /** Draw a rectangle stroke at (x, y) with width w, height h. */
  rect(x, y, w, h, lineWidth = 0.5) {
    this.ops.push(`${lineWidth.toFixed(2)} w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
  }

  /** Fill a rectangle with light gray (0.9), then restore to black. */
  fillRect(x, y, w, h) {
    this.ops.push(`0.9 g ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f 0 g`);
  }

  /** Draw a checkbox "X" at (x, y) with size. */
  checkbox(x, y, size, checked) {
    if (checked) {
      // Draw an X inside the box
      const pad = size * 0.15;
      this.ops.push(`BT /F1 ${size} Tf 1 0 0 1 ${(x + pad).toFixed(4)} ${(y + pad * 0.5).toFixed(4)} Tm (X) Tj ET`);
    }
  }

  toString() {
    return this.ops.join('\n');
  }
}

/** PDF document builder. */
export class Pdf {
  constructor() {
    this.pages = [];
    this.offsets = []; // byte offsets of each object
    this.objCount = 0;
  }

  /** Add a page and return it for drawing. */
  addPage() {
    const page = new Page();
    this.pages.push(page);
    return page;
  }

  /** Build the PDF as a Uint8Array (latin1 bytes). */
  toBytes() {
    // Object numbering:
    // 1: Catalog
    // 2: Pages
    // 3: Font Courier
    // 4: Font Helvetica
    // 5: Font Helvetica-Bold
    // 6..: Page objects (one per page)
    // 6+n..: Content stream objects (one per page)
    // Last: xref, trailer

    const pageCount = this.pages.length;
    const pageObjStart = 6;
    const contentObjStart = 6 + pageCount;

    // Build content stream objects first (we need their byte lengths for xref)
    const contentStreams = this.pages.map((page) => {
      const str = page.toString();
      // latin1 encoding
      return Buffer.from(str, 'latin1');
    });

    // Build all objects as byte arrays
    const objects = [];

    // 1: Catalog
    objects.push(Buffer.from('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n', 'latin1'));

    // 2: Pages
    const pageRefs = [];
    for (let i = 0; i < pageCount; i++) {
      pageRefs.push(`${pageObjStart + i} 0 R`);
    }
    objects.push(Buffer.from(`2 0 obj\n<< /Type /Pages /Kids [${pageRefs.join(' ')}] /Count ${pageCount} >>\nendobj\n`, 'latin1'));

    // 3: Font Courier
    objects.push(Buffer.from('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n', 'latin1'));

    // 4: Font Helvetica
    objects.push(Buffer.from('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n', 'latin1'));

    // 5: Font Helvetica-Bold
    objects.push(Buffer.from('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n', 'latin1'));

    // Page objects (6, 7, ...)
    for (let i = 0; i < pageCount; i++) {
      const contentObjNum = contentObjStart + i;
      const pageObj = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentObjNum} 0 R >>`;
      objects.push(Buffer.from(`${pageObjStart + i} 0 obj\n${pageObj}\nendobj\n`, 'latin1'));
    }

    // Content stream objects
    for (let i = 0; i < pageCount; i++) {
      const stream = contentStreams[i];
      const header = `${contentObjStart + i} 0 obj\n<< /Length ${stream.length} >>\nstream\n`;
      const footer = '\nendstream\nendobj\n';
      objects.push(Buffer.concat([
        Buffer.from(header, 'latin1'),
        stream,
        Buffer.from(footer, 'latin1'),
      ]));
    }

    // Concatenate all objects and record offsets
    let pdf = Buffer.alloc(0);
    this.offsets = [0]; // 0-based: offsets[objNum] = byte offset of that object (1-indexed)
    for (const obj of objects) {
      this.offsets.push(pdf.length);
      pdf = Buffer.concat([pdf, obj]);
    }

    // xref
    const xrefStart = pdf.length;
    let xref = 'xref\n';
    xref += `0 ${this.offsets.length}\n`;
    // First entry is free object
    xref += '0000000000 65535 f \n';
    for (let i = 1; i < this.offsets.length; i++) {
      const off = this.offsets[i].toString().padStart(10, '0');
      xref += `${off} 00000 n \n`;
    }
    pdf = Buffer.concat([pdf, Buffer.from(xref, 'latin1')]);

    // trailer
    const trailer = `trailer\n<< /Size ${this.offsets.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
    pdf = Buffer.concat([pdf, Buffer.from(trailer, 'latin1')]);

    return pdf;
  }
}

/** PDF header with the 4 mystery bytes. */
export const PDF_HEADER = Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1');

/** Write a complete PDF file to a Uint8Array. */
export function makePdf(pages) {
  const pdf = new Pdf();
  for (const page of pages) {
    pdf.addPage();
    // Copy the drawn ops from the provided page
    // Actually we need to accept the Page objects directly
  }
  // Better: let the caller add pages to a Pdf instance
  const doc = new Pdf();
  for (const page of pages) {
    // Can't easily copy Page; instead we make Pdf the main API
  }
  // We'll just export Pdf and Page classes
}

/** Create a complete PDF file bytes from a Pdf instance. */
export function finalizePdf(pdf) {
  const body = pdf.toBytes();
  return Buffer.concat([PDF_HEADER, body]);
}
