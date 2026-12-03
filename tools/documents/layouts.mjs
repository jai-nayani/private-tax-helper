// T-INT-07: the layouts: values -> drawn pages, regions, others.
// Each layout takes a document's values and the rng and returns { pages, regions, others }.
// pages: array of Page objects (from pdf.mjs)
// regions: for every ground-truth field, list of places it is printed. Keys are field paths.
//   Each place is { page, bbox: [x, y, width, height], text } in PDF points, origin bottom-left.
//   x = where text starts, y = baseline - 0.25 * size, width = textWidth, height = size.
// others: every other amount printed (e.g. W-2 boxes 15-20), as { label, page, bbox, text }.

import { Page, textWidth } from './pdf.mjs';
import { formatCents, formatCentsComma, formatCentsDollarComma, BOX12_CODES } from './values.mjs';

/** Convert cents to one of the three amount formats, chosen by rng. */
export function formatAmount(rng, cents) {
  const choice = rng.int(0, 2);
  if (choice === 0) return formatCents(cents);
  if (choice === 1) return formatCentsComma(cents);
  return formatCentsDollarComma(cents);
}

/** Draw a footer on every page (in Courier so width is known). */
function drawFooter(page, pageNum, totalPages) {
  const text = 'SYNTHETIC TEST DOCUMENT - NOT A REAL TAX FORM';
  const w = textWidth(text, 'Courier', 7);
  page.text((612 - w) / 2, 18, text, 'Courier', 7);
}

/** Record a region. Page numbers are 1-based. */
function addRegion(regions, key, pageIdx, x, y, font, size, text) {
  const w = textWidth(text, font, size);
  const h = size;
  const bbox = [x, y - 0.25 * size, w, h];
  if (!regions[key]) regions[key] = [];
  regions[key].push({ page: pageIdx + 1, bbox, text });
}

/** Record an "other" amount. Page numbers are 1-based. */
function addOther(others, label, pageIdx, x, y, font, size, text) {
  const w = textWidth(text, font, size);
  const h = size;
  const bbox = [x, y - 0.25 * size, w, h];
  others.push({ label, page: pageIdx + 1, bbox, text });
}

/** Draw a box with label at top-left and value below, inside the box. */
function drawLabeledBox(page, regions, key, x, y, boxW, boxH, label, labelSize, valueText, valueFont, valueSize, rng, pageIdx) {
  // Label at top-left (5-7pt)
  page.text(x + 4, y + boxH - labelSize - 2, label, 'Courier', labelSize);
  // Value below, centered horizontally in the box
  const valW = textWidth(valueText, valueFont, valueSize);
  const valX = x + (boxW - valW) / 2;
  const valY = y + boxH / 2 + valueSize / 2 - 2;
  addRegion(regions, key, pageIdx, valX, valY, valueFont, valueSize, valueText);
  page.text(valX, valY, valueText, valueFont, valueSize);
  // Box outline
  page.rect(x, y, boxW, boxH);
}

