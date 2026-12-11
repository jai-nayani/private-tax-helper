// T-INT-07: the layouts. Each one draws a document's forms onto pages and returns
//   { pages, forms: [{ form, regions }], others }
// regions: for every ground-truth field, the places it is printed, keyed by field path
//   ("box1Wages", "employerName", "box12.0.code", "box13.retirementPlan"). A place is
//   { page, bbox: [x, y, width, height], text } in PDF points, origin bottom left, page from 1:
//   x where the text starts, y = baseline - 0.25 * size, width = textWidth, height = size.
// others: every other amount printed (state and local boxes), as { label, page, bbox, text }.
// Box labels follow the "Item" column of docs/RESEARCH/SCOPE_2026_CHECKED.md. Everything stays
// inside x 36..576 and y 36..756; font sizes are 7 to 11.

import { FONT_RESOURCES, Page, textWidth } from './pdf.mjs';
import { TRAIN_LAYOUTS } from './split.mjs';
import { Rng } from './values.mjs';

export const FOOTER_TEXT = 'SYNTHETIC TEST DOCUMENT - NOT A REAL TAX FORM';
export const BOUNDS = Object.freeze({ left: 36, right: 576, bottom: 36, top: 756 });

const LABEL_FONT = 'Helvetica';
const LABEL_SIZE = 7;
const PAD = 5;
const round2 = (v) => Math.round(v * 100) / 100;

/** Pages being drawn, with the regions of each form and the other amounts. */
class Sheet {
  constructor(formNames, format) {
    this.pages = [];
    this.forms = formNames.map((form) => ({ form, regions: {} }));
    this.others = [];
    this.format = format;
  }

  newPage() {
    this.pages.push(new Page());
    return this.pages.length - 1;
  }

  /** Draw text that is not ground truth (labels, identifiers, headings). */
  text(p, x, y, s, font, size) {
    this.pages[p].text(x, y, s, font, size);
  }

  /** Draw text and return its place. */
  place(p, x, y, s, font, size) {
    const bx = round2(x);
    const by = round2(y);
    this.pages[p].text(bx, by, s, font, size);
    return { page: p + 1, bbox: [bx, round2(by - 0.25 * size), textWidth(s, font, size), size], text: s };
  }

  region(f, key, p, x, y, s, font, size) {
    const regions = this.forms[f].regions;
    (regions[key] ??= []).push(this.place(p, x, y, s, font, size));
  }

  other(label, p, x, y, s, font, size) {
    this.others.push({ label, ...this.place(p, x, y, s, font, size) });
  }

  footer(p, pageLabel) {
    this.text(p, BOUNDS.left, 40, FOOTER_TEXT, 'Helvetica', 7);
    if (pageLabel) this.text(p, BOUNDS.right - textWidth(pageLabel, 'Courier', 7), 40, pageLabel, 'Courier', 7);
  }

  result() {
    return { pages: this.pages, forms: this.forms, others: this.others };
  }
}

/** A grid cell: its outline and its label (one or two lines) in the top-left corner. */
function cell(sheet, p, x, y, w, h, label, { shaded = false } = {}) {
  const page = sheet.pages[p];
  if (shaded) page.fillRect(x, y, w, h);
  page.rect(x, y, w, h);
  label.split('\n').forEach((line, i) => sheet.text(p, x + 3, y + h - 8 - 7 * i, line, LABEL_FONT, LABEL_SIZE));
  return { p, x, y, w, h };
}

/** An amount, right-aligned on a cell's value line. Blank (undefined) prints nothing. */
function cellAmount(sheet, c, f, key, cents, font, size) {
  if (cents === undefined) return;
  const s = sheet.format(cents);
  sheet.region(f, key, c.p, c.x + c.w - PAD - textWidth(s, font, size), c.y + PAD, s, font, size);
}

function cellOther(sheet, c, label, cents, font, size) {
  const s = sheet.format(cents);
  sheet.other(label, c.p, c.x + c.w - PAD - textWidth(s, font, size), c.y + PAD, s, font, size);
}

/** Text on a cell's value line at the left: a region when `key` is given. */
function cellText(sheet, c, s, size, f, key) {
  if (key) sheet.region(f, key, c.p, c.x + PAD, c.y + PAD, s, 'Courier', size);
  else sheet.text(c.p, c.x + PAD, c.y + PAD, s, 'Courier', size);
}

/** A 7 pt checkbox; when checked, an "X" inside it is the field's region. */
function checkbox(sheet, f, key, p, x, y, checked) {
  sheet.pages[p].rect(x, y, 7, 7);
  if (checked) sheet.region(f, key, p, x + 1.4, y + 1.2, 'X', 'Courier', 7);
}

/** Box 13: three captioned checkboxes in a cell, one row each when `stacked`, else side by side. */
function box13(sheet, c, f, values, stacked) {
  const boxes = [
    ['statutoryEmployee', 'Statutory employee', 'Statutory', 'employee'],
    ['retirementPlan', 'Retirement plan', 'Retirement', 'plan'],
    ['thirdPartySickPay', 'Third-party sick pay', 'Third-party', 'sick pay'],
  ];
  boxes.forEach(([field, caption, first, second], i) => {
    if (stacked) {
      const y = c.y + c.h - 22 - 12 * i;
      checkbox(sheet, f, `box13.${field}`, c.p, c.x + 16, y, values.box13[field]);
      sheet.text(c.p, c.x + 27, y + 1, caption, 'Courier', 7);
    } else {
      const x = c.x + 16 + 80 * i;
      checkbox(sheet, f, `box13.${field}`, c.p, x, c.y + 6, values.box13[field]);
      sheet.text(c.p, x + 10, c.y + 13, first, 'Courier', 7);
      sheet.text(c.p, x + 10, c.y + 5, second, 'Courier', 7);
    }
  });
}

