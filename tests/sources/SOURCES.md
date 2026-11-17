# Sources used by the verifier

Every rate, threshold, row and rule in `tests/reference/` and `tests/fixtures/hand/` comes from one of these, with a citation (id and page). Fetched on **2026-11-17** by the verifier session (Sonnet 5.5, decision D-79), over HTTPS, with a generic browser user agent. Nothing was taken from `packages/**`, `docs/SPIKE/**`, `docs/RESEARCH/generated/**`, `docs/RESEARCH/IRS_ENGINE_NOTES.md`, `docs/ARCHITECT_REVIEW.md`, `docs/TAX_PRIMER.md` or `docs/RESEARCH/VERIFICATION_LOG.md` (decision D-66).

**Page numbers.** "p.N" is the page number printed on the page. For PUB1040-2026-DFT the PDF page is N + 1 (the draft adds a cover note). For I1040-2025, RP-2025-32, RP-2024-40 and PUB550-2025 the PDF page and the printed page are the same.

**How each number was read.** PDF text was extracted with two unrelated tools, and the key pages (rate tables, worksheet pages, table pages) were rendered to images and read by eye. The Tax Table was extracted twice, by two independent extractors, which must agree row for row (`tests/reference/tax2026/tools/extract_tax_table.py`).

## Register