/** W-2 Grid Layout: one copy, labels with box numbers and Item text. */
export function layoutW2Grid(values, rng) {
  const pages = [];
  const regions = {};
  const others = [];
  const page = new Page();
  pages.push(page);

  const margin = 48;
  const boxH = 32;
  const boxW = 400;
  const startY = 792 - margin - boxH;

  let y = startY;

  // Pre-choose formats for each value (once per document)
  const formats = {
    box1Wages: formatAmount(rng, values.box1Wages),
    box2FederalWithheld: formatAmount(rng, values.box2FederalWithheld),
    box3SsWages: formatAmount(rng, values.box3SsWages),
    box4SsWithheld: formatAmount(rng, values.box4SsWithheld),
    box5MedicareWages: formatAmount(rng, values.box5MedicareWages),
    box6MedicareWithheld: formatAmount(rng, values.box6MedicareWithheld),
    box10DependentCare: values.box10DependentCare !== undefined ? formatAmount(rng, values.box10DependentCare) : undefined,
    box11Nonqualified: values.box11Nonqualified !== undefined ? formatAmount(rng, values.box11Nonqualified) : undefined,
  };
  const box12Formats = values.box12.map((e) => ({
    code: e.code,
    amount: formatAmount(rng, e.amount),
  }));

  // Employer name at top
  page.text(margin, y + boxH + 12, values.employerName, 'Courier', 10);
  addRegion(regions, 'employerName', 0, margin, y + boxH + 12 - 0.25 * 10, 'Courier', 10, values.employerName);
  y -= boxH + 4;

  // Box 1: "1 Wages, tips, other compensation"
  drawLabeledBox(page, regions, 'box1Wages', margin, y, boxW, boxH,
    '1 Wages, tips, other compensation', 7, formats.box1Wages, 'Helvetica', 10, rng, 0);
  y -= boxH + 4;

  // Box 2: "2 Federal income tax withheld"
  drawLabeledBox(page, regions, 'box2FederalWithheld', margin, y, boxW, boxH,
    '2 Federal income tax withheld', 7, formats.box2FederalWithheld, 'Helvetica', 10, rng, 0);
  y -= boxH + 4;

  // Box 3: "3 Social security wages"
  drawLabeledBox(page, regions, 'box3SsWages', margin, y, boxW, boxH,
    '3 Social security wages', 7, formats.box3SsWages, 'Helvetica', 10, rng, 0);
  y -= boxH + 4;

  // Box 4: "4 Social security tax withheld"
  drawLabeledBox(page, regions, 'box4SsWithheld', margin, y, boxW, boxH,
    '4 Social security tax withheld', 7, formats.box4SsWithheld, 'Helvetica', 10, rng, 0);
  y -= boxH + 4;

  // Box 5: "5 Medicare wages and tips"
  drawLabeledBox(page, regions, 'box5MedicareWages', margin, y, boxW, boxH,
    '5 Medicare wages and tips', 7, formats.box5MedicareWages, 'Helvetica', 10, rng, 0);
  y -= boxH + 4;

  // Box 6: "6 Medicare tax withheld"
  drawLabeledBox(page, regions, 'box6MedicareWithheld', margin, y, boxW, boxH,
    '6 Medicare tax withheld', 7, formats.box6MedicareWithheld, 'Helvetica', 10, rng, 0);
  y -= boxH + 4;

  // Optional boxes
  if (formats.box10DependentCare) {
    drawLabeledBox(page, regions, 'box10DependentCare', margin, y, boxW, boxH,
      '10 Dependent care benefits', 7, formats.box10DependentCare, 'Helvetica', 10, rng, 0);
    y -= boxH + 4;
  }
  if (formats.box11Nonqualified) {
    drawLabeledBox(page, regions, 'box11Nonqualified', margin, y, boxW, boxH,
      '11 Nonqualified plans', 7, formats.box11Nonqualified, 'Helvetica', 10, rng, 0);
    y -= boxH + 4;
  }

  // Box 12 entries
  if (values.box12 && values.box12.length > 0) {
    page.text(margin, y + boxH / 2 + 9 / 2 - 2, 'Box 12', 'Courier', 9);
    y -= boxH + 4;
    for (let i = 0; i < values.box12.length; i++) {
      const entry = values.box12[i];
      const fmt = box12Formats[i];
      // Label like "12a" inside box
      const label = `12${String.fromCharCode(97 + i)} Code ${entry.code}`;
      drawLabeledBox(page, regions, `box12.${i}.amount`, margin, y, boxW, boxH,
        label, 7, fmt.amount, 'Helvetica', 10, rng, 0);
      // Also record the code region
      const codeX = margin + (boxW - textWidth(entry.code, 'Courier', 9)) / 2;
      const codeY = y + boxH / 2 + 9 / 2 - 2;
      addRegion(regions, `box12.${i}.code`, 0, codeX, codeY, 'Courier', 9, entry.code);
      page.text(codeX, codeY, entry.code, 'Courier', 9);
      y -= boxH + 4;
    }
  }

  // Box 13 checkboxes
  page.text(margin, y + boxH / 2 + 9 / 2 - 2, '13 Retirement plan', 'Courier', 9);
  const checkSize = 12;
  let checkX = margin + 150;
  const checks = [
    { key: 'box13.statutoryEmployee', label: 'Statutory employee', value: values.box13.statutoryEmployee },
    { key: 'box13.retirementPlan', label: 'Retirement plan', value: values.box13.retirementPlan },
    { key: 'box13.thirdPartySickPay', label: 'Third-party sick pay', value: values.box13.thirdPartySickPay },
  ];
  for (const c of checks) {
    page.rect(checkX, y + (boxH - checkSize) / 2, checkSize, checkSize);
    if (c.value) {
      page.text(checkX + 2, y + (boxH - checkSize) / 2 + 1, 'X', 'Courier', checkSize);
      addRegion(regions, c.key, 0, checkX + 2, y + (boxH - checkSize) / 2 + 1 - 0.25 * checkSize, 'Courier', checkSize, 'X');
    }
    page.text(checkX + checkSize + 4, y + boxH / 2 + 7 / 2 - 2, c.label, 'Courier', 7);
    checkX += checkSize + 4 + textWidth(c.label, 'Courier', 7) + 12;
  }
  page.rect(margin, y, boxW, boxH);
  y -= boxH + 4;

  // Box 14b (blank in synthetic docs)
  // State boxes (15-17) as distractors - each on its own row
  const stateBoxes = [
    { num: 15, label: '15 State' },
    { num: 16, label: '16 State wages, tips, etc.' },
    { num: 17, label: '17 State income tax' },
  ];
  for (const sb of stateBoxes) {
    const dummy = rng.int(1000, 50000);
    const valText = formatAmount(rng, dummy);
    drawLabeledBox(page, null, '', margin, y, boxW, boxH,
      sb.label, 7, valText, 'Helvetica', 8, rng, 0);
    addOther(others, `W-2 box ${sb.num} state`, 0, margin + (boxW - textWidth(valText, 'Helvetica', 8)) / 2, y + boxH / 2 + 8 / 2 - 2, 'Helvetica', 8, valText);
    y -= boxH + 4;
  }

  // Boxes 18-20 as other distractors
  for (let i = 18; i <= 20; i++) {
    const dummy = rng.int(1000, 50000);
    const valText = formatAmount(rng, dummy);
    const label = `${i} State`;
    addOther(others, `W-2 box ${i} state`, 0, margin + (boxW - textWidth(valText, 'Helvetica', 8)) / 2, y + boxH / 2 + 8 / 2 - 2, 'Helvetica', 8, valText);
    page.text(margin, y + boxH / 2 + 8 / 2 - 2, label, 'Courier', 8);
    page.text(margin + (boxW - textWidth(valText, 'Helvetica', 8)) / 2, y + boxH / 2 + 8 / 2 - 2, valText, 'Helvetica', 8);
    page.rect(margin, y, boxW, boxH);
    y -= boxH + 4;
  }

  drawFooter(page, 1, 1);
  return { pages, regions, others };
}