/** Identifiers printed on a document; never part of the ground truth. */
function identifiers(rng, role) {
  const digits = (n) => String(rng.int(0, 10 ** n - 1)).padStart(n, '0');
  const street = rng.pick(['TEST STREET', 'SAMPLE AVENUE', 'EXAMPLE ROAD', 'PLACEHOLDER LANE']);
  const town = rng.pick(['SAMPLETOWN', 'TESTVILLE', 'EXAMPLE CITY']);
  return {
    ssn: `XXX-XX-${digits(4)}`,
    ein: `00-00000${digits(2)}`,
    account: `TEST-${digits(6)}`,
    control: `TEST-${digits(6)}`,
    stateId: `ZZ-${digits(6)}`,
    person: `${rng.pick(['TEST', 'SAMPLE'])} ${role} ${digits(2)}`,
    street: `${rng.int(100, 9899)} ${street}`,
    city: `${town} ZZ 00000`,
    payerStreet: `${rng.int(100, 9899)} ${rng.pick(['SAMPLE PLAZA', 'TEST PARKWAY', 'EXAMPLE SQUARE'])}`,
    payerCity: `${rng.pick(['SAMPLE HARBOR', 'TEST JUNCTION', 'EXAMPLE FALLS'])} ZZ 00000`,
  };
}

/** State and local amounts printed as distractors: whole percents of box 1, with BigInt. */
function stateLocal(cents, rng) {
  const pct = (whole) => Number((BigInt(cents) * BigInt(whole) * 2n + 100n) / 200n);
  return { stateWages: cents, stateTax: pct(rng.int(2, 6)), localWages: cents, localTax: pct(1) };
}

// ---------------------------------------------------------------- W-2

const W2_AMOUNT_CELLS = [
  ['box1Wages', '1 Wages, tips, other compensation'],
  ['box2FederalWithheld', '2 Federal income tax withheld'],
  ['box3SsWages', '3 Social security wages'],
  ['box4SsWithheld', '4 Social security tax withheld'],
  ['box5MedicareWages', '5 Medicare wages and tips'],
  ['box6MedicareWithheld', '6 Medicare tax withheld'],
];

/** One copy of the W-2 box grid filling the page. */
function w2Grid(values, { rng, format }) {
  const sheet = new Sheet(['W-2'], format);
  const p = sheet.newPage();
  const ids = identifiers(rng, 'EMPLOYEE');
  const state = stateLocal(values.box1Wages, rng);
  sheet.text(p, 36, 744, '2026 Form W-2 Wage and Tax Statement', 'Helvetica-Bold', 11);
  sheet.text(p, 36, 732, "Copy B - To Be Filed With Employee's FEDERAL Tax Return", 'Helvetica', 7);

  const [L, R1, R2] = [36, 306, 441];
  const amount = (c, key) => cellAmount(sheet, c, 0, key, values[key], 'Helvetica', 10);

  // Left column, from the top (724) down to 436.
  cellText(sheet, cell(sheet, p, L, 692, 270, 32, "a Employee's social security number"), ids.ssn, 9);
  cellText(sheet, cell(sheet, p, L, 660, 270, 32, 'b Employer identification number (EIN)'), ids.ein, 9);
  cell(sheet, p, L, 596, 270, 64, "c Employer's name, address, and ZIP code");
  sheet.region(0, 'employerName', p, L + PAD, 628, values.employerName, 'Courier', 9);
  sheet.text(p, L + PAD, 617, ids.payerStreet, 'Courier', 8);
  sheet.text(p, L + PAD, 607, ids.payerCity, 'Courier', 8);
  cellText(sheet, cell(sheet, p, L, 564, 270, 32, 'd Control number'), ids.control, 9);
  cell(sheet, p, L, 500, 270, 64, "e Employee's first name and initial    Last name");
  sheet.text(p, L + PAD, 532, ids.person, 'Courier', 9);
  cell(sheet, p, L, 436, 270, 64, "f Employee's address and ZIP code");
  sheet.text(p, L + PAD, 468, ids.street, 'Courier', 8);
  sheet.text(p, L + PAD, 458, ids.city, 'Courier', 8);

  // Right columns.
  W2_AMOUNT_CELLS.forEach(([key, label], i) => {
    const x = i % 2 === 0 ? R1 : R2;
    amount(cell(sheet, p, x, 692 - 32 * Math.floor(i / 2), 135, 32, label), key);
  });
  cell(sheet, p, R1, 596, 135, 32, '7 Social security tips');
  cell(sheet, p, R2, 596, 135, 32, '8 Allocated tips');
  cell(sheet, p, R1, 564, 135, 32, '9', { shaded: true });
  amount(cell(sheet, p, R2, 564, 135, 32, '10 Dependent care benefits'), 'box10DependentCare');
  amount(cell(sheet, p, R1, 532, 135, 32, '11 Nonqualified plans'), 'box11Nonqualified');
  box13(sheet, cell(sheet, p, R1, 468, 135, 64, '13'), 0, values, true);
  cell(sheet, p, R1, 436, 135, 32, '14 Other');
  ['12a', '12b', '12c', '12d'].forEach((label, i) => {
    const box = cell(sheet, p, R2, 532 - 32 * i, 135, 32, label);
    const entry = values.box12[i];
    if (!entry) return;
    cellText(sheet, box, entry.code, 9, 0, `box12.${i}.code`);
    cellAmount(sheet, box, 0, `box12.${i}.amount`, entry.amount, 'Helvetica', 10);
  });

  // State and local, below the grid.
  const s15 = cell(sheet, p, 36, 404, 60, 32, '15 State');
  cellText(sheet, s15, 'ZZ', 9);
  cellText(sheet, cell(sheet, p, 96, 404, 150, 32, "Employer's state ID number"), ids.stateId, 9);
  cellOther(sheet, cell(sheet, p, 246, 404, 165, 32, '16 State wages, tips, etc.'), 'W-2 box 16', state.stateWages, 'Helvetica', 10);
  cellOther(sheet, cell(sheet, p, 411, 404, 165, 32, '17 State income tax'), 'W-2 box 17', state.stateTax, 'Helvetica', 10);
  cellOther(sheet, cell(sheet, p, 36, 372, 180, 32, '18 Local wages, tips, etc.'), 'W-2 box 18', state.localWages, 'Helvetica', 10);
  cellOther(sheet, cell(sheet, p, 216, 372, 180, 32, '19 Local income tax'), 'W-2 box 19', state.localTax, 'Helvetica', 10);
  cellText(sheet, cell(sheet, p, 396, 372, 180, 32, '20 Locality name'), 'SAMPLE CITY', 9);

  sheet.footer(p);
  return sheet.result();
}

