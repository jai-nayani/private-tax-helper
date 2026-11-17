"""Development aid: extract a published IRS Tax Table from its PDF into JSON.

NOT used by the tests, the cross-check or tax.mjs / tax.py. Those read the JSON this
script wrote. It is kept so a reader can see exactly how the JSON was made and can redo it
when the final 2026 table is published.

Needs two third-party packages, for this script only: pypdf and pymupdf.
  python3 -m venv .venv && .venv/bin/pip install pypdf pymupdf
  .venv/bin/python tools/extract_tax_table.py <pdf> <first_pdf_page> <last_pdf_page> \
      <table_header_y_pt_on_first_page> <source_id> <out.json>

Method: the table is read twice, by two unrelated extractors.
  1. pypdf text, one row per line of six numbers.
  2. pymupdf word boxes, grouped by line and by column block.
The script stops unless both give the same set of rows. It then checks that the rows tile
the table with no gap and no overlap, in the band widths the published table shows
(5 to 25 narrow rows, then 25 wide, then 50 wide), and that the tax never decreases.
The row page is the PDF page number (1-based), not the printed number.

Row layout in the JSON: [at_least, but_less_than, single, married_filing_jointly,
married_filing_separately, head_of_household, pdf_page]. All values are whole dollars, as
printed.
"""
import hashlib
import json
import re
import sys

import pymupdf
import pypdf

ROW = re.compile(r"^(\d[\d,]*) (\d[\d,]*) (\d[\d,]*) (\d[\d,]*) (\d[\d,]*) (\d[\d,]*)$")
NUM = re.compile(r"^\d[\d,]*$")


def to_int(s):
    return int(s.replace(",", ""))


def parse_pypdf(path, first, last):
    reader = pypdf.PdfReader(path)
    rows = []
    for page in range(first, last + 1):
        for line in (reader.pages[page - 1].extract_text() or "").split("\n"):
            m = ROW.match(line.strip())
            if m:
                rows.append((page, tuple(to_int(x) for x in m.groups())))
    return rows


def parse_words(path, first, last, header_y):
    doc = pymupdf.open(path)
    rows = []
    for page in range(first, last + 1):
        p = doc[page - 1]
        width = p.rect.width
        y_min = header_y if page == first else 60
        words = [w for w in p.get_text("words") if w[1] > y_min and NUM.match(w[4])]
        cols = {0: [], 1: [], 2: []}
        for w in words:
            c = 0 if w[0] < 0.343 * width else (1 if w[0] < 0.64 * width else 2)
            cols[c].append(w)
        for c in range(3):
            lines = {}
            for w in cols[c]:
                lines.setdefault(round((w[1] + w[3]) / 2 / 1.5), []).append(w)
            for key in sorted(lines):
                toks = [x[4] for x in sorted(lines[key], key=lambda x: x[0])]
                if len(toks) >= 6:
                    rows.append((page, tuple(to_int(x) for x in toks[-6:])))
    return rows


def expected_width(low):
    if low < 25:
        return {0: 5, 5: 10, 15: 10}[low]
    return 25 if low < 3000 else 50


def main():
    pdf, first, last, header_y, source_id, out = sys.argv[1:7]
    first, last, header_y = int(first), int(last), float(header_y)
    a = parse_pypdf(pdf, first, last)
    b = parse_words(pdf, first, last, header_y)
    if sorted(r for _, r in a) != sorted(r for _, r in b):
        raise SystemExit("the two extractors disagree; do not use this table")
    rows = sorted(a, key=lambda t: t[1][0])
    prev_hi = 0
    prev = None
    for page, r in rows:
        lo, hi = r[0], r[1]
        if lo != prev_hi:
            raise SystemExit(f"gap or overlap at {lo}")
        if hi - lo != expected_width(lo):
            raise SystemExit(f"unexpected band width at {lo}: {hi - lo}")
        if r[2] != r[4]:
            raise SystemExit(f"single and married-filing-separately columns differ at {lo}")
        if prev is not None and any(r[i] < prev[i] for i in range(2, 6)):
            raise SystemExit(f"tax decreases at {lo}")
        prev_hi, prev = hi, r
    if prev_hi != 100000:
        raise SystemExit("table does not end at 100,000")
    sha = hashlib.sha256(open(pdf, "rb").read()).hexdigest()
    doc = {
        "sourceId": source_id,
        "sourceSha256": sha,
        "pdfPages": [first, last],
        "columns": ["atLeast", "butLessThan", "single", "marriedFilingJointly",
                    "marriedFilingSeparately", "headOfHousehold", "pdfPage"],
        "rowCount": len(rows),
        "rows": [list(r) + [page] for page, r in rows],
    }
    with open(out, "w") as f:
        json.dump(doc, f, separators=(",", ":"))
        f.write("\n")
    print(f"{len(rows)} rows written to {out}")


if __name__ == "__main__":
    main()