/** W-2 Four-Up Layout: four copies in page quarters, captioned Copy B, Copy C, Copy 2, Copy 2. */
export function layoutW2FourUp(values, rng) {
  const pages = [];
  const regions = {};
  const others = [];
  const page = new Page();
  pages.push(page);

  const copies = [
    { label: 'Copy B', x: 36, y: 414 },
    { label: 'Copy C', x: 318, y: 414 },
    { label: 'Copy 2', x: 36, y: 36 },
    { label: 'Copy 2', x: 318, y: 36 },
  ];

  // Pre-choose formats for each value (once per document)
  const formats = {
    box1Wages: formatAmount(rng, values.box1Wages),
    box2FederalWithheld: formatAmount(rng, values.box2FederalWithheld),
    box3SsWages: formatAmount(rng, values.box3SsWages),
    box4SsWithheld: formatAmount(rng, values.box4SsWithheld),
    box5MedicareWages: formatAmount(rng, values.box5MedicareWages),
    box6MedicareWithheld: formatAmount(rng, values.box6MedicareWithheld),
    box10DependentCare: values.box10DependentCare !== undefined ? formatAmount(rng, values.box10DependentCare) : undefined,
    box11Nonqualified: values.box11Nonqualified !== undefined ? formatAmount(rng, values.box11Nonqualified) : undefined,
  };
  const box12Formats = values.box12.map((e) => ({
    code: e.code,
    amount: formatAmount(rng, e.amount),
  }));

  for (let ci = 0; ci < 4; ci++) {
    const copy = copies[ci];
    const ox = copy.x;
    const oy = copy.y;
    const w = 270;
    const h = 378;
    const margin = 8;
    const boxH = 22;
    const boxW = w - 2 * margin;

    // Caption
    page.text(ox + margin, oy + h - 14, copy.label, 'Helvetica-Bold', 8);

    let y = oy + h - 30;

    // Employer name
    page.text(ox + margin, y + 5, values.employerName, 'Courier', 7);
    addRegion(regions, 'employerName', 0, ox + margin, y + 5 - 0.25 * 7, 'Courier', 7, values.employerName);
    y -= boxH + 2;

    // Boxes 1-6 with short labels
    const boxLabels = [
      { key: 'box1Wages', label: '1 Wages, tips, other comp.', fmt: formats.box1Wages },
      { key: 'box2FederalWithheld', label: '2 Federal income tax withheld', fmt: formats.box2FederalWithheld },
      { key: 'box3SsWages', label: '3 Social security wages', fmt: formats.box3SsWages },
      { key: 'box4SsWithheld', label: '4 Social security tax withheld', fmt: formats.box4SsWithheld },
      { key: 'box5MedicareWages', label: '5 Medicare wages and tips', fmt: formats.box5MedicareWages },
      { key: 'box6MedicareWithheld', label: '6 Medicare tax withheld', fmt: formats.box6MedicareWithheld },
    ];
    for (const b of boxLabels) {
      drawLabeledBox(page, regions, b.key, ox + margin, y, boxW, boxH,
        b.label, 5, b.fmt, 'Helvetica', 7, rng, 0);
      y -= boxH + 2;
    }

    // Optional boxes
    if (formats.box10DependentCare) {
      drawLabeledBox(page, regions, 'box10DependentCare', ox + margin, y, boxW, boxH,
        '10 Dependent care benefits', 5, formats.box10DependentCare, 'Helvetica', 7, rng, 0);
      y -= boxH + 2;
    }
    if (formats.box11Nonqualified) {
      drawLabeledBox(page, regions, 'box11Nonqualified', ox + margin, y, boxW, boxH,
        '11 Nonqualified plans', 5, formats.box11Nonqualified, 'Helvetica', 7, rng, 0);
      y -= boxH + 2;
    }

    // Box 12
    if (values.box12 && values.box12.length > 0) {
      page.text(ox + margin, y + boxH / 2 + 6 / 2 - 1, 'Box 12', 'Courier', 6);
      y -= boxH + 2;
      for (let i = 0; i < values.box12.length; i++) {
        const entry = values.box12[i];
        const fmt = box12Formats[i];
        const label = `12${String.fromCharCode(97 + i)} Code ${entry.code}`;
        drawLabeledBox(page, regions, `box12.${i}.amount`, ox + margin, y, boxW, boxH,
          label, 5, fmt.amount, 'Helvetica', 7, rng, 0);
        // Code region
        const codeX = ox + margin + (boxW - textWidth(entry.code, 'Courier', 6)) / 2;
        const codeY = y + boxH / 2 + 6 / 2 - 1;
        addRegion(regions, `box12.${i}.code`, 0, codeX, codeY, 'Courier', 6, entry.code);
        page.text(codeX, codeY, entry.code, 'Courier', 6);
        y -= boxH + 2;
      }
    }

    // Box 13
    page.text(ox + margin, y + boxH / 2 + 6 / 2 - 1, '13', 'Courier', 6);
    const checkSize = 8;
    let checkX = ox + margin + 50;
    for (const c of [
      { key: 'box13.statutoryEmployee', label: 'SE', value: values.box13.statutoryEmployee },
      { key: 'box13.retirementPlan', label: 'RP', value: values.box13.retirementPlan },
      { key: 'box13.thirdPartySickPay', label: 'SP', value: values.box13.thirdPartySickPay },
    ]) {
      page.rect(checkX, y + (boxH - checkSize) / 2, checkSize, checkSize);
      if (c.value) {
        page.text(checkX + 1, y + (boxH - checkSize) / 2, 'X', 'Courier', checkSize);
        addRegion(regions, c.key, 0, checkX + 1, y + (boxH - checkSize) / 2 - 0.25 * checkSize, 'Courier', checkSize, 'X');
      }
      page.text(checkX + checkSize + 2, y + boxH / 2 + 5 / 2 - 1, c.label, 'Courier', 5);
      checkX += checkSize + 2 + textWidth(c.label, 'Courier', 5) + 8;
    }
    page.rect(ox + margin, y, boxW, boxH);
  }

  drawFooter(page, 1, 1);
  return { pages, regions, others };
}