const W2_COPIES = [
  ['Copy B - To Be Filed With Employee\'s FEDERAL Tax Return', 36, 414],
  ["Copy C - For EMPLOYEE'S RECORDS", 315, 414],
  ['Copy 2 - For State, City, or Local Tax Return', 36, 56],
  ['Copy 2 - For State, City, or Local Tax Return', 315, 56],
];

/** Four copies of the same W-2 in the page's quarters; every field has four places. */
function w2FourUp(values, { rng, format }) {
  const sheet = new Sheet(['W-2'], format);
  const p = sheet.newPage();
  const ids = identifiers(rng, 'EMPLOYEE');
  const state = stateLocal(values.box1Wages, rng);
  const W = 261;
  const H = W / 2;
  const R = 26;
  for (const [caption, x0, y0] of W2_COPIES) {
    sheet.text(p, x0, y0 + 333, caption, 'Helvetica-Bold', 7);
    let top = y0 + 326;
    const row = () => (top -= R);
    const amount = (c, key) => cellAmount(sheet, c, 0, key, values[key], 'Helvetica', 8);

    row();
    sheet.region(0, 'employerName', p, x0 + PAD, top + PAD, values.employerName, 'Courier', 8);
    cell(sheet, p, x0, top, W, R, "c Employer's name");
    row();
    cellText(sheet, cell(sheet, p, x0, top, H, R, "a Employee's SSN"), ids.ssn, 8);
    cellText(sheet, cell(sheet, p, x0 + H, top, H, R, 'b Employer ID number (EIN)'), ids.ein, 8);
    for (let i = 0; i < W2_AMOUNT_CELLS.length; i += 2) {
      row();
      amount(cell(sheet, p, x0, top, H, R, W2_AMOUNT_CELLS[i][1]), W2_AMOUNT_CELLS[i][0]);
      amount(cell(sheet, p, x0 + H, top, H, R, W2_AMOUNT_CELLS[i + 1][1]), W2_AMOUNT_CELLS[i + 1][0]);
    }
    row();
    amount(cell(sheet, p, x0, top, H, R, '10 Dependent care benefits'), 'box10DependentCare');
    amount(cell(sheet, p, x0 + H, top, H, R, '11 Nonqualified plans'), 'box11Nonqualified');
    for (let i = 0; i < 4; i += 2) {
      row();
      for (const j of [i, i + 1]) {
        const box = cell(sheet, p, x0 + (j % 2) * H, top, H, R, `12${'abcd'[j]}`);
        const entry = values.box12[j];
        if (!entry) continue;
        cellText(sheet, box, entry.code, 8, 0, `box12.${j}.code`);
        cellAmount(sheet, box, 0, `box12.${j}.amount`, entry.amount, 'Helvetica', 8);
      }
    }
    row();
    box13(sheet, cell(sheet, p, x0, top, W, R, '13'), 0, values, false);
    row();
    cellText(sheet, cell(sheet, p, x0, top, W, R, "15 State    Employer's state ID number"), `ZZ    ${ids.stateId}`, 8);
    row();
    cellOther(sheet, cell(sheet, p, x0, top, H, R, '16 State wages, tips, etc.'), 'W-2 box 16', state.stateWages, 'Helvetica', 8);
    cellOther(sheet, cell(sheet, p, x0 + H, top, H, R, '17 State income tax'), 'W-2 box 17', state.stateTax, 'Helvetica', 8);
  }
  sheet.footer(p);
  return sheet.result();
}

