# Synthetic documents for development (T-INT-07)

`dev/` holds fake Forms W-2, 1099-INT and 1099-DIV, as text-layer PDFs and as photos and scans of
them, each with its ground truth: the values printed and where each one is on the page. Text
recognition with positions (T-MOB-03) and the reading model (T-MOB-05, T-MOB-06) are built and
tested against it.

**Everything here is synthetic and obviously fake.** Names contain SAMPLE or TEST, SSNs are masked
(`XXX-XX-1234`), EINs start with `00-`, states are `ZZ`, and every page says
"SYNTHETIC TEST DOCUMENT - NOT A REAL TAX FORM". **Real tax documents never go here** (AGENTS.md
Never 11 and 13): only the owner runs those through the app, on the owner's own machine (D-80).

The ground truth is what the generator printed. It is not a tax answer and never feeds the
engine's expected values.

The holdout set for gate G3 is not here. Another seat makes it separately, with its own layouts
and values, so it stays unseen while reading is built.

## What the set is

24 PDFs, from `tools/documents/generate.mjs` with seed 20261202:

| Layout | Documents | What it looks like |
| --- | --- | --- |
| `w2-grid` | 4 | the W-2 box grid, one copy |
| `w2-four-up` | 4 | four copies of one W-2 in the page's quarters (Copy B, Copy C, Copy 2, Copy 2) |
| `w2-list` | 4 | a payroll statement, one row per box |
| `int-grid` | 2 | the 1099-INT box grid |
| `int-statement` | 3 | a bank's year-end statement |
| `div-grid` | 2 | the 1099-DIV box grid |
| `div-statement` | 3 | a broker's year-end statement |
| `consolidated` | 2 | one broker's two-page statement: a 1099-INT section on page 1, a 1099-DIV section on page 2 |

Each document prints its amounts in one of three styles: `52,340.17`, `52340.17` or `$52,340.17`.
State and local boxes carry amounts too; they are listed as distractors (`others`), not kept boxes.

22 images, one of each single-page PDF, kinds assigned by the seeded generator: 9 `scan`
(grayscale, on a light lid, turned up to 1.5 degrees, a little blur and noise), 9 `photo` (on a
coloured background, in perspective: tilted up to 8 degrees, each corner moved on its own) and
4 `folded-photo` (a photo with a crease).

## How to regenerate

```bash
corepack pnpm documents:generate
```

It needs macOS with Xcode: the images come from `tools/documents/photograph.swift`, run with
`xcrun swift`. It removes and rewrites `dev/` only. The same seed gives the same bytes, images
included, so a regenerated set shows no diff. Options:

- `--seed N`: another seed.
- `--out DIR`: another folder, which must be inside `tests/documents/`.
- `--pdf-only`: the PDFs and the manifest, no images (no Xcode needed).

`corepack pnpm test` checks the committed set: every file against `manifest.json`, every PDF
byte for byte against the generator, every region against the text drawn in the PDF, and every
image's size and corners.

## The ground truth: `dev/manifest.json`

```jsonc
{
  "schemaVersion": 1,
  "seed": 20261202,
  "generator": "tools/documents/generate.mjs",
  "documents": [
    {
      "id": "w2-grid-01", "kind": "pdf", "file": "pdf/w2-grid-01.pdf", "sha256": "…",
      "layout": "w2-grid", "pages": 1,
      "forms": [{
        "form": "W-2",                       // "W-2" | "1099-INT" | "1099-DIV"
        "values": { "box1Wages": 8790829, … }, // the contract's fields in cents, without id, owner, provenance
        "regions": {
          "box1Wages": [{ "page": 1, "bbox": [x, y, width, height], "text": "87908.29" }],
          "box12.0.code": [ … ], "box12.0.amount": [ … ],
          "box13.retirementPlan": [ … ]       // an "X" in the box; no region when unchecked
        }
      }],
      "others": [{ "label": "W-2 box 16", "page": 1, "bbox": [ … ], "text": "87908.29" }]
    },
    {
      "id": "w2-grid-01-scan", "kind": "scan", "file": "images/w2-grid-01-scan.jpg", "sha256": "…",
      "source": "w2-grid-01", "page": 1, "width": 1377, "height": 1782,
      "corners": [[x, y], [x, y], [x, y], [x, y]],
      "render": { "dpi": 150, "canvas": [1377, 1782], … }
    }
  ]
}
```

- Field paths are the contract's names (`packages/contracts/src/types.ts`). A blank optional box
  prints nothing and has no region. In `w2-four-up` every field has four places, one per copy.
- `bbox` is in PDF points, origin at the bottom left of the page; `page` counts from 1; `x` is
  where the text starts, `y` is the baseline less a quarter of the font size, `height` is the font
  size. This is the contract's ProvenanceField `bbox`.
- An image takes its forms from its `source`. `corners` are where the page's top-left, top-right,
  bottom-right and bottom-left corners are in the image, in pixels, origin at the top left; with
  them a region can be mapped from the PDF page onto the image.