/** W-2 List Layout: payroll-statement style, one row per box, amount right-aligned. */
export function layoutW2List(values, rng) {
  const pages = [];
  const regions = {};
  const others = [];
  const page = new Page();
  pages.push(page);

  const margin = 48;
  const rowH = 22;
  const labelW = 300;
  const valueW = 200;
  const startY = 792 - margin - rowH;

  let y = startY;

  // Pre-choose formats
  const formats = {
    box1Wages: formatAmount(rng, values.box1Wages),
    box2FederalWithheld: formatAmount(rng, values.box2FederalWithheld),
    box3SsWages: formatAmount(rng, values.box3SsWages),
    box4SsWithheld: formatAmount(rng, values.box4SsWithheld),
    box5MedicareWages: formatAmount(rng, values.box5MedicareWages),
    box6MedicareWithheld: formatAmount(rng, values.box6MedicareWithheld),
    box10DependentCare: values.box10DependentCare !== undefined ? formatAmount(rng, values.box10DependentCare) : undefined,
    box11Nonqualified: values.box11Nonqualified !== undefined ? formatAmount(rng, values.box11Nonqualified) : undefined,
  };
  const box12Formats = values.box12.map((e) => ({
    code: e.code,
    amount: formatAmount(rng, e.amount),
  }));

  function drawRow(label, key, cents, font = 'Helvetica', size = 9, optional = false) {
    if (cents === undefined || cents === null) {
      if (!optional) return;
      page.text(margin, y + rowH / 2 + size / 2 - 2, label, 'Courier', size);
      page.rect(margin, y, labelW + valueW + 20, rowH);
      y -= rowH + 3;
      return;
    }
    const yBase = y + rowH / 2 + size / 2 - 2;
    page.text(margin, yBase, label, 'Courier', size);
    const valText = formatAmount(rng, cents);
    const textW = textWidth(valText, font, size);
    const valX = margin + labelW + valueW + 20 - textW - 10;
    addRegion(regions, key, 0, valX, yBase, font, size, valText);
    page.text(valX, yBase, valText, font, size);
    page.rect(margin, y, labelW + valueW + 20, rowH);
    y -= rowH + 3;
  }

  // Header
  page.text(margin, y + rowH / 2 + 12 / 2 - 2, values.employerName, 'Helvetica-Bold', 12);
  addRegion(regions, 'employerName', 0, margin, y + rowH / 2 + 12 / 2 - 2 - 0.25 * 12, 'Helvetica-Bold', 12, values.employerName);
  y -= rowH + 6;

  drawRow('1 Wages, tips, other compensation', 'box1Wages', values.box1Wages);
  drawRow('2 Federal income tax withheld', 'box2FederalWithheld', values.box2FederalWithheld);
  drawRow('3 Social security wages', 'box3SsWages', values.box3SsWages);
  drawRow('4 Social security tax withheld', 'box4SsWithheld', values.box4SsWithheld);
  drawRow('5 Medicare wages and tips', 'box5MedicareWages', values.box5MedicareWages);
  drawRow('6 Medicare tax withheld', 'box6MedicareWithheld', values.box6MedicareWithheld);
  drawRow('7 Social security tips', 'box7SsTips', values.box7SsTips, 'Helvetica', 9, true);
  drawRow('8 Allocated tips', 'box8AllocatedTips', values.box8AllocatedTips, 'Helvetica', 9, true);
  drawRow('10 Dependent care benefits', 'box10DependentCare', values.box10DependentCare, 'Helvetica', 9, true);
  drawRow('11 Nonqualified plans', 'box11Nonqualified', values.box11Nonqualified, 'Helvetica', 9, true);

  // Box 12
  if (values.box12 && values.box12.length > 0) {
    for (let i = 0; i < values.box12.length; i++) {
      const entry = values.box12[i];
      const fmt = box12Formats[i];
      drawRow(`12${String.fromCharCode(97 + i)}  Code ${entry.code}`, `box12.${i}.code`, undefined);
      const yBase = y + rowH / 2 + 9 / 2 - 2 + rowH + 3;
      const textW = textWidth(fmt.amount, 'Helvetica', 9);
      const valX = margin + labelW + valueW + 20 - textW - 10;
      addRegion(regions, `box12.${i}.amount`, 0, valX, yBase, 'Helvetica', 9, fmt.amount);
      page.text(valX, yBase, fmt.amount, 'Helvetica', 9);
    }
  }

  // State boxes as distractors
  for (let i = 15; i <= 20; i++) {
    const dummy = rng.int(1000, 50000);
    const valText = formatAmount(rng, dummy);
    const label = `${i}  State ${String.fromCharCode(65 + (i - 15))}`;
    page.text(margin, y + rowH / 2 + 8 / 2 - 2, label, 'Courier', 8);
    const textW = textWidth(valText, 'Helvetica', 8);
    const valX = margin + labelW + valueW + 20 - textW - 10;
    addOther(others, `W-2 box ${i} state`, 0, valX, y + rowH / 2 + 8 / 2 - 2, 'Helvetica', 8, valText);
    page.text(valX, y + rowH / 2 + 8 / 2 - 2, valText, 'Helvetica', 8);
    page.rect(margin, y, labelW + valueW + 20, rowH);
    y -= rowH + 3;
  }

  drawFooter(page, 1, 1);
  return { pages, regions, others };
}

/** 1099-INT Grid Layout: form-like box grid with labels. */
export function layoutIntGrid(values, rng) {
  const pages = [];
  const regions = {};
  const others = [];
  const page = new Page();
  pages.push(page);

  const margin = 48;
  const boxH = 32;
  const boxW = 400;
  const startY = 792 - margin - boxH;

  let y = startY;

  // Pre-choose formats
  const formats = {
    box1Interest: formatAmount(rng, values.box1Interest),
    box2EarlyWithdrawalPenalty: values.box2EarlyWithdrawalPenalty !== undefined ? formatAmount(rng, values.box2EarlyWithdrawalPenalty) : undefined,
    box3TreasuryInterest: values.box3TreasuryInterest !== undefined ? formatAmount(rng, values.box3TreasuryInterest) : undefined,
    box4FederalWithheld: values.box4FederalWithheld !== undefined ? formatAmount(rng, values.box4FederalWithheld) : undefined,
    box5InvestmentExpenses: values.box5InvestmentExpenses !== undefined ? formatAmount(rng, values.box5InvestmentExpenses) : undefined,
    box6ForeignTax: values.box6ForeignTax !== undefined ? formatAmount(rng, values.box6ForeignTax) : undefined,
    box8TaxExemptInterest: values.box8TaxExemptInterest !== undefined ? formatAmount(rng, values.box8TaxExemptInterest) : undefined,
    box9PrivateActivityBond: values.box9PrivateActivityBond !== undefined ? formatAmount(rng, values.box9PrivateActivityBond) : undefined,
    box10MarketDiscount: values.box10MarketDiscount !== undefined ? formatAmount(rng, values.box10MarketDiscount) : undefined,
    box11BondPremium: values.box11BondPremium !== undefined ? formatAmount(rng, values.box11BondPremium) : undefined,
    box12TreasuryBondPremium: values.box12TreasuryBondPremium !== undefined ? formatAmount(rng, values.box12TreasuryBondPremium) : undefined,
    box13TaxExemptBondPremium: values.box13TaxExemptBondPremium !== undefined ? formatAmount(rng, values.box13TaxExemptBondPremium) : undefined,
  };

  // Payer name
  page.text(margin, y + boxH + 12, values.payerName, 'Courier', 10);
  addRegion(regions, 'payerName', 0, margin, y + boxH + 12 - 0.25 * 10, 'Courier', 10, values.payerName);
  y -= boxH + 4;

  const intBoxes = [
    { key: 'box1Interest', label: '1 Interest income', fmt: formats.box1Interest },
    { key: 'box2EarlyWithdrawalPenalty', label: '2 Early withdrawal penalty', fmt: formats.box2EarlyWithdrawalPenalty, optional: true },
    { key: 'box3TreasuryInterest', label: '3 U.S. Savings Bonds/Treasury', fmt: formats.box3TreasuryInterest, optional: true },
    { key: 'box4FederalWithheld', label: '4 Federal income tax withheld', fmt: formats.box4FederalWithheld, optional: true },
    { key: 'box5InvestmentExpenses', label: '5 Investment expenses', fmt: formats.box5InvestmentExpenses, optional: true },
    { key: 'box6ForeignTax', label: '6 Foreign tax paid', fmt: formats.box6ForeignTax, optional: true },
    { key: 'box8TaxExemptInterest', label: '8 Tax-exempt interest', fmt: formats.box8TaxExemptInterest, optional: true },
    { key: 'box9PrivateActivityBond', label: '9 Private activity bond interest', fmt: formats.box9PrivateActivityBond, optional: true },
    { key: 'box10MarketDiscount', label: '10 Market discount', fmt: formats.box10MarketDiscount, optional: true },
    { key: 'box11BondPremium', label: '11 Bond premium', fmt: formats.box11BondPremium, optional: true },
    { key: 'box12TreasuryBondPremium', label: '12 Treasury bond premium', fmt: formats.box12TreasuryBondPremium, optional: true },
    { key: 'box13TaxExemptBondPremium', label: '13 Tax-exempt bond premium', fmt: formats.box13TaxExemptBondPremium, optional: true },
  ];

  for (const b of intBoxes) {
    if (b.fmt) {
      drawLabeledBox(page, regions, b.key, margin, y, boxW, boxH,
        b.label, 7, b.fmt, 'Helvetica', 10, rng, 0);
    } else if (b.optional) {
      // Empty box for optional field
      page.text(margin, y + boxH / 2 + 9 / 2 - 2, b.label, 'Courier', 9);
      page.rect(margin, y, boxW, boxH);
    }
    y -= boxH + 4;
  }

  // State boxes as distractors
  for (let i = 15; i <= 17; i++) {
    const dummy = rng.int(1000, 50000);
    const valText = formatAmount(rng, dummy);
    const label = `${i}  State`;
    addOther(others, `1099-INT box ${i} state`, 0, margin + (boxW - textWidth(valText, 'Helvetica', 8)) / 2, y + boxH / 2 + 8 / 2 - 2, 'Helvetica', 8, valText);
    page.text(margin, y + boxH / 2 + 8 / 2 - 2, label, 'Courier', 8);
    page.text(margin + (boxW - textWidth(valText, 'Helvetica', 8)) / 2, y + boxH / 2 + 8 / 2 - 2, valText, 'Helvetica', 8);
    page.rect(margin, y, boxW, boxH);
    y -= boxH + 4;
  }

  drawFooter(page, 1, 1);
  return { pages, regions, others };
}