/** A payroll statement: one row per box, the amount right-aligned. */
function w2List(values, { rng, format }) {
  const sheet = new Sheet(['W-2'], format);
  const p = sheet.newPage();
  const ids = identifiers(rng, 'EMPLOYEE');
  const state = stateLocal(values.box1Wages, rng);
  const size = 9;
  sheet.region(0, 'employerName', p, 36, 740, values.employerName, 'Courier', 11);
  sheet.text(p, 36, 726, '2026 W-2 WAGE AND TAX STATEMENT SUMMARY', 'Helvetica-Bold', 10);
  sheet.text(p, 36, 714, `EMPLOYER ID ${ids.ein}    CONTROL ${ids.control}`, 'Courier', 8);
  sheet.text(p, 36, 704, `EMPLOYEE ${ids.person}    SSN ${ids.ssn}`, 'Courier', 8);
  sheet.text(p, 36, 694, `${ids.street}, ${ids.city}`, 'Courier', 8);
  sheet.pages[p].line(36, 686, 576, 686);
  sheet.text(p, 36, 676, 'BOX     DESCRIPTION', 'Helvetica-Bold', 8);
  sheet.text(p, 528, 676, 'AMOUNT', 'Helvetica-Bold', 8);

  let y = 676;
  const next = () => {
    y -= 18;
    sheet.pages[p].line(36, y - 5, 576, y - 5, 0.25);
    return y;
  };
  const amountRow = (label, key) => {
    const cents = values[key];
    if (cents === undefined) return;
    const s = format(cents);
    sheet.text(p, 36, next(), label, 'Courier', size);
    sheet.region(0, key, p, 576 - textWidth(s, 'Courier', size), y, s, 'Courier', size);
  };
  for (const [key, label] of W2_AMOUNT_CELLS) amountRow(`Box ${label.replace(' ', '   ')}`, key);
  amountRow('Box 10  Dependent care benefits', 'box10DependentCare');
  amountRow('Box 11  Nonqualified plans', 'box11Nonqualified');
  values.box12.forEach((entry, i) => {
    const label = `Box 12${'abcd'[i]} Code `;
    sheet.text(p, 36, next(), label, 'Courier', size);
    sheet.region(0, `box12.${i}.code`, p, 36 + textWidth(label, 'Courier', size), y, entry.code, 'Courier', size);
    const s = format(entry.amount);
    sheet.region(0, `box12.${i}.amount`, p, 576 - textWidth(s, 'Courier', size), y, s, 'Courier', size);
  });
  for (const [field, caption] of [['statutoryEmployee', 'Statutory employee'], ['retirementPlan', 'Retirement plan'], ['thirdPartySickPay', 'Third-party sick pay']]) {
    sheet.text(p, 36, next(), `Box 13  ${caption}`, 'Courier', size);
    checkbox(sheet, 0, `box13.${field}`, p, 569, y - 1, values.box13[field]);
  }

  y -= 10;
  sheet.text(p, 36, next(), 'STATE AND LOCAL', 'Helvetica-Bold', 9);
  sheet.text(p, 36, next(), `Box 15  State ZZ    Employer's state ID number ${ids.stateId}`, 'Courier', size);
  for (const [box, caption, cents] of [
    [16, 'State wages, tips, etc.', state.stateWages],
    [17, 'State income tax', state.stateTax],
    [18, 'Local wages, tips, etc.', state.localWages],
    [19, 'Local income tax', state.localTax],
  ]) {
    const s = format(cents);
    sheet.text(p, 36, next(), `Box ${box}  ${caption}`, 'Courier', size);
    sheet.other(`W-2 box ${box}`, p, 576 - textWidth(s, 'Courier', size), y, s, 'Courier', size);
  }
  sheet.text(p, 36, next(), 'Box 20  Locality name    SAMPLE CITY', 'Courier', size);
  sheet.footer(p);
  return sheet.result();
}

// ---------------------------------------------------------------- 1099-INT and 1099-DIV

/** Rows of the right-hand grid: [field or null, label], one or two cells per row. */
const INT_GRID = [
  [['box1Interest', '1 Interest income'], ['box2EarlyWithdrawalPenalty', '2 Early withdrawal penalty']],
  [['box3TreasuryInterest', '3 Interest on U.S. Savings Bonds and\nTreasury obligations']],
  [['box4FederalWithheld', '4 Federal income tax withheld'], ['box5InvestmentExpenses', '5 Investment expenses']],
  [['box6ForeignTax', '6 Foreign tax paid'], [null, '7 Foreign country or U.S.\nterritory']],
  [['box8TaxExemptInterest', '8 Tax-exempt interest'], ['box9PrivateActivityBond', '9 Specified private activity\nbond interest']],
  [['box10MarketDiscount', '10 Market discount'], ['box11BondPremium', '11 Bond premium']],
  [['box12TreasuryBondPremium', '12 Bond premium on Treasury\nobligations'], ['box13TaxExemptBondPremium', '13 Bond premium on tax-exempt\nbond']],
  [[null, '14 Tax-exempt and tax credit bond CUSIP no.']],
];

const DIV_GRID = [
  [['box1aOrdinary', '1a Total ordinary dividends'], ['box1bQualified', '1b Qualified dividends']],
  [['box2aCapGainDistributions', '2a Total capital gain\ndistributions'], ['box2bUnrecapturedSection1250Gain', '2b Unrecaptured section 1250\ngain']],
  [['box2cSection1202Gain', '2c Section 1202 gain'], ['box2dCollectiblesGain', '2d Collectibles (28%) gain']],
  [['box2eSection897OrdinaryDividends', '2e Section 897 ordinary\ndividends'], ['box2fSection897CapitalGain', '2f Section 897 capital gain']],
  [['box3Nondividend', '3 Nondividend distributions'], ['box4FederalWithheld', '4 Federal income tax withheld']],
  [['box5Section199A', '5 Section 199A dividends'], ['box6InvestmentExpenses', '6 Investment expenses']],
  [['box7ForeignTax', '7 Foreign tax paid'], [null, '8 Foreign country or U.S.\npossession']],
  [['box9CashLiquidation', '9 Cash liquidation\ndistributions'], ['box10NoncashLiquidation', '10 Noncash liquidation\ndistributions']],
  [[null, '11 FATCA filing\nrequirement'], ['box12ExemptInterestDividends', '12 Exempt-interest dividends']],
  [['box13PrivateActivityBond', '13 Specified private activity bond interest\ndividends']],
];

const FORMS_1099 = {
  '1099-INT': { title: '2026 Form 1099-INT Interest Income', grid: INT_GRID, state: [15, 16, 17], heading: 'FORM 1099-INT  INTEREST INCOME' },
  '1099-DIV': { title: '2026 Form 1099-DIV Dividends and Distributions', grid: DIV_GRID, state: [14, 15, 16], heading: 'FORM 1099-DIV  DIVIDENDS AND DISTRIBUTIONS' },
};