| Id | Title | Status | Revision or publication date | URL | File | Bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| RP-2025-32 | Rev. Proc. 2025-32, inflation-adjusted items for 2026 (modifies Rev. Proc. 2024-40) | **Final** | Figures as in effect Oct 9, 2025; file dated 2025-10-17 | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf | `files/rp-25-32.pdf` | 260,406 | `e9ada115fb43a4af5ea326ca91edd40ab0bf29b9be01d2c13d7b8fa96214635b` |
| RP-2024-40 | Rev. Proc. 2024-40, inflation-adjusted items for 2025 | **Final** | Figures as in effect Oct 22, 2024; IRB 2024-45 | https://www.irs.gov/pub/irs-drop/rp-24-40.pdf | `files/rp-24-40.pdf` | 249,076 | `4de9db6b6662b5c305a59100a027051628823b42fd5817ea4e383ad4c302af1f` |
| PUB1040-2026-DFT | Publication 1040 (2026), Tax and Earned Income Credit Tables ("For use in preparing 2026 Returns"; contains the 2026 Tax Table and the 2026 Tax Computation Worksheet) | **DRAFT, not for filing** | Document dated Aug 28, 2026; posted on IRS.gov 2026-09-16 | https://www.irs.gov/pub/irs-dft/p1040--dft.pdf | `files/p1040-2026-draft.pdf` | 2,705,378 | `407bc35ab09aaf034689341d7469b9b082cd2ceaa652e38ca5874c1dd1c3f12e` |
| F1040-2026-DFT | Form 1040 (2026), U.S. Individual Income Tax Return (line labels only) | **DRAFT, not for filing** | Created 8/19/26; posted 2026-09-17 | https://www.irs.gov/pub/irs-dft/f1040--dft.pdf | `files/f1040-2026-draft.pdf` | 408,372 | `e044e765ace334c76bda7910bd3193fc813c7789d06340124359b885c98d58d0` |
| I1040-2025 | Instructions for Form 1040 and 1040-SR (2025), Catalog No. 24811V | **Final** (tax year 2025) | Feb 25, 2026 | https://www.irs.gov/pub/irs-pdf/i1040gi.pdf | `files/i1040gi-2025-final.pdf` | 4,434,643 | `482e9c487c608f1bbeaceef35bc3c0933e8b35443cfff447e4279d590468364a` |
| PUB550-2025 | Publication 550 (2025), Investment Income and Expenses (only Table 4-4, p.103, is used) | **Final** (tax year 2025) | Mar 6, 2026 | https://www.irs.gov/pub/irs-pdf/p550.pdf | `files/p550-2025.pdf` | 2,401,930 | `83552968a07e63d1c81e5b4f311fc0e54728b5ff9654b5a0d2ba6292c5574317` |
| USC26-S3 | 26 U.S.C. § 3, Tax tables for individuals (U.S. Code 2023 edition, GPO). The text on Cornell LII (https://www.law.cornell.edu/uscode/text/26/3, fetched, not saved) is the same. | Statute | 2023 edition | https://www.govinfo.gov/content/pkg/USCODE-2023-title26/html/USCODE-2023-title26-subtitleA-chap1-subchapA-partI-sec3.htm | `files/usc26-sec3-govinfo-2023.html` | 16,640 | `b7ae7c4dd646bafc3f9f9caeb37ce1598e6cedf30686662e24f87daa73de9584` |
| IRS-DRAFT-INDEX | IRS "Draft Tax Forms" index, searched for "1040" (evidence of which 1040 drafts exist) | Web page, a snapshot | Fetched 2026-11-17 | https://www.irs.gov/draft-tax-forms?find=1040&items_per_page=200&order=picklist_revision_date_iso&sort=desc | `files/irs-draft-forms-search-1040-2026-11-17.html` | 192,551 | `12a8aa85e1903a652d0f57b15eca63a3efacdb2d99d227adca2a5f1cd91c8e66` |

No file is above 5 MB. All are committed.

## Fetched and not used

| What | URL | Why not used | SHA-256 (not committed) |
|---|---|---|---|
| `i1040gi--dft.pdf`, 4,550,250 bytes, server date 2026-02-26 | https://www.irs.gov/pub/irs-dft/i1040gi--dft.pdf | It is the DRAFT of the **2025** Instructions for Form 1040 (same text as I1040-2025). It is not the 2026 draft. | `24ad652c8f89a778990720873c13ff0d7fa35485a991a288bd9625804e5d932f` |
| 26 CFR § 1.3-1 (eCFR, 2026-11-01) | https://www.ecfr.gov/api/versioner/v1/full/2026-11-01/title-26.xml?part=1&section=1.3-1 | An old optional-tax rule (income under $10,000). It says nothing about how Tax Table rows are built. | n/a |
| IRS "About Form 1040" page | https://www.irs.gov/forms-pubs/about-form-1040 | Announcements only; no revision list. It records a correction of Jan 21, 2025 "to the tax rate schedules in the 2024 Instructions for Form 1040", a reminder that published figures get corrected. | n/a |

## What was NOT published when these were fetched (2026-11-17)

- **The 2026 Instructions for Form 1040 (and 1040-SR) are not published, not even as a draft.** `https://www.irs.gov/pub/irs-pdf/i1040gi.pdf` and `https://www.irs.gov/pub/irs-dft/i1040gi--dft.pdf` both still serve the **2025** edition. The IRS draft index (IRS-DRAFT-INDEX) lists no 2026 "Instructions for Form 1040" row; its latest 1040 instruction rows are tax year 2025 (posted 2026-02-26). Consequences:
  1. The 2026 Tax Table and Tax Computation Worksheet are taken from **Publication 1040 (2026) draft** (PUB1040-2026-DFT), whose own cover page (PDF p.2) says the booklet holds only the tax and earned income credit tables taken from the Instructions for Form 1040 (and 1040-SR). Everything that depends on it is **DRAFT-BASED**.
  2. The 2026 Qualified Dividends and Capital Gain Tax Worksheet is not published. Its layout comes from the 2025 final worksheet (I1040-2025 p.38); its two year-specific amounts (lines 6 and 13) come from RP-2025-32 p.13. That is **DRAFT-BASED** and the 2026 layout is **UNVERIFIED** until the 2026 instructions appear.
  3. The 2026 text for the rounding rule and the "$100,000" rule is taken from the 2025 instructions (I1040-2025 p.23 and p.36). The 2026 draft Pub. 1040 is consistent with both (its worksheet starts at "At least $100,000", its table ends at 100,000), but the 2026 sentences themselves are **UNVERIFIED**.
- The 2026 Form 1040 is available only as a **draft** (F1040-2026-DFT). It is used only to confirm the line labels the worksheet refers to: line 3a "Qualified dividends", line 7a "Capital gain or (loss)" (draft form page 1 = PDF p.2), line 15 "taxable income" and line 16 "Tax" (draft form page 2 = PDF p.3).

## When the final documents appear

Re-fetch the 2026 Instructions for Form 1040 (final). Then (1) re-run `tests/reference/tax2026/tools/extract_tax_table.py` on its Tax Table pages and diff the result against `tests/reference/tax2026/data/tax_table_2026_draft.json`; (2) compare its Tax Computation Worksheet and its Qualified Dividends and Capital Gain Tax Worksheet with `tax.mjs`; (3) update this register and the README, and remove the DRAFT-BASED labels that the final settles.