/** 1099-INT Statement Layout: bank/broker year-end statement. */
export function layoutIntStatement(values, rng) {
  const pages = [];
  const regions = {};
  const others = [];
  const page = new Page();
  pages.push(page);

  const margin = 48;
  const rowH = 22;
  const labelW = 320;
  const valueW = 180;
  const startY = 792 - margin - rowH;

  let y = startY;

  // Pre-choose formats
  const formats = {
    box1Interest: formatAmount(rng, values.box1Interest),
    box2EarlyWithdrawalPenalty: values.box2EarlyWithdrawalPenalty !== undefined ? formatAmount(rng, values.box2EarlyWithdrawalPenalty) : undefined,
    box3TreasuryInterest: values.box3TreasuryInterest !== undefined ? formatAmount(rng, values.box3TreasuryInterest) : undefined,
    box4FederalWithheld: values.box4FederalWithheld !== undefined ? formatAmount(rng, values.box4FederalWithheld) : undefined,
    box5InvestmentExpenses: values.box5InvestmentExpenses !== undefined ? formatAmount(rng, values.box5InvestmentExpenses) : undefined,
    box6ForeignTax: values.box6ForeignTax !== undefined ? formatAmount(rng, values.box6ForeignTax) : undefined,
    box8TaxExemptInterest: values.box8TaxExemptInterest !== undefined ? formatAmount(rng, values.box8TaxExemptInterest) : undefined,
    box9PrivateActivityBond: values.box9PrivateActivityBond !== undefined ? formatAmount(rng, values.box9PrivateActivityBond) : undefined,
    box10MarketDiscount: values.box10MarketDiscount !== undefined ? formatAmount(rng, values.box10MarketDiscount) : undefined,
    box11BondPremium: values.box11BondPremium !== undefined ? formatAmount(rng, values.box11BondPremium) : undefined,
    box12TreasuryBondPremium: values.box12TreasuryBondPremium !== undefined ? formatAmount(rng, values.box12TreasuryBondPremium) : undefined,
    box13TaxExemptBondPremium: values.box13TaxExemptBondPremium !== undefined ? formatAmount(rng, values.box13TaxExemptBondPremium) : undefined,
  };

  function drawRow(label, key, cents, font = 'Helvetica', size = 9, optional = false) {
    if (cents === undefined || cents === null) {
      if (!optional) return;
    }
    const yBase = y + rowH / 2 + size / 2 - 2;
    page.text(margin, yBase, label, 'Courier', size);
    if (cents !== undefined && cents !== null) {
      const valText = formatAmount(rng, cents);
      const textW = textWidth(valText, font, size);
      const valX = margin + labelW + valueW + 20 - textW - 10;
      addRegion(regions, key, 0, valX, yBase, font, size, valText);
      page.text(valX, yBase, valText, font, size);
    }
    page.rect(margin, y, labelW + valueW + 20, rowH);
    y -= rowH + 3;
  }

  // Header
  page.text(margin, y + rowH / 2 + 12 / 2 - 2, `${values.payerName} - 2026 Year-End Statement`, 'Helvetica-Bold', 12);
  y -= rowH + 6;

  drawRow('1 Interest Income', 'box1Interest', values.box1Interest);
  drawRow('2 Early Withdrawal Penalty', 'box2EarlyWithdrawalPenalty', values.box2EarlyWithdrawalPenalty, 'Helvetica', 9, true);
  drawRow('3 U.S. Savings Bonds/Treasury Interest', 'box3TreasuryInterest', values.box3TreasuryInterest, 'Helvetica', 9, true);
  drawRow('4 Federal Income Tax Withheld', 'box4FederalWithheld', values.box4FederalWithheld, 'Helvetica', 9, true);
  drawRow('5 Investment Expenses', 'box5InvestmentExpenses', values.box5InvestmentExpenses, 'Helvetica', 9, true);
  drawRow('6 Foreign Tax Paid', 'box6ForeignTax', values.box6ForeignTax, 'Helvetica', 9, true);
  drawRow('8 Tax-Exempt Interest', 'box8TaxExemptInterest', values.box8TaxExemptInterest, 'Helvetica', 9, true);
  drawRow('9 Private Activity Bond Interest', 'box9PrivateActivityBond', values.box9PrivateActivityBond, 'Helvetica', 9, true);
  drawRow('10 Market Discount', 'box10MarketDiscount', values.box10MarketDiscount, 'Helvetica', 9, true);
  drawRow('11 Bond Premium', 'box11BondPremium', values.box11BondPremium, 'Helvetica', 9, true);
  drawRow('12 Treasury Bond Premium', 'box12TreasuryBondPremium', values.box12TreasuryBondPremium, 'Helvetica', 9, true);
  drawRow('13 Tax-Exempt Bond Premium', 'box13TaxExemptBondPremium', values.box13TaxExemptBondPremium, 'Helvetica', 9, true);

  drawFooter(page, 1, 1);
  return { pages, regions, others };
}