/** A 1099 form-like grid: payer and recipient on the left, the boxes on the right. */
function grid1099(form, values, { rng, format }) {
  const spec = FORMS_1099[form];
  const sheet = new Sheet([form], format);
  const p = sheet.newPage();
  const ids = identifiers(rng, 'RECIPIENT');
  sheet.text(p, 36, 744, spec.title, 'Helvetica-Bold', 11);
  sheet.text(p, 36, 732, 'Copy B - For Recipient', 'Helvetica', 7);

  const L = 36;
  cell(sheet, p, L, 644, 270, 80, "PAYER'S name, street address, city or town, state or\nprovince, country, ZIP or foreign postal code");
  sheet.region(0, 'payerName', p, L + PAD, 682, values.payerName, 'Courier', 9);
  sheet.text(p, L + PAD, 671, ids.payerStreet, 'Courier', 8);
  sheet.text(p, L + PAD, 661, ids.payerCity, 'Courier', 8);
  cellText(sheet, cell(sheet, p, L, 612, 135, 32, "PAYER'S TIN"), ids.ein, 9);
  cellText(sheet, cell(sheet, p, L + 135, 612, 135, 32, "RECIPIENT'S TIN"), ids.ssn, 9);
  cellText(sheet, cell(sheet, p, L, 580, 270, 32, "RECIPIENT'S name"), ids.person, 9);
  cellText(sheet, cell(sheet, p, L, 548, 270, 32, 'Street address (including apt. no.)'), ids.street, 9);
  cellText(sheet, cell(sheet, p, L, 516, 270, 32, 'City or town, state or province, country, and ZIP or\nforeign postal code'), ids.city, 9);
  cellText(sheet, cell(sheet, p, L, 484, 270, 32, 'Account number (see instructions)'), ids.account, 9);

  let y = 724;
  for (const row of spec.grid) {
    y -= 34;
    const w = 270 / row.length;
    row.forEach(([key, label], i) => {
      const c = cell(sheet, p, 306 + w * i, y, w, 34, label);
      if (key) cellAmount(sheet, c, 0, key, values[key], 'Helvetica', 10);
    });
  }
  y -= 34;
  const [stateBox, idBox, taxBox] = spec.state;
  cellText(sheet, cell(sheet, p, 306, y, 60, 34, `${stateBox} State`), 'ZZ', 9);
  cellText(sheet, cell(sheet, p, 366, y, 105, 34, `${idBox} State identification\nno.`), ids.stateId, 8);
  const tax = Number((BigInt(values[spec.grid[0][0][0]]) * 3n + 50n) / 100n);
  cellOther(sheet, cell(sheet, p, 471, y, 105, 34, `${taxBox} State tax withheld`), `${form} box ${taxBox}`, tax, 'Helvetica', 10);

  sheet.footer(p);
  return sheet.result();
}

/** Statement rows for one form, from `y` down; returns the last baseline. */
function statementRows(sheet, f, p, form, values, y) {
  const spec = FORMS_1099[form];
  const size = 9;
  sheet.text(p, 36, y, spec.heading, 'Helvetica-Bold', 9);
  sheet.pages[p].line(36, y - 5, 576, y - 5);
  for (const row of spec.grid) {
    for (const [key, label] of row) {
      if (!key) continue;
      const [number, ...words] = label.replace('\n', ' ').split(' ');
      y -= 18;
      sheet.text(p, 36, y, `Box ${number.padEnd(4)}${words.join(' ')}`, 'Courier', size);
      if (values[key] !== undefined) {
        const s = sheet.format(values[key]);
        sheet.region(f, key, p, 576 - textWidth(s, 'Courier', size), y, s, 'Courier', size);
      }
      sheet.pages[p].line(36, y - 5, 576, y - 5, 0.25);
    }
  }
  const taxBox = spec.state[2];
  const tax = Number((BigInt(values[spec.grid[0][0][0]]) * 3n + 50n) / 100n);
  const s = sheet.format(tax);
  y -= 18;
  sheet.text(p, 36, y, `Box ${String(taxBox).padEnd(4)}State tax withheld (ZZ)`, 'Courier', size);
  sheet.other(`${form} box ${taxBox}`, p, 576 - textWidth(s, 'Courier', size), y, s, 'Courier', size);
  return y;
}

/** The header of a bank or broker statement page; the payer name is the form's region. */
function statementHeader(sheet, f, p, values, ids, continued) {
  sheet.region(f, 'payerName', p, 36, 740, values.payerName, 'Courier', 11);
  sheet.text(p, 36, 726, continued ? '2026 TAX INFORMATION STATEMENT (CONTINUED)' : '2026 TAX INFORMATION STATEMENT', 'Helvetica-Bold', 10);
  sheet.text(p, 36, 714, `PAYER'S TIN ${ids.ein}    ACCOUNT ${ids.account}`, 'Courier', 8);
  sheet.text(p, 36, 704, `RECIPIENT ${ids.person}    TIN ${ids.ssn}`, 'Courier', 8);
  sheet.text(p, 36, 694, `${ids.street}, ${ids.city}`, 'Courier', 8);
}

function statement1099(form, values, { rng, format }) {
  const sheet = new Sheet([form], format);
  const p = sheet.newPage();
  statementHeader(sheet, 0, p, values, identifiers(rng, 'RECIPIENT'), false);
  statementRows(sheet, 0, p, form, values, 670);
  sheet.footer(p);
  return sheet.result();
}

/** One broker's statement: page 1 the 1099-INT section, page 2 the 1099-DIV section. */
function consolidated(int, div, { rng, format }) {
  const sheet = new Sheet(['1099-INT', '1099-DIV'], format);
  const ids = identifiers(rng, 'RECIPIENT');
  for (const [f, values] of [[0, int], [1, div]]) {
    const p = sheet.newPage();
    statementHeader(sheet, f, p, values, ids, f === 1);
    statementRows(sheet, f, p, sheet.forms[f].form, values, 670);
    sheet.footer(p, `Page ${f + 1} of 2`);
  }
  return sheet.result();
}

