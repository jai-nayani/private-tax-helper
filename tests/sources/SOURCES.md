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

## Register, added for T-VER-01 (fetched 2026-11-17, same session and method)

Used by `tests/fixtures/hand/`. Page numbers are PDF pages (the file's own page 1 is the form or the first page of the instructions). For SCH8812-INSTR-2026-DFT, SCH1A-2026-DFT, SCH3A-2026-DFT and I1099INT-2026-DFT the IRS prepends one "draft" cover page, so the printed page is the PDF page minus 1. Text was extracted with PyMuPDF and the key pages were rendered and read by eye.

| Id | Title | Status | Revision or publication date | URL | File | Bytes | SHA-256 |
|---|---|---|---|---|---|---|---|
| SCH1A-2026-DFT | Schedule 1-A (Form 1040) 2026, Additional Deductions (tips, overtime, car loan interest, seniors) | **DRAFT, not for filing** | Footer "Created 6/16/26"; server date 2026-09-04 | https://www.irs.gov/pub/irs-dft/f1040s1a--dft.pdf | `files/sch1a-2026-draft.pdf` | 167,291 | `e22aec7feb2f5b734e16ee74d70acfdfdc0d66a5292f69cf0ced3b87543d95ac` |
| SCH8812-2026 | Schedule 8812 (Form 1040) 2026, Credits for Qualifying Children and Other Dependents (the form) | **Final** (no draft stamp; on the IRS final-forms path) | Footer "Created 8/18/26"; server date 2026-11-09 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf | `files/sch8812-2026.pdf` | 96,696 | `05b96bd809b37cfd0c223ac0909d2d82645eb8bfd6244701189f40ab8a4ab45c` |
| SCH8812-INSTR-2026-DFT | 2026 Instructions for Schedule 8812 (Form 1040) | **DRAFT, not for filing** | Dated "Aug 18, 2026" (Catalog Number 59790P) | https://www.irs.gov/pub/irs-dft/i1040s8--dft.pdf | `files/sch8812-instr-2026-draft.pdf` | 502,615 | `d1b1893ee232e2cd909a94ac2ef3ba9f2bb2a9591f8f238a6c61b75db3bf4335` |
| SCH3A-2026-DFT | Schedule 3-A (Form 1040) 2026, Federal Public Benefit (refunded portion of certain refundable credits) | **DRAFT, not for filing** | Footer "Created 6/24/26"; server date 2026-08-20 | https://www.irs.gov/pub/irs-dft/f1040s3a--dft.pdf | `files/sch3a-2026-draft.pdf` | 148,642 | `787e1ae1eaa3e23a184074d0f437f6b2a8fe3f01290f366201f14eeecc82b8db` |
| W2-2026 | Form W-2 (wages paid in 2026; box 12 codes TP, TT, TA; box 14b Treasury Tipped Occupation Code) | **Final** | Footer "Created 1/7/26" (Cat. No. 10134D) | https://www.irs.gov/pub/irs-pdf/fw2.pdf | `files/fw2-2026.pdf` | 2,150,352 | `61eca7c81f16d3965819fe1f31be4fe68c1b2887a81f51172f1d2ed2b2b9f087` |
| IW2W3-2026 | 2026 General Instructions for Forms W-2 and W-3 (Catalog Number 25979S) | **Final** | Jan 29, 2026 | https://www.irs.gov/pub/irs-pdf/iw2w3.pdf | `files/iw2w3-2026.pdf` | 527,838 | `d16b9f506f039f5af24f01fad699b0b60d392ac7920fcff528c7d97740c792b6` |
| F1099INT-2024 | Form 1099-INT (Rev. January 2024), Copy B and "Instructions for Recipient" | **Final** (the revision in force; no 2026 revision of the form was found) | Rev. 1-2024 | https://www.irs.gov/pub/irs-pdf/f1099int.pdf | `files/f1099int-rev2024.pdf` | 538,774 | `ee7697c9b29374596fd9645b157b7312d121ae3c2f76bebf68908c3fc2b739e6` |
| F1099DIV-2024 | Form 1099-DIV (Rev. January 2024), Copy B and "Instructions for Recipient" | **Final** (same remark) | Rev. 1-2024 | https://www.irs.gov/pub/irs-pdf/f1099div.pdf | `files/f1099div-rev2024.pdf` | 542,425 | `4ea1de804ff1db921753bd6319beeccfe4647299e03d79816e04d852a9cd1435` |
| I1099INT-2026-DFT | Instructions for Forms 1099-INT and 1099-OID (Rev. December 2026) | **DRAFT** | Server date 2026-10-22 | https://www.irs.gov/pub/irs-dft/i1099int--dft.pdf | `files/i1099int-2026-12-draft.pdf` | 291,431 | `9e7f7e42ac284b19d9c96cdc1dac5cbd82aaf4a11f8e88e269e53e17750c8336` |
| N2025-67 | Notice 2025-67, 2026 amounts relating to retirement plans and IRAs (401(k) deferral limit; saver's credit income limits) | **Final** | Server date 2025-11-13 | https://www.irs.gov/pub/irs-drop/n-25-67.pdf | `files/n-25-67.pdf` | 133,701 | `1eea8f141b0cddd182f9f09b3bc8ffad683d27ceb806dfc6da126811dc0a1f8d` |

**What each is used for.**
- SCH1A-2026-DFT: line structure and amounts of Parts I, II, III, V and VI (tips: line 15; overtime: line 27; seniors: line 43; total: line 44 = Form 1040 line 13a). Its `$25,000`, `$12,500 ($25,000 joint)`, `$150,000 ($300,000 joint)`, `$75,000 ($150,000 joint)`, `$6,000`, `6%` and the `$100 per $1,000` step are printed on the form.
- I1040-2025 pp.101-110 ("Instructions for Schedule 1-A", final, tax year 2025) gives the rules in words; the 2026 instructions for Schedule 1-A are **not published**, so every tips, overtime and senior fixture is DRAFT-BASED and is settled by them.
- SCH8812-2026 and SCH8812-INSTR-2026-DFT: Part I, Part II-A, II-B, II-C, Credit Limit Worksheet A, Earned Income Chart, the valid-SSN rule, `$2,200`, `$500`, `$1,700`, `$2,500`, `15%`, `$5,100`.
- SCH3A-2026-DFT: line 8 "Are you or your spouse a U.S. citizen ... Yes. Enter -0- here and on Form 1040 ... line 32b", the reason line 32b is zero in every fixture (all filers are U.S. citizens).
- W2-2026 and IW2W3-2026: the meaning of box 12 codes TP and TT and of box 14b (PDF p.1, 2, 23, 24 of IW2W3-2026).
- F1099INT-2024, F1099DIV-2024 (p.5, recipient instructions) and I1099INT-2026-DFT (pp.4-5): boxes 1, 3, 4, 8 of Form 1099-INT and 1a, 1b, 2a, 4, 12 of Form 1099-DIV. The box numbers are the same in the Rev. 1-2024 forms and in the Rev. 12-2026 draft instructions.
- N2025-67: `$24,500` elective-deferral limit (p.1); saver's credit AGI limits for 2026 (pp.3-4): joint `$80,500`, head of household `$60,375`, all others `$40,250`.

**Not fetched, so not used.** The Form 1040 (2026) **instructions** (the standard deduction chart and worksheets, the earned income credit rules, the line instructions) do not exist yet; the 2025 instructions (I1040-2025) are used for the rule text and the 2026 amounts come from RP-2025-32 and the 2026 forms. No 2026 Instructions for Schedule 1-A, for Schedule B, or for Forms 1099-DIV were found (the 1099-DIV draft found is Rev. 12-2027 and is for a later year, so it is not used). Notice 2025-69 (tips and overtime guidance for 2025) and the proposed regulations were not needed: every rule used is stated in I1040-2025 pp.101-110 and in the forms.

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