/** 1099-DIV Grid Layout. */
export function layoutDivGrid(values, rng) {
  const pages = [];
  const regions = {};
  const others = [];
  const page = new Page();
  pages.push(page);

  const margin = 48;
  const boxH = 32;
  const boxW = 400;
  const startY = 792 - margin - boxH;

  let y = startY;

  // Pre-choose formats
  const formats = {
    box1aOrdinary: formatAmount(rng, values.box1aOrdinary),
    box1bQualified: formatAmount(rng, values.box1bQualified),
    box2aCapGainDistributions: values.box2aCapGainDistributions !== undefined ? formatAmount(rng, values.box2aCapGainDistributions) : undefined,
    box2bUnrecapturedSection1250Gain: values.box2bUnrecapturedSection1250Gain !== undefined ? formatAmount(rng, values.box2bUnrecapturedSection1250Gain) : undefined,
    box2cSection1202Gain: values.box2cSection1202Gain !== undefined ? formatAmount(rng, values.box2cSection1202Gain) : undefined,
    box2dCollectiblesGain: values.box2dCollectiblesGain !== undefined ? formatAmount(rng, values.box2dCollectiblesGain) : undefined,
    box2eSection897OrdinaryDividends: values.box2eSection897OrdinaryDividends !== undefined ? formatAmount(rng, values.box2eSection897OrdinaryDividends) : undefined,
    box2fSection897CapitalGain: values.box2fSection897CapitalGain !== undefined ? formatAmount(rng, values.box2fSection897CapitalGain) : undefined,
    box3Nondividend: values.box3Nondividend !== undefined ? formatAmount(rng, values.box3Nondividend) : undefined,
    box4FederalWithheld: values.box4FederalWithheld !== undefined ? formatAmount(rng, values.box4FederalWithheld) : undefined,
    box5Section199A: values.box5Section199A !== undefined ? formatAmount(rng, values.box5Section199A) : undefined,
    box6InvestmentExpenses: values.box6InvestmentExpenses !== undefined ? formatAmount(rng, values.box6InvestmentExpenses) : undefined,
    box7ForeignTax: values.box7ForeignTax !== undefined ? formatAmount(rng, values.box7ForeignTax) : undefined,
    box9CashLiquidation: values.box9CashLiquidation !== undefined ? formatAmount(rng, values.box9CashLiquidation) : undefined,
    box10NoncashLiquidation: values.box10NoncashLiquidation !== undefined ? formatAmount(rng, values.box10NoncashLiquidation) : undefined,
    box12ExemptInterestDividends: values.box12ExemptInterestDividends !== undefined ? formatAmount(rng, values.box12ExemptInterestDividends) : undefined,
    box13PrivateActivityBond: values.box13PrivateActivityBond !== undefined ? formatAmount(rng, values.box13PrivateActivityBond) : undefined,
  };

  page.text(margin, y + boxH + 12, values.payerName, 'Courier', 10);
  addRegion(regions, 'payerName', 0, margin, y + boxH + 12 - 0.25 * 10, 'Courier', 10, values.payerName);
  y -= boxH + 4;

  const divBoxes = [
    { key: 'box1aOrdinary', label: '1a Total ordinary dividends', fmt: formats.box1aOrdinary },
    { key: 'box1bQualified', label: '1b Qualified dividends', fmt: formats.box1bQualified },
    { key: 'box2aCapGainDistributions', label: '2a Capital gain distributions', fmt: formats.box2aCapGainDistributions, optional: true },
    { key: 'box2bUnrecapturedSection1250Gain', label: '2b Unrecaptured section 1250 gain', fmt: formats.box2bUnrecapturedSection1250Gain, optional: true },
    { key: 'box2cSection1202Gain', label: '2c Section 1202 gain', fmt: formats.box2cSection1202Gain, optional: true },
    { key: 'box2dCollectiblesGain', label: '2d Collectibles (28%) gain', fmt: formats.box2dCollectiblesGain, optional: true },
    { key: 'box2eSection897OrdinaryDividends', label: '2e Section 897 ordinary dividends', fmt: formats.box2eSection897OrdinaryDividends, optional: true },
    { key: 'box2fSection897CapitalGain', label: '2f Section 897 capital gain', fmt: formats.box2fSection897CapitalGain, optional: true },
    { key: 'box3Nondividend', label: '3 Nondividend distributions', fmt: formats.box3Nondividend, optional: true },
    { key: 'box4FederalWithheld', label: '4 Federal income tax withheld', fmt: formats.box4FederalWithheld, optional: true },
    { key: 'box5Section199A', label: '5 Section 199A dividends', fmt: formats.box5Section199A, optional: true },
    { key: 'box6InvestmentExpenses', label: '6 Investment expenses', fmt: formats.box6InvestmentExpenses, optional: true },
    { key: 'box7ForeignTax', label: '7 Foreign tax paid', fmt: formats.box7ForeignTax, optional: true },
    { key: 'box9CashLiquidation', label: '9 Cash liquidation distributions', fmt: formats.box9CashLiquidation, optional: true },
    { key: 'box10NoncashLiquidation', label: '10 Noncash liquidation distributions', fmt: formats.box10NoncashLiquidation, optional: true },
    { key: 'box12ExemptInterestDividends', label: '12 Exempt-interest dividends', fmt: formats.box12ExemptInterestDividends, optional: true },
    { key: 'box13PrivateActivityBond', label: '13 Specified private activity bond interest', fmt: formats.box13PrivateActivityBond, optional: true },
  ];

  for (const b of divBoxes) {
    if (b.fmt) {
      drawLabeledBox(page, regions, b.key, margin, y, boxW, boxH,
        b.label, 7, b.fmt, 'Helvetica', 10, rng, 0);
    } else if (b.optional) {
      page.text(margin, y + boxH / 2 + 9 / 2 - 2, b.label, 'Courier', 9);
      page.rect(margin, y, boxW, boxH);
    }
    y -= boxH + 4;
  }

  // State boxes as distractors
  for (let i = 14; i <= 16; i++) {
    const dummy = rng.int(1000, 50000);
    const valText = formatAmount(rng, dummy);
    const label = `${i}  State`;
    addOther(others, `1099-DIV box ${i} state`, 0, margin + (boxW - textWidth(valText, 'Helvetica', 8)) / 2, y + boxH / 2 + 8 / 2 - 2, 'Helvetica', 8, valText);
    page.text(margin, y + boxH / 2 + 8 / 2 - 2, label, 'Courier', 8);
    page.text(margin + (boxW - textWidth(valText, 'Helvetica', 8)) / 2, y + boxH / 2 + 8 / 2 - 2, valText, 'Helvetica', 8);
    page.rect(margin, y, boxW, boxH);
    y -= boxH + 4;
  }

  drawFooter(page, 1, 1);
  return { pages, regions, others };
}