// T-MOB-05e: every caption below is from the cited row's Item column of
// docs/RESEARCH/SCOPE_2026_CHECKED.md. A second spelling only drops words.
// The box number is separate so it survives any shortening and line wrap.
const VARIANT_BOXES = {
  'W-2': [
    ['1', 'W2-1', 'box1Wages', 'Wages, tips, other compensation', 'Wages, tips,'],
    ['2', 'W2-2', 'box2FederalWithheld', 'Federal income tax withheld', 'income tax withheld', 'Federal tax withheld'],
    ['3', 'W2-3', 'box3SsWages', 'Social security wages'],
    ['4', 'W2-4', 'box4SsWithheld', 'Social security tax withheld', 'Social security tax'],
    ['5', 'W2-5', 'box5MedicareWages', 'Medicare wages and tips', 'Medicare wages'],
    ['6', 'W2-6', 'box6MedicareWithheld', 'Medicare tax withheld', 'Medicare tax'],
    ['7', 'W2-7', null, 'Social security tips'],
    ['8', 'W2-8', null, 'Allocated tips'],
    ['9', 'W2-9', null, ''],
    ['10', 'W2-10', 'box10DependentCare', 'Dependent care benefits', 'Dependent care'],
    ['11', 'W2-11', 'box11Nonqualified', 'Nonqualified plans'],
    ['12a', 'W2-12-A', null, 'Code'],
    ['12b', 'W2-12-B', null, 'Code'],
    ['12c', 'W2-12-C', null, 'Code'],
    ['12d', 'W2-12-D', null, 'Code'],
    ['13', 'W2-13-statutory', 'box13.statutoryEmployee', 'Statutory employee'],
    ['13', 'W2-13-retirement', 'box13.retirementPlan', 'Retirement plan'],
    ['13', 'W2-13-sickpay', 'box13.thirdPartySickPay', 'Third-party sick pay'],
    ['14a', 'W2-14a', null, 'Other'],
    ['14b', 'W2-14b', null, 'Treasury Tipped Occupation Code(s)', 'Tipped Occupation Code(s)'],
    ['15', 'W2-15-20', null, 'State'],
    ['16', 'W2-15-20', null, 'State and local'],
    ['17', 'W2-15-20', null, 'State and local'],
    ['18', 'W2-15-20', null, 'local'],
    ['19', 'W2-15-20', null, 'local'],
    ['20', 'W2-15-20', null, 'local'],
  ],
  '1099-INT': [
    ['1', 'INT-1', 'box1Interest', 'Interest income', 'Interest'],
    ['2', 'INT-2', null, 'Early withdrawal penalty'],
    ['3', 'INT-3', 'box3TreasuryInterest', 'Interest on U.S. Savings Bonds and Treasury obligations', 'Interest on Treasury obligations'],
    ['4', 'INT-4', 'box4FederalWithheld', 'Federal income tax withheld (backup withholding)', 'Federal income tax withheld'],
    ['5', 'INT-5', null, 'Investment expenses'],
    ['6', 'INT-6', null, 'Foreign tax paid'],
    ['7', 'INT-7', null, 'Foreign country or U.S. territory'],
    ['8', 'INT-8', 'box8TaxExemptInterest', 'Tax-exempt interest'],
    ['9', 'INT-9', null, 'Specified private activity bond interest'],
    ['10', 'INT-10', null, 'Market discount'],
    ['11', 'INT-11', null, 'Bond premium'],
    ['12', 'INT-12', null, 'Bond premium on Treasury obligations'],
    ['13', 'INT-13', null, 'Bond premium on tax-exempt bond'],
    ['14', 'INT-14', null, 'Tax-exempt and tax credit bond CUSIP no.'],
    ['15', 'INT-15-17', null, 'State'],
    ['16', 'INT-15-17', null, 'state identification no.'],
    ['17', 'INT-15-17', null, 'state tax withheld'],
  ],
  '1099-DIV': [
    ['1a', 'DIV-1a', 'box1aOrdinary', 'Total ordinary dividends', 'ordinary dividends'],
    ['1b', 'DIV-1b', 'box1bQualified', 'Qualified dividends'],
    ['2a', 'DIV-2a', 'box2aCapGainDistributions', 'Total capital gain distributions', 'capital gain distributions'],
    ['2b', 'DIV-2b', null, 'Unrecaptured section 1250 gain'],
    ['2c', 'DIV-2c', null, 'Section 1202 gain'],
    ['2d', 'DIV-2d', null, 'Collectibles (28%) gain'],
    ['2e', 'DIV-2e', null, 'Section 897 ordinary dividends'],
    ['2f', 'DIV-2f', null, 'Section 897 capital gain'],
    ['3', 'DIV-3', null, 'Nondividend distributions'],
    ['4', 'DIV-4', 'box4FederalWithheld', 'Federal income tax withheld (backup withholding)', 'Federal income tax withheld'],
    ['5', 'DIV-5', 'box5Section199A', 'Section 199A dividends', '199A dividends'],
    ['6', 'DIV-6', null, 'Investment expenses'],
    ['7', 'DIV-7', 'box7ForeignTax', 'Foreign tax paid', 'Foreign tax'],
    ['8', 'DIV-8', null, 'Foreign country or U.S. possession'],
    ['9', 'DIV-9', null, 'Cash liquidation distributions'],
    ['10', 'DIV-10', null, 'Noncash liquidation distributions'],
    ['11', 'DIV-11', null, 'FATCA filing requirement'],
    ['12', 'DIV-12', 'box12ExemptInterestDividends', 'Exempt-interest dividends'],
    ['13', 'DIV-13', null, 'Specified private activity bond interest dividends'],
    ['14', 'DIV-14-16', null, 'State'],
    ['15', 'DIV-14-16', null, 'State'],
    ['16', 'DIV-14-16', null, 'State'],
  ],
};

/** Box numbers that each copy of a varied form prints, including blanks. */
export function variantBoxNumbers(form) {
  return VARIANT_BOXES[form].map(([number]) => number);
}

/** Draw choices on a stream that is independent of the document's values and identifiers. */
export function drawVariant(layout, documentSeed) {
  if (!TRAIN_LAYOUTS.includes(layout)) throw new Error(`VARIANT_LAYOUT: ${layout}`);
  const rng = new Rng((documentSeed ^ 0x63d83595) >>> 0);
  const w2 = layout.startsWith('w2-');
  const grid = layout.endsWith('-grid');
  const arrangement = w2 ? rng.pick(['single', 'single', 'side-by-side', 'stacked']) : 'single';
  const forms = w2 ? ['W-2'] : layout === 'consolidated' ? ['1099-INT', '1099-DIV']
    : [layout === 'int-grid' ? '1099-INT' : '1099-DIV'];
  return {
    arrangement, copies: arrangement === 'single' ? 1 : 2,
    leftInset: rng.int(4, 10), rightInset: rng.int(4, 10), topInset: rng.int(0, 12),
    gap: rng.int(12, 22), division: rng.int(47, 53),
    forms: forms.map((form) => {
      const columns = grid ? arrangement === 'stacked' ? 3 : arrangement === 'side-by-side' ? 2 : rng.int(2, 3)
        : arrangement === 'stacked' ? 2 : arrangement === 'side-by-side' ? 1 : rng.int(1, 2);
      const fields = VARIANT_BOXES[form].map(([, , , ...wordings], index) => ({
        index, wording: rng.int(0, wordings.length - 1),
      }));
      return {
        grid, columns, fields: rng.shuffle(fields), byColumn: rng.int(0, 1) === 1,
        weights: Array.from({ length: columns }, () => rng.int(90, 110)),
        labelSize: rng.int(7, 11), amountSize: rng.int(7, 11),
        amountFont: rng.pick(Object.keys(FONT_RESOURCES)),
        rightAlign: rng.int(0, 1) === 1, amountFirst: !grid && rng.int(0, 1) === 1,
        rowPads: Array.from({ length: 4 }, () => rng.int(1, 4)),
        extraHeaders: rng.int(0, 2), extraDistractors: rng.int(0, w2 ? 2 : 1),
      };
    }),
  };
}

function wrapCaption(label, width, size) {
  const lines = [];
  let line = '';
  for (const word of label.split(' ')) {
    const next = line === '' ? word : `${line} ${word}`;
    if (textWidth(next, 'Courier', size) <= width) line = next;
    else {
      if (line === '' || textWidth(word, 'Courier', size) > width) return null;
      lines.push(line);
      line = word;
    }
  }
  return [...lines, line];
}

function variantFrames(variant) {
  const left = BOUNDS.left + variant.leftInset;
  const right = BOUNDS.right - variant.rightInset;
  const top = BOUNDS.top - variant.topInset;
  const bottom = BOUNDS.bottom + 20;
  const gap = variant.gap;
  if (variant.arrangement === 'side-by-side') {
    const split = left + (right - left - gap) * variant.division / 100;
    return [{ left, right: split, top, bottom }, { left: split + gap, right, top, bottom }];
  }
  if (variant.arrangement === 'stacked') {
    // Equal vertical space keeps both copies readable after accounting for their headers.
    const split = (top + bottom) / 2;
    return [{ left, right, top, bottom: split + gap / 2 }, { left, right, top: split - gap / 2, bottom }];
  }
  return [{ left, right, top, bottom }];
}

function variantRows(form, values, choice, format, rng) {
  const w2 = form === 'W-2';
  const sourceAmount = w2 ? values.box1Wages : form === '1099-INT' ? values.box1Interest : values.box1aOrdinary;
  const state = stateLocal(sourceAmount, rng);
  const distractors = w2 ? { 16: state.stateWages, 17: state.stateTax }
    : { [form === '1099-INT' ? 17 : 16]: state.stateTax };
  if (choice.extraDistractors > 0) distractors[w2 ? '18' : form === '1099-INT' ? '15' : '14'] = state.localWages;
  if (w2 && choice.extraDistractors > 1) distractors['19'] = state.localTax;
  return choice.fields.map(({ index, wording }) => {
    const [number, , key, ...wordings] = VARIANT_BOXES[form][index];
    const label = [number, wordings[wording]].filter(Boolean).join(' ');
    const row = { label, items: [] };
    if (w2 && number.startsWith('12')) {
      const position = number.charCodeAt(2) - 'a'.charCodeAt(0);
      const pair = values.box12[position];
      if (pair) row.items.push({ key: `box12.${position}.code`, text: pair.code, code: true },
        { key: `box12.${position}.amount`, text: format(pair.amount) });
    } else if (key?.startsWith('box13.')) {
      if (values.box13[key.split('.')[1]]) row.items.push({ key, text: 'X', code: true });
    } else if (key && values[key] !== undefined) row.items.push({ key, text: format(values[key]) });
    else if (Object.hasOwn(distractors, number)) {
      row.items.push({ label: `${form} box ${number}`, text: format(distractors[number]) });
    }
    return row;
  });
}

function variantTable(rows, choice, frame) {
  const gutter = choice.grid ? 0 : 10;
  const available = frame.right - frame.left - (choice.columns - 1) * gutter;
  const sum = choice.weights.reduce((a, b) => a + b);
  let x = frame.left;
  const columns = choice.weights.map((weight) => {
    const width = available * weight / sum;
    const column = { x, width };
    x += width + gutter;
    return column;
  });
  const count = Math.ceil(rows.length / columns.length);
  for (let reduction = 0; reduction <= 4; reduction += 1) {
    const labelSize = Math.max(7, choice.labelSize - reduction);
    const amountSize = Math.max(7, choice.amountSize - reduction);
    // Longest amount, and space for the separate Box 12 code in a statement row.
    const valueWidth = Math.max(62, ...rows.map(({ items }) => items.reduce((total, item) =>
      total + textWidth(item.text, item.code ? 'Courier' : choice.amountFont, amountSize) + 4, 0)));
    const matrix = Array.from({ length: count }, (_, row) => columns.map((column, col) => {
      const index = choice.byColumn ? col * count + row : row * columns.length + col;
      const entry = rows[index];
      if (!entry) return null;
      const labelWidth = column.width - 10 - (choice.grid ? 0 : valueWidth + 3);
      return { column, entry, lines: wrapCaption(entry.label, labelWidth, labelSize) };
    }));
    if (matrix.some((row) => row.some((cell) => cell && cell.lines === null))) continue;
    const heights = matrix.map((row, i) => {
      const lines = Math.max(1, ...row.map((cell) => cell?.lines.length ?? 0));
      const labels = lines * (labelSize + 1);
      return (choice.grid ? labels + amountSize + 4 : Math.max(labels, amountSize + 2))
        + Math.max(1, choice.rowPads[i % choice.rowPads.length] - reduction) + 4;
    });
    if (heights.reduce((a, b) => a + b, 0) <= frame.top - frame.bottom) {
      return { matrix, heights, labelSize, amountSize, valueWidth };
    }
  }
  throw new Error('VARIANT_FIT: could not fit the synthetic boxes inside the page');
}