/** 1099-DIV Statement Layout. */
export function layoutDivStatement(values, rng) {
  const pages = [];
  const regions = {};
  const others = [];
  const page = new Page();
  pages.push(page);

  const margin = 48;
  const rowH = 22;
  const labelW = 340;
  const valueW = 160;
  const startY = 792 - margin - rowH;

  let y = startY;

  // Pre-choose formats
  const formats = {
    box1aOrdinary: formatAmount(rng, values.box1aOrdinary),
    box1bQualified: formatAmount(rng, values.box1bQualified),
    box2aCapGainDistributions: values.box2aCapGainDistributions !== undefined ? formatAmount(rng, values.box2aCapGainDistributions) : undefined,
    box2bUnrecapturedSection1250Gain: values.box2bUnrecapturedSection1250Gain !== undefined ? formatAmount(rng, values.box2bUnrecapturedSection1250Gain) : undefined,
    box2cSection1202Gain: values.box2cSection1202Gain !== undefined ? formatAmount(rng, values.box2cSection1202Gain) : undefined,
    box2dCollectiblesGain: values.box2dCollectiblesGain !== undefined ? formatAmount(rng, values.box2dCollectiblesGain) : undefined,
    box2eSection897OrdinaryDividends: values.box2eSection897OrdinaryDividends !== undefined ? formatAmount(rng, values.box2eSection897OrdinaryDividends) : undefined,
    box2fSection897CapitalGain: values.box2fSection897CapitalGain !== undefined ? formatAmount(rng, values.box2fSection897CapitalGain) : undefined,
    box3Nondividend: values.box3Nondividend !== undefined ? formatAmount(rng, values.box3Nondividend) : undefined,
    box4FederalWithheld: values.box4FederalWithheld !== undefined ? formatAmount(rng, values.box4FederalWithheld) : undefined,
    box5Section199A: values.box5Section199A !== undefined ? formatAmount(rng, values.box5Section199A) : undefined,
    box6InvestmentExpenses: values.box6InvestmentExpenses !== undefined ? formatAmount(rng, values.box6InvestmentExpenses) : undefined,
    box7ForeignTax: values.box7ForeignTax !== undefined ? formatAmount(rng, values.box7ForeignTax) : undefined,
    box9CashLiquidation: values.box9CashLiquidation !== undefined ? formatAmount(rng, values.box9CashLiquidation) : undefined,
    box10NoncashLiquidation: values.box10NoncashLiquidation !== undefined ? formatAmount(rng, values.box10NoncashLiquidation) : undefined,
    box12ExemptInterestDividends: values.box12ExemptInterestDividends !== undefined ? formatAmount(rng, values.box12ExemptInterestDividends) : undefined,
    box13PrivateActivityBond: values.box13PrivateActivityBond !== undefined ? formatAmount(rng, values.box13PrivateActivityBond) : undefined,
  };

  function drawRow(label, key, cents, font = 'Helvetica', size = 9, optional = false) {
    if (cents === undefined || cents === null) {
      if (!optional) return;
    }
    const yBase = y + rowH / 2 + size / 2 - 2;
    page.text(margin, yBase, label, 'Courier', size);
    if (cents !== undefined && cents !== null) {
      const valText = formatAmount(rng, cents);
      const textW = textWidth(valText, font, size);
      const valX = margin + labelW + valueW + 20 - textW - 10;
      addRegion(regions, key, 0, valX, yBase, font, size, valText);
      page.text(valX, yBase, valText, font, size);
    }
    page.rect(margin, y, labelW + valueW + 20, rowH);
    y -= rowH + 3;
  }

  page.text(margin, y + rowH / 2 + 12 / 2 - 2, `${values.payerName} - 2026 Year-End Dividend Statement`, 'Helvetica-Bold', 12);
  y -= rowH + 6;

  drawRow('1a Total Ordinary Dividends', 'box1aOrdinary', values.box1aOrdinary);
  drawRow('1b Qualified Dividends', 'box1bQualified', values.box1bQualified);
  drawRow('2a Capital Gain Distributions', 'box2aCapGainDistributions', values.box2aCapGainDistributions, 'Helvetica', 9, true);
  drawRow('2b Unrecaptured Section 1250 Gain', 'box2bUnrecapturedSection1250Gain', values.box2bUnrecapturedSection1250Gain, 'Helvetica', 9, true);
  drawRow('2c Section 1202 Gain', 'box2cSection1202Gain', values.box2cSection1202Gain, 'Helvetica', 9, true);
  drawRow('2d Collectibles (28%) Gain', 'box2dCollectiblesGain', values.box2dCollectiblesGain, 'Helvetica', 9, true);
  drawRow('2e Section 897 Ordinary Dividends', 'box2eSection897OrdinaryDividends', values.box2eSection897OrdinaryDividends, 'Helvetica', 9, true);
  drawRow('2f Section 897 Capital Gain', 'box2fSection897CapitalGain', values.box2fSection897CapitalGain, 'Helvetica', 9, true);
  drawRow('3 Nondividend Distributions', 'box3Nondividend', values.box3Nondividend, 'Helvetica', 9, true);
  drawRow('4 Federal Income Tax Withheld', 'box4FederalWithheld', values.box4FederalWithheld, 'Helvetica', 9, true);
  drawRow('5 Section 199A Dividends', 'box5Section199A', values.box5Section199A, 'Helvetica', 9, true);
  drawRow('6 Investment Expenses', 'box6InvestmentExpenses', values.box6InvestmentExpenses, 'Helvetica', 9, true);
  drawRow('7 Foreign Tax Paid', 'box7ForeignTax', values.box7ForeignTax, 'Helvetica', 9, true);
  drawRow('9 Cash Liquidation Distributions', 'box9CashLiquidation', values.box9CashLiquidation, 'Helvetica', 9, true);
  drawRow('10 Noncash Liquidation Distributions', 'box10NoncashLiquidation', values.box10NoncashLiquidation, 'Helvetica', 9, true);
  drawRow('12 Exempt-Interest Dividends', 'box12ExemptInterestDividends', values.box12ExemptInterestDividends, 'Helvetica', 9, true);
  drawRow('13 Private Activity Bond Interest', 'box13PrivateActivityBond', values.box13PrivateActivityBond, 'Helvetica', 9, true);

  drawFooter(page, 1, 1);
  return { pages, regions, others };
}

/** Consolidated Layout: page 1 = 1099-INT section, page 2 = 1099-DIV section. */
export function layoutConsolidated(values, rng) {
  const pages = [];
  const regions = {};
  const others = [];

  const margin = 48;
  const rowH = 22;
  const labelW = 320;
  const valueW = 180;

  // Pre-choose formats for INT
  const intFormats = {
    box1Interest: formatAmount(rng, values.int.box1Interest),
    box2EarlyWithdrawalPenalty: values.int.box2EarlyWithdrawalPenalty !== undefined ? formatAmount(rng, values.int.box2EarlyWithdrawalPenalty) : undefined,
    box3TreasuryInterest: values.int.box3TreasuryInterest !== undefined ? formatAmount(rng, values.int.box3TreasuryInterest) : undefined,
    box4FederalWithheld: values.int.box4FederalWithheld !== undefined ? formatAmount(rng, values.int.box4FederalWithheld) : undefined,
    box8TaxExemptInterest: values.int.box8TaxExemptInterest !== undefined ? formatAmount(rng, values.int.box8TaxExemptInterest) : undefined,
  };

  // Page 1: INT
  const page1 = new Page();
  pages.push(page1);
  let y = 792 - margin - rowH;

  function drawRow(page, label, key, cents, font = 'Helvetica', size = 9, optional = false, pageIdx = 0) {
    if (cents === undefined || cents === null) {
      if (!optional) return;
    }
    const yBase = y + rowH / 2 + size / 2 - 2;
    page.text(margin, yBase, label, 'Courier', size);
    if (cents !== undefined && cents !== null) {
      const valText = formatAmount(rng, cents);
      const textW = textWidth(valText, font, size);
      const valX = margin + labelW + valueW + 20 - textW - 10;
      addRegion(regions, key, pageIdx, valX, yBase, font, size, valText);
      page.text(valX, yBase, valText, font, size);
    }
    page.rect(margin, y, labelW + valueW + 20, rowH);
    y -= rowH + 3;
  }

  page1.text(margin, y + rowH / 2 + 12 / 2 - 2, `${values.int.payerName} - 2026 Consolidated Tax Statement`, 'Helvetica-Bold', 12);
  y -= rowH + 6;

  page1.text(margin, y + 8, 'Form 1099-INT', 'Helvetica-Bold', 10);
  y -= rowH + 3;

  drawRow(page1, '1 Interest Income', 'box1Interest', values.int.box1Interest, 'Helvetica', 9, false, 0);
  drawRow(page1, '2 Early Withdrawal Penalty', 'box2EarlyWithdrawalPenalty', values.int.box2EarlyWithdrawalPenalty, 'Helvetica', 9, true, 0);
  drawRow(page1, '3 U.S. Savings Bonds/Treasury', 'box3TreasuryInterest', values.int.box3TreasuryInterest, 'Helvetica', 9, true, 0);
  drawRow(page1, '4 Federal Tax Withheld', 'box4FederalWithheld', values.int.box4FederalWithheld, 'Helvetica', 9, true, 0);
  drawRow(page1, '8 Tax-Exempt Interest', 'box8TaxExemptInterest', values.int.box8TaxExemptInterest, 'Helvetica', 9, true, 0);

  drawFooter(page1, 1, 2);

  // Pre-choose formats for DIV
  const divFormats = {
    box1aOrdinary: formatAmount(rng, values.div.box1aOrdinary),
    box1bQualified: formatAmount(rng, values.div.box1bQualified),
    box2aCapGainDistributions: values.div.box2aCapGainDistributions !== undefined ? formatAmount(rng, values.div.box2aCapGainDistributions) : undefined,
    box4FederalWithheld: values.div.box4FederalWithheld !== undefined ? formatAmount(rng, values.div.box4FederalWithheld) : undefined,
    box5Section199A: values.div.box5Section199A !== undefined ? formatAmount(rng, values.div.box5Section199A) : undefined,
    box7ForeignTax: values.div.box7ForeignTax !== undefined ? formatAmount(rng, values.div.box7ForeignTax) : undefined,
    box12ExemptInterestDividends: values.div.box12ExemptInterestDividends !== undefined ? formatAmount(rng, values.div.box12ExemptInterestDividends) : undefined,
  };

  // Page 2: DIV
  const page2 = new Page();
  pages.push(page2);
  y = 792 - margin - rowH;

  page2.text(margin, y + 8, 'Form 1099-DIV', 'Helvetica-Bold', 10);
  y -= rowH + 3;

  drawRow(page2, '1a Total Ordinary Dividends', 'box1aOrdinary', values.div.box1aOrdinary, 'Helvetica', 9, false, 1);
  drawRow(page2, '1b Qualified Dividends', 'box1bQualified', values.div.box1bQualified, 'Helvetica', 9, false, 1);
  drawRow(page2, '2a Capital Gain Distributions', 'box2aCapGainDistributions', values.div.box2aCapGainDistributions, 'Helvetica', 9, true, 1);
  drawRow(page2, '4 Federal Tax Withheld', 'box4FederalWithheld', values.div.box4FederalWithheld, 'Helvetica', 9, true, 1);
  drawRow(page2, '5 Section 199A Dividends', 'box5Section199A', values.div.box5Section199A, 'Helvetica', 9, true, 1);
  drawRow(page2, '7 Foreign Tax Paid', 'box7ForeignTax', values.div.box7ForeignTax, 'Helvetica', 9, true, 1);
  drawRow(page2, '12 Exempt-Interest Dividends', 'box12ExemptInterestDividends', values.div.box12ExemptInterestDividends, 'Helvetica', 9, true, 1);

  drawFooter(page2, 2, 2);

  return { pages, regions, others };
}

/** Dispatch to the right layout function. */
export function layoutDocument(doc, rng) {
  switch (doc.layout) {
    case 'w2-grid': return layoutW2Grid(doc.values, rng);
    case 'w2-four-up': return layoutW2FourUp(doc.values, rng);
    case 'w2-list': return layoutW2List(doc.values, rng);
    case 'int-grid': return layoutIntGrid(doc.values, rng);
    case 'int-statement': return layoutIntStatement(doc.values, rng);
    case 'div-grid': return layoutDivGrid(doc.values, rng);
    case 'div-statement': return layoutDivStatement(doc.values, rng);
    case 'consolidated': return layoutConsolidated(doc.values, rng);
    default: throw new Error(`unknown layout ${doc.layout}`);
  }
}