function drawVariantTable(sheet, p, f, rows, choice, frame) {
  const { matrix, heights, labelSize, amountSize, valueWidth } = variantTable(rows, choice, frame);
  let top = frame.top;
  matrix.forEach((row, i) => {
    const bottom = top - heights[i];
    for (const { column: { x, width }, entry, lines } of row.filter(Boolean)) {
      if (choice.grid) sheet.pages[p].rect(x, bottom, width, heights[i]);
      else sheet.pages[p].line(x, bottom, x + width, bottom, 0.25);
      const labelX = x + 5 + (choice.amountFirst ? valueWidth + 3 : 0);
      lines.forEach((line, j) => sheet.text(p, labelX, top - 3 - labelSize - j * (labelSize + 1), line, 'Courier', labelSize));

      const valueLeft = choice.grid || choice.amountFirst ? x + 5 : x + width - 5 - valueWidth;
      const valueRight = choice.amountFirst ? x + 5 + valueWidth : x + width - 5;
      const valueY = choice.grid ? bottom + 4 : top - 3 - amountSize;
      const widths = entry.items.map((item) => textWidth(item.text, item.code ? 'Courier' : choice.amountFont, amountSize));
      const total = widths.reduce((a, b) => a + b, 0) + 4 * Math.max(0, widths.length - 1);
      let valueX = choice.rightAlign ? valueRight - total : valueLeft;
      entry.items.forEach((item, j) => {
        const font = item.code ? 'Courier' : choice.amountFont;
        if (item.key) sheet.region(f, item.key, p, valueX, valueY, item.text, font, amountSize);
        else sheet.other(item.label, p, valueX, valueY, item.text, font, amountSize);
        valueX += widths[j] + 4;
      });
    }
    top = bottom;
  });
}

function varietyDocument(doc, { variant, rng, format }) {
  if (!TRAIN_LAYOUTS.includes(doc.layout)) throw new Error(`VARIANT_LAYOUT: ${doc.layout}`);
  const sheet = new Sheet(doc.forms.map((form) => form.form), format);
  const w2 = doc.layout.startsWith('w2-');
  const grid = doc.layout.endsWith('-grid');
  const frames = variantFrames(variant);
  if (frames.length !== variant.copies || (!w2 && frames.length !== 1) ||
      variant.forms.length !== doc.forms.length || variant.forms.some((choice) => choice.grid !== grid)) {
    throw new Error(`VARIANT_LAYOUT: invalid variant for ${doc.layout}`);
  }
  const ids = identifiers(rng, w2 ? 'EMPLOYEE' : 'RECIPIENT');
  for (const [f, { form, values }] of doc.forms.entries()) {
    const p = sheet.newPage();
    const choice = variant.forms[f];
    const rows = variantRows(form, values, choice, format, rng);
    frames.forEach((frame, copy) => {
      const left = frame.left + 3;
      let top = frame.top - 10;
      const key = w2 ? 'employerName' : 'payerName';
      const caption = `2026 FORM ${form}${variant.copies > 1 ? `  COPY ${copy + 1}` : ''}`;
      sheet.text(p, left, top, caption, 'Courier', 9);
      sheet.region(f, key, p, left, top -= 11, values[key], 'Courier', 9);
      sheet.text(p, left, top -= 10, `${ids.ein}   ${ids.ssn}`, 'Courier', 8);
      for (const header of ['SAMPLE STATEMENT', 'FOR YOUR RECORDS'].slice(0, choice.extraHeaders)) {
        sheet.text(p, left, top -= 10, header, 'Courier', 8);
      }
      drawVariantTable(sheet, p, f, rows, choice, { ...frame, top: top - 7 });
    });
    sheet.footer(p, doc.forms.length > 1 ? `Page ${f + 1} of ${doc.forms.length}` : undefined);
  }
  return sheet.result();
}

/**
 * Draw one document. `doc` is { layout, forms: [{ form, values }] }; `rng` gives the printed
 * identifiers; `format` prints every amount of the document in one style.
 */
export function layoutDocument(doc, { rng, format, variant }) {
  if (variant !== undefined) return varietyDocument(doc, { rng, format, variant });
  const opts = { rng, format };
  const [first, second] = doc.forms;
  switch (doc.layout) {
    case 'w2-grid': return w2Grid(first.values, opts);
    case 'w2-four-up': return w2FourUp(first.values, opts);
    case 'w2-list': return w2List(first.values, opts);
    case 'int-grid': return grid1099('1099-INT', first.values, opts);
    case 'div-grid': return grid1099('1099-DIV', first.values, opts);
    case 'int-statement': return statement1099('1099-INT', first.values, opts);
    case 'div-statement': return statement1099('1099-DIV', first.values, opts);
    case 'consolidated': return consolidated(first.values, second.values, opts);
    default: throw new Error(`unknown layout ${doc.layout}`);
  }
}
