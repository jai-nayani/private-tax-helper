// T-INT-07: the layouts: values -> drawn pages, regions, others.
// Each layout takes a document's values and the rng and returns { pages, regions, others }.
// pages: array of Page objects (from pdf.mjs)
// regions: for every ground-truth field, list of places it is printed. Keys are field paths.
//   Each place is { page, bbox: [x, y, width, height], text } in PDF points, origin bottom-left.
//   x = where text starts, y = baseline - 0.25 * size, width = textWidth, height = size.
// others: every other amount printed (e.g. W-2 boxes 15-20), as { label, page, bbox, text }.

import { Page, textWidth, formatCents, formatCentsComma, formatCentsDollarComma } from './pdf.mjs';
import { BOX12_CODES } from './values.mjs';

/** Convert cents to one of the three amount formats, chosen by rng. */
export function formatAmount(rng, cents) {
  const choice = rng.int(0, 2);
  if (choice === 0) return formatCents(cents);
  if (choice === 1) return formatCentsComma(cents);
  return formatCentsDollarComma(cents);
}

/** Draw a footer on every page. */
function drawFooter(page, pageNum, totalPages) {
  page.setFont('Helvetica', 7);
  const text = 'SYNTHETIC TEST DOCUMENT - NOT A REAL TAX FORM';
  const w = textWidth(text, 'Helvetica', 7);
  page.text((612 - w) / 2, 18, text, 'Helvetica', 7);
}

/** Record a region. */
function addRegion(regions, key, pageIdx, x, y, font, size, text) {
  const w = textWidth(text, font, size);
  const h = size;
  const bbox = [x, y - 0.25 * size, w, h];
  if (!regions[key]) regions[key] = [];
  regions[key].push({ page: pageIdx, bbox, text });
}

/** Record an "other" amount. */
function addOther(others, label, pageIdx, x, y, font, size, text) {
  const w = textWidth(text, font, size);
  const h = size;
  const bbox = [x, y - 0.25 * size, w, h];
  others.push({ label, page: pageIdx, bbox, text });
}

/** W-2 Grid Layout: one copy, labels with box numbers. */
export function layoutW2Grid(values, rng) {
  const pages = [];
  const regions = {};
  const others = [];
  const page = new Page();
  pages.push(page);

  const margin = 48;
  const boxH = 32;
  const labelW = 120;
  const valueX = margin + labelW + 8;
  const startY = 792 - margin - boxH;

  let y = startY;
  let row = 0;

  function drawBox(label, key, cents, font = 'Helvetica', size = 9, optional = false) {
    if (cents === undefined || cents === null) return;
    const yBase = y + boxH / 2 + size / 2 - 2;
    page.setFont('Courier', size);
    page.text(margin, yBase, label, 'Courier', size);
    const valText = formatAmount(rng, cents);
    addRegion(regions, key, 0, valueX, yBase, font, size, valText);
    page.text(valueX, yBase, valText, font, size);
    // box outline
    page.rect(margin, y, labelW + 200, boxH);
    y -= boxH + 4;
    row++;
  }

  // Employer name at top
  page.setFont('Courier', 10);
  const empY = startY + boxH + 12;
  page.text(margin, empY + 5, values.employerName, 'Courier', 10);
  addRegion(regions, 'employerName', 0, margin, empY + 5 - 0.25 * 10, 'Courier', 10, values.employerName);

  // Box 1
  drawBox('Box 1', 'box1Wages', values.box1Wages);
  // Box 2
  drawBox('Box 2', 'box2FederalWithheld', values.box2FederalWithheld);
  // Box 3
  drawBox('Box 3', 'box3SsWages', values.box3SsWages);
  // Box 4
  drawBox('Box 4', 'box4SsWithheld', values.box4SsWithheld);
  // Box 5
  drawBox('Box 5', 'box5MedicareWages', values.box5MedicareWages);
  // Box 6
  drawBox('Box 6', 'box6MedicareWithheld', values.box6MedicareWithheld);

  // Optional boxes
  drawBox('Box 7', 'box7SsTips', values.box7SsTips, 'Helvetica', 9, true);
  drawBox('Box 8', 'box8AllocatedTips', values.box8AllocatedTips, 'Helvetica', 9, true);
  drawBox('Box 10', 'box10DependentCare', values.box10DependentCare, 'Helvetica', 9, true);
  drawBox('Box 11', 'box11Nonqualified', values.box11Nonqualified, 'Helvetica', 9, true);

  // Box 12 entries
  if (values.box12 && values.box12.length > 0) {
    page.setFont('Courier', 9);
    page.text(margin, y + boxH / 2 + 9 / 2 - 2, 'Box 12', 'Courier', 9);
    y -= boxH + 4;
    for (let i = 0; i < values.box12.length; i++) {
      const entry = values.box12[i];
      const yBase = y + boxH / 2 + 9 / 2 - 2;
      page.text(margin + labelW + 8, yBase, `12${String.fromCharCode(97 + i)}`, 'Courier', 9);
      const codeX = margin + labelW + 40;
      addRegion(regions, `box12.${i}.code`, 0, codeX, yBase, 'Courier', 9, entry.code);
      page.text(codeX, yBase, entry.code, 'Courier', 9);
      const amtX = codeX + 40;
      const amtText = formatAmount(rng, entry.amount);
      addRegion(regions, `box12.${i}.amount`, 0, amtX, yBase, 'Helvetica', 9, amtText);
      page.text(amtX, yBase, amtText, 'Helvetica', 9);
      page.rect(margin, y, labelW + 200, boxH);
      y -= boxH + 4;
    }
  }

  // Box 13 checkboxes
  page.setFont('Courier', 9);
  page.text(margin, y + boxH / 2 + 9 / 2 - 2, 'Box 13', 'Courier', 9);
  const checks = [
    { key: 'box13.statutoryEmployee', label: 'Statutory Employee', value: values.box13.statutoryEmployee },
    { key: 'box13.retirementPlan', label: 'Retirement Plan', value: values.box13.retirementPlan },
    { key: 'box13.thirdPartySickPay', label: 'Third-Party Sick Pay', value: values.box13.thirdPartySickPay },
  ];
  let checkX = margin + labelW + 8;
  for (const c of checks) {
    const boxSize = 12;
    page.rect(checkX, y + (boxH - boxSize) / 2, boxSize, boxSize);
    if (c.value) {
      page.text(checkX + 2, y + (boxH - boxSize) / 2 + 1, 'X', 'Courier', boxSize);
      addRegion(regions, c.key, 0, checkX + 2, y + (boxH - boxSize) / 2 + 1 - 0.25 * boxSize, 'Courier', boxSize, 'X');
    }
    page.setFont('Courier', 7);
    page.text(checkX + boxSize + 4, y + boxH / 2 + 7 / 2 - 2, c.label, 'Courier', 7);
    checkX += boxSize + 4 + textWidth(c.label, 'Courier', 7) + 12;
  }
  page.rect(margin, y, labelW + 200, boxH);
  y -= boxH + 4;

  // Box 14b (blank in synthetic docs)
  // State boxes (15-20) as distractors
  for (let i = 15; i <= 20; i++) {
    drawBox(`Box ${i}`, `box${i}State`, undefined, 'Courier', 8, true);
    if (i <= 17) {
      const dummy = rng.int(1000, 50000);
      const valText = formatAmount(rng, dummy);
      const yBase = y + boxH / 2 + 8 / 2 - 2 + boxH + 4; // the y was already decremented
      // Actually drawBox returns early for undefined, so we draw manually
      page.setFont('Courier', 8);
      page.text(margin, yBase, `Box ${i}`, 'Courier', 8);
      addOther(others, `W-2 box ${i} state`, 0, valueX, yBase, 'Helvetica', 8, valText);
      page.text(valueX, yBase, valText, 'Helvetica', 8);
      page.rect(margin, yBase - 8 / 2 + 2, labelW + 200, boxH);
    }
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

  for (let ci = 0; ci < 4; ci++) {
    const copy = copies[ci];
    const ox = copy.x;
    const oy = copy.y;
    const w = 270;
    const h = 378;
    const margin = 8;
    const boxH = 22;
    const labelW = 60;
    const valueX = ox + margin + labelW + 4;

    // Caption
    page.setFont('Helvetica-Bold', 8);
    page.text(ox + margin, oy + h - 14, copy.label, 'Helvetica-Bold', 8);

    let y = oy + h - 30;

    function drawBox(label, key, cents, font = 'Helvetica', size = 7) {
      if (cents === undefined || cents === null) return;
      const yBase = y + boxH / 2 + size / 2 - 1;
      page.setFont('Courier', size);
      page.text(ox + margin, yBase, label, 'Courier', size);
      const valText = formatAmount(rng, cents);
      const regionKey = `${key}.copy${ci}`;
      addRegion(regions, regionKey, 0, valueX, yBase, font, size, valText);
      page.text(valueX, yBase, valText, font, size);
      page.rect(ox + margin, y, w - 2 * margin, boxH);
      y -= boxH + 2;
    }

    // Employer name
    page.setFont('Courier', 7);
    page.text(ox + margin, y + 5, values.employerName, 'Courier', 7);
    addRegion(regions, `employerName.copy${ci}`, 0, ox + margin, y + 5 - 0.25 * 7, 'Courier', 7, values.employerName);
    y -= boxH + 2;

    drawBox('1', 'box1Wages', values.box1Wages);
    drawBox('2', 'box2FederalWithheld', values.box2FederalWithheld);
    drawBox('3', 'box3SsWages', values.box3SsWages);
    drawBox('4', 'box4SsWithheld', values.box4SsWithheld);
    drawBox('5', 'box5MedicareWages', values.box5MedicareWages);
    drawBox('6', 'box6MedicareWithheld', values.box6MedicareWithheld);
    drawBox('7', 'box7SsTips', values.box7SsTips, 'Helvetica', 7, true);
    drawBox('8', 'box8AllocatedTips', values.box8AllocatedTips, 'Helvetica', 7, true);
    drawBox('10', 'box10DependentCare', values.box10DependentCare, 'Helvetica', 7, true);
    drawBox('11', 'box11Nonqualified', values.box11Nonqualified, 'Helvetica', 7, true);

    // Box 12
    if (values.box12 && values.box12.length > 0) {
      page.setFont('Courier', 6);
      page.text(ox + margin, y + 4, '12', 'Courier', 6);
      y -= boxH + 2;
      for (let i = 0; i < values.box12.length; i++) {
        const entry = values.box12[i];
        const yBase = y + boxH / 2 + 6 / 2 - 1;
        page.text(ox + margin + labelW + 4, yBase, `${String.fromCharCode(97 + i)}`, 'Courier', 6);
        const codeX = ox + margin + labelW + 16;
        addRegion(regions, `box12.${i}.code.copy${ci}`, 0, codeX, yBase, 'Courier', 6, entry.code);
        page.text(codeX, yBase, entry.code, 'Courier', 6);
        const amtX = codeX + 20;
        const amtText = formatAmount(rng, entry.amount);
        addRegion(regions, `box12.${i}.amount.copy${ci}`, 0, amtX, yBase, 'Helvetica', 6, amtText);
        page.text(amtX, yBase, amtText, 'Helvetica', 6);
        page.rect(ox + margin, y, w - 2 * margin, boxH);
        y -= boxH + 2;
      }
    }

    // Box 13
    page.setFont('Courier', 6);
    page.text(ox + margin, y + 4, '13', 'Courier', 6);
    const checkSize = 8;
    let checkX = ox + margin + labelW + 4;
    for (const c of [
      { key: `box13.statutoryEmployee.copy${ci}`, label: 'SE', value: values.box13.statutoryEmployee },
      { key: `box13.retirementPlan.copy${ci}`, label: 'RP', value: values.box13.retirementPlan },
      { key: `box13.thirdPartySickPay.copy${ci}`, label: 'SP', value: values.box13.thirdPartySickPay },
    ]) {
      page.rect(checkX, y + (boxH - checkSize) / 2, checkSize, checkSize);
      if (c.value) {
        page.text(checkX + 1, y + (boxH - checkSize) / 2, 'X', 'Courier', checkSize);
        addRegion(regions, c.key, 0, checkX + 1, y + (boxH - checkSize) / 2 - 0.25 * checkSize, 'Courier', checkSize, 'X');
      }
      page.setFont('Courier', 5);
      page.text(checkX + checkSize + 2, y + boxH / 2 + 5 / 2 - 1, c.label, 'Courier', 5);
      checkX += checkSize + 2 + textWidth(c.label, 'Courier', 5) + 8;
    }
    page.rect(ox + margin, y, w - 2 * margin, boxH);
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

  function drawRow(label, key, cents, font = 'Helvetica', size = 9, optional = false) {
    if (cents === undefined || cents === null) {
      if (!optional) return;
      // draw empty row for optional
      page.setFont('Courier', size);
      page.text(margin, y + rowH / 2 + size / 2 - 2, label, 'Courier', size);
      page.rect(margin, y, labelW + valueW + 20, rowH);
      y -= rowH + 3;
      return;
    }
    const yBase = y + rowH / 2 + size / 2 - 2;
    page.setFont('Courier', size);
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
  page.setFont('Helvetica-Bold', 12);
  page.text(margin, y + rowH / 2 + 12 / 2 - 2, values.employerName, 'Helvetica-Bold', 12);
  addRegion(regions, 'employerName', 0, margin, y + rowH / 2 + 12 / 2 - 2 - 0.25 * 12, 'Helvetica-Bold', 12, values.employerName);
  y -= rowH + 6;

  drawRow('Box 1  Wages, tips, other compensation', 'box1Wages', values.box1Wages);
  drawRow('Box 2  Federal income tax withheld', 'box2FederalWithheld', values.box2FederalWithheld);
  drawRow('Box 3  Social security wages', 'box3SsWages', values.box3SsWages);
  drawRow('Box 4  Social security tax withheld', 'box4SsWithheld', values.box4SsWithheld);
  drawRow('Box 5  Medicare wages and tips', 'box5MedicareWages', values.box5MedicareWages);
  drawRow('Box 6  Medicare tax withheld', 'box6MedicareWithheld', values.box6MedicareWithheld);
  drawRow('Box 7  Social security tips', 'box7SsTips', values.box7SsTips, 'Helvetica', 9, true);
  drawRow('Box 8  Allocated tips', 'box8AllocatedTips', values.box8AllocatedTips, 'Helvetica', 9, true);
  drawRow('Box 10  Dependent care benefits', 'box10DependentCare', values.box10DependentCare, 'Helvetica', 9, true);
  drawRow('Box 11  Nonqualified plans', 'box11Nonqualified', values.box11Nonqualified, 'Helvetica', 9, true);

  // Box 12
  if (values.box12 && values.box12.length > 0) {
    for (let i = 0; i < values.box12.length; i++) {
      const entry = values.box12[i];
      drawRow(`Box 12${String.fromCharCode(97 + i)}  Code ${entry.code}`, `box12.${i}.code`, undefined);
      const yBase = y + rowH / 2 + 9 / 2 - 2 + rowH + 3; // y already moved
      const valText = formatAmount(rng, entry.amount);
      const textW = textWidth(valText, 'Helvetica', 9);
      const valX = margin + labelW + valueW + 20 - textW - 10;
      addRegion(regions, `box12.${i}.amount`, 0, valX, yBase, 'Helvetica', 9, valText);
      page.text(valX, yBase, valText, 'Helvetica', 9);
    }
  }

  // State boxes as distractors
  for (let i = 15; i <= 20; i++) {
    const dummy = rng.int(1000, 50000);
    const valText = formatAmount(rng, dummy);
    const yBase = y + rowH / 2 + 9 / 2 - 2;
    const label = `Box ${i}  State ${String.fromCharCode(65 + (i - 15))}`;
    page.setFont('Courier', 8);
    page.text(margin, yBase, label, 'Courier', 8);
    const textW = textWidth(valText, 'Helvetica', 8);
    const valX = margin + labelW + valueW + 20 - textW - 10;
    addOther(others, `W-2 box ${i} state`, 0, valX, yBase, 'Helvetica', 8, valText);
    page.text(valX, yBase, valText, 'Helvetica', 8);
    page.rect(margin, y, labelW + valueW + 20, rowH);
    y -= rowH + 3;
  }

  drawFooter(page, 1, 1);
  return { pages, regions, others };
}

/** 1099-INT Grid Layout: form-like box grid. */
export function layoutIntGrid(values, rng) {
  const pages = [];
  const regions = {};
  const others = [];
  const page = new Page();
  pages.push(page);

  const margin = 48;
  const boxH = 32;
  const labelW = 180;
  const valueX = margin + labelW + 8;
  const startY = 792 - margin - boxH;

  let y = startY;

  function drawBox(label, key, cents, font = 'Helvetica', size = 9, optional = false) {
    if (cents === undefined || cents === null) {
      if (!optional) return;
      page.setFont('Courier', size);
      page.text(margin, y + boxH / 2 + size / 2 - 2, label, 'Courier', size);
      page.rect(margin, y, labelW + 200, boxH);
      y -= boxH + 4;
      return;
    }
    const yBase = y + boxH / 2 + size / 2 - 2;
    page.setFont('Courier', size);
    page.text(margin, yBase, label, 'Courier', size);
    const valText = formatAmount(rng, cents);
    addRegion(regions, key, 0, valueX, yBase, font, size, valText);
    page.text(valueX, yBase, valText, font, size);
    page.rect(margin, y, labelW + 200, boxH);
    y -= boxH + 4;
  }

  // Payer name
  page.setFont('Courier', 10);
  page.text(margin, y + boxH + 12 + 5, values.payerName, 'Courier', 10);
  addRegion(regions, 'payerName', 0, margin, y + boxH + 12 + 5 - 0.25 * 10, 'Courier', 10, values.payerName);
  y -= boxH + 4;

  drawBox('Box 1  Interest income', 'box1Interest', values.box1Interest);
  drawBox('Box 2  Early withdrawal penalty', 'box2EarlyWithdrawalPenalty', values.box2EarlyWithdrawalPenalty, 'Helvetica', 9, true);
  drawBox('Box 3  U.S. Savings Bonds/Treasury', 'box3TreasuryInterest', values.box3TreasuryInterest, 'Helvetica', 9, true);
  drawBox('Box 4  Federal income tax withheld', 'box4FederalWithheld', values.box4FederalWithheld, 'Helvetica', 9, true);
  drawBox('Box 5  Investment expenses', 'box5InvestmentExpenses', values.box5InvestmentExpenses, 'Helvetica', 9, true);
  drawBox('Box 6  Foreign tax paid', 'box6ForeignTax', values.box6ForeignTax, 'Helvetica', 9, true);
  drawBox('Box 8  Tax-exempt interest', 'box8TaxExemptInterest', values.box8TaxExemptInterest, 'Helvetica', 9, true);
  drawBox('Box 9  Private activity bond interest', 'box9PrivateActivityBond', values.box9PrivateActivityBond, 'Helvetica', 9, true);
  drawBox('Box 10  Market discount', 'box10MarketDiscount', values.box10MarketDiscount, 'Helvetica', 9, true);
  drawBox('Box 11  Bond premium', 'box11BondPremium', values.box11BondPremium, 'Helvetica', 9, true);
  drawBox('Box 12  Treasury bond premium', 'box12TreasuryBondPremium', values.box12TreasuryBondPremium, 'Helvetica', 9, true);
  drawBox('Box 13  Tax-exempt bond premium', 'box13TaxExemptBondPremium', values.box13TaxExemptBondPremium, 'Helvetica', 9, true);

  // State boxes as distractors
  for (let i = 15; i <= 17; i++) {
    const dummy = rng.int(1000, 50000);
    const valText = formatAmount(rng, dummy);
    const yBase = y + boxH / 2 + 9 / 2 - 2;
    page.setFont('Courier', 8);
    page.text(margin, yBase, `Box ${i}  State`, 'Courier', 8);
    addOther(others, `1099-INT box ${i} state`, 0, valueX, yBase, 'Helvetica', 8, valText);
    page.text(valueX, yBase, valText, 'Helvetica', 8);
    page.rect(margin, y, labelW + 200, boxH);
    y -= boxH + 4;
  }

  drawFooter(page, 1, 1);
  return { pages, regions, others };
}

/** 1099-INT Statement Layout: bank/broker year-end statement, label rows with right-aligned amounts. */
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

  function drawRow(label, key, cents, font = 'Helvetica', size = 9, optional = false) {
    if (cents === undefined || cents === null) {
      if (!optional) return;
    }
    const yBase = y + rowH / 2 + size / 2 - 2;
    page.setFont('Courier', size);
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
  page.setFont('Helvetica-Bold', 12);
  page.text(margin, y + rowH / 2 + 12 / 2 - 2, `${values.payerName} - 2026 Year-End Statement`, 'Helvetica-Bold', 12);
  y -= rowH + 6;

  drawRow('Interest Income (Box 1)', 'box1Interest', values.box1Interest);
  drawRow('Early Withdrawal Penalty (Box 2)', 'box2EarlyWithdrawalPenalty', values.box2EarlyWithdrawalPenalty, 'Helvetica', 9, true);
  drawRow('U.S. Savings Bonds/Treasury Interest (Box 3)', 'box3TreasuryInterest', values.box3TreasuryInterest, 'Helvetica', 9, true);
  drawRow('Federal Income Tax Withheld (Box 4)', 'box4FederalWithheld', values.box4FederalWithheld, 'Helvetica', 9, true);
  drawRow('Investment Expenses (Box 5)', 'box5InvestmentExpenses', values.box5InvestmentExpenses, 'Helvetica', 9, true);
  drawRow('Foreign Tax Paid (Box 6)', 'box6ForeignTax', values.box6ForeignTax, 'Helvetica', 9, true);
  drawRow('Tax-Exempt Interest (Box 8)', 'box8TaxExemptInterest', values.box8TaxExemptInterest, 'Helvetica', 9, true);
  drawRow('Private Activity Bond Interest (Box 9)', 'box9PrivateActivityBond', values.box9PrivateActivityBond, 'Helvetica', 9, true);
  drawRow('Market Discount (Box 10)', 'box10MarketDiscount', values.box10MarketDiscount, 'Helvetica', 9, true);
  drawRow('Bond Premium (Box 11)', 'box11BondPremium', values.box11BondPremium, 'Helvetica', 9, true);
  drawRow('Treasury Bond Premium (Box 12)', 'box12TreasuryBondPremium', values.box12TreasuryBondPremium, 'Helvetica', 9, true);
  drawRow('Tax-Exempt Bond Premium (Box 13)', 'box13TaxExemptBondPremium', values.box13TaxExemptBondPremium, 'Helvetica', 9, true);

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
  const labelW = 200;
  const valueX = margin + labelW + 8;
  const startY = 792 - margin - boxH;

  let y = startY;

  function drawBox(label, key, cents, font = 'Helvetica', size = 9, optional = false) {
    if (cents === undefined || cents === null) {
      if (!optional) return;
      page.setFont('Courier', size);
      page.text(margin, y + boxH / 2 + size / 2 - 2, label, 'Courier', size);
      page.rect(margin, y, labelW + 200, boxH);
      y -= boxH + 4;
      return;
    }
    const yBase = y + boxH / 2 + size / 2 - 2;
    page.setFont('Courier', size);
    page.text(margin, yBase, label, 'Courier', size);
    const valText = formatAmount(rng, cents);
    addRegion(regions, key, 0, valueX, yBase, font, size, valText);
    page.text(valueX, yBase, valText, font, size);
    page.rect(margin, y, labelW + 200, boxH);
    y -= boxH + 4;
  }

  page.setFont('Courier', 10);
  page.text(margin, y + boxH + 12 + 5, values.payerName, 'Courier', 10);
  addRegion(regions, 'payerName', 0, margin, y + boxH + 12 + 5 - 0.25 * 10, 'Courier', 10, values.payerName);
  y -= boxH + 4;

  drawBox('Box 1a  Total ordinary dividends', 'box1aOrdinary', values.box1aOrdinary);
  drawBox('Box 1b  Qualified dividends', 'box1bQualified', values.box1bQualified);
  drawBox('Box 2a  Capital gain distributions', 'box2aCapGainDistributions', values.box2aCapGainDistributions, 'Helvetica', 9, true);
  drawBox('Box 2b  Unrecaptured 1250 gain', 'box2bUnrecapturedSection1250Gain', values.box2bUnrecapturedSection1250Gain, 'Helvetica', 9, true);
  drawBox('Box 2c  Section 1202 gain', 'box2cSection1202Gain', values.box2cSection1202Gain, 'Helvetica', 9, true);
  drawBox('Box 2d  Collectibles (28%) gain', 'box2dCollectiblesGain', values.box2dCollectiblesGain, 'Helvetica', 9, true);
  drawBox('Box 2e  Section 897 ordinary div.', 'box2eSection897OrdinaryDividends', values.box2eSection897OrdinaryDividends, 'Helvetica', 9, true);
  drawBox('Box 2f  Section 897 capital gain', 'box2fSection897CapitalGain', values.box2fSection897CapitalGain, 'Helvetica', 9, true);
  drawBox('Box 3  Nondividend distributions', 'box3Nondividend', values.box3Nondividend, 'Helvetica', 9, true);
  drawBox('Box 4  Federal income tax withheld', 'box4FederalWithheld', values.box4FederalWithheld, 'Helvetica', 9, true);
  drawBox('Box 5  Section 199A dividends', 'box5Section199A', values.box5Section199A, 'Helvetica', 9, true);
  drawBox('Box 6  Investment expenses', 'box6InvestmentExpenses', values.box6InvestmentExpenses, 'Helvetica', 9, true);
  drawBox('Box 7  Foreign tax paid', 'box7ForeignTax', values.box7ForeignTax, 'Helvetica', 9, true);
  drawBox('Box 9  Cash liquidation', 'box9CashLiquidation', values.box9CashLiquidation, 'Helvetica', 9, true);
  drawBox('Box 10  Noncash liquidation', 'box10NoncashLiquidation', values.box10NoncashLiquidation, 'Helvetica', 9, true);
  drawBox('Box 12  Exempt-interest dividends', 'box12ExemptInterestDividends', values.box12ExemptInterestDividends, 'Helvetica', 9, true);
  drawBox('Box 13  Private activity bond int.', 'box13PrivateActivityBond', values.box13PrivateActivityBond, 'Helvetica', 9, true);

  // State boxes as distractors
  for (let i = 14; i <= 16; i++) {
    const dummy = rng.int(1000, 50000);
    const valText = formatAmount(rng, dummy);
    const yBase = y + boxH / 2 + 9 / 2 - 2;
    page.setFont('Courier', 8);
    page.text(margin, yBase, `Box ${i}  State`, 'Courier', 8);
    addOther(others, `1099-DIV box ${i} state`, 0, valueX, yBase, 'Helvetica', 8, valText);
    page.text(valueX, yBase, valText, 'Helvetica', 8);
    page.rect(margin, y, labelW + 200, boxH);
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

  function drawRow(label, key, cents, font = 'Helvetica', size = 9, optional = false) {
    if (cents === undefined || cents === null) {
      if (!optional) return;
    }
    const yBase = y + rowH / 2 + size / 2 - 2;
    page.setFont('Courier', size);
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

  page.setFont('Helvetica-Bold', 12);
  page.text(margin, y + rowH / 2 + 12 / 2 - 2, `${values.payerName} - 2026 Year-End Dividend Statement`, 'Helvetica-Bold', 12);
  y -= rowH + 6;

  drawRow('Total Ordinary Dividends (Box 1a)', 'box1aOrdinary', values.box1aOrdinary);
  drawRow('Qualified Dividends (Box 1b)', 'box1bQualified', values.box1bQualified);
  drawRow('Capital Gain Distributions (Box 2a)', 'box2aCapGainDistributions', values.box2aCapGainDistributions, 'Helvetica', 9, true);
  drawRow('Unrecaptured Section 1250 Gain (Box 2b)', 'box2bUnrecapturedSection1250Gain', values.box2bUnrecapturedSection1250Gain, 'Helvetica', 9, true);
  drawRow('Section 1202 Gain (Box 2c)', 'box2cSection1202Gain', values.box2cSection1202Gain, 'Helvetica', 9, true);
  drawRow('Collectibles (28%) Gain (Box 2d)', 'box2dCollectiblesGain', values.box2dCollectiblesGain, 'Helvetica', 9, true);
  drawRow('Section 897 Ordinary Dividends (Box 2e)', 'box2eSection897OrdinaryDividends', values.box2eSection897OrdinaryDividends, 'Helvetica', 9, true);
  drawRow('Section 897 Capital Gain (Box 2f)', 'box2fSection897CapitalGain', values.box2fSection897CapitalGain, 'Helvetica', 9, true);
  drawRow('Nondividend Distributions (Box 3)', 'box3Nondividend', values.box3Nondividend, 'Helvetica', 9, true);
  drawRow('Federal Income Tax Withheld (Box 4)', 'box4FederalWithheld', values.box4FederalWithheld, 'Helvetica', 9, true);
  drawRow('Section 199A Dividends (Box 5)', 'box5Section199A', values.box5Section199A, 'Helvetica', 9, true);
  drawRow('Investment Expenses (Box 6)', 'box6InvestmentExpenses', values.box6InvestmentExpenses, 'Helvetica', 9, true);
  drawRow('Foreign Tax Paid (Box 7)', 'box7ForeignTax', values.box7ForeignTax, 'Helvetica', 9, true);
  drawRow('Cash Liquidation Distributions (Box 9)', 'box9CashLiquidation', values.box9CashLiquidation, 'Helvetica', 9, true);
  drawRow('Noncash Liquidation Distributions (Box 10)', 'box10NoncashLiquidation', values.box10NoncashLiquidation, 'Helvetica', 9, true);
  drawRow('Exempt-Interest Dividends (Box 12)', 'box12ExemptInterestDividends', values.box12ExemptInterestDividends, 'Helvetica', 9, true);
  drawRow('Private Activity Bond Interest (Box 13)', 'box13PrivateActivityBond', values.box13PrivateActivityBond, 'Helvetica', 9, true);

  drawFooter(page, 1, 1);
  return { pages, regions, others };
}

/** Consolidated Layout: page 1 = 1099-INT section, page 2 = 1099-DIV section. */
export function layoutConsolidated(values, rng) {
  const pages = [];
  const regions = {};
  const others = [];

  // Page 1: INT
  const page1 = new Page();
  pages.push(page1);
  const margin = 48;
  const rowH = 22;
  const labelW = 320;
  const valueW = 180;
  let y = 792 - margin - rowH;

  function drawRow(page, label, key, cents, font = 'Helvetica', size = 9, optional = false, pageIdx = 0) {
    if (cents === undefined || cents === null) {
      if (!optional) return;
    }
    const yBase = y + rowH / 2 + size / 2 - 2;
    page.setFont('Courier', size);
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

  page1.setFont('Helvetica-Bold', 12);
  page1.text(margin, y + rowH / 2 + 12 / 2 - 2, `${values.int.payerName} - 2026 Consolidated Tax Statement`, 'Helvetica-Bold', 12);
  y -= rowH + 6;

  page1.setFont('Helvetica-Bold', 10);
  page1.text(margin, y + 8, 'Form 1099-INT', 'Helvetica-Bold', 10);
  y -= rowH + 3;

  drawRow(page1, 'Interest Income (Box 1)', 'box1Interest', values.int.box1Interest, 'Helvetica', 9, false, 0);
  drawRow(page1, 'Early Withdrawal Penalty (Box 2)', 'box2EarlyWithdrawalPenalty', values.int.box2EarlyWithdrawalPenalty, 'Helvetica', 9, true, 0);
  drawRow(page1, 'U.S. Savings Bonds/Treasury (Box 3)', 'box3TreasuryInterest', values.int.box3TreasuryInterest, 'Helvetica', 9, true, 0);
  drawRow(page1, 'Federal Tax Withheld (Box 4)', 'box4FederalWithheld', values.int.box4FederalWithheld, 'Helvetica', 9, true, 0);
  drawRow(page1, 'Tax-Exempt Interest (Box 8)', 'box8TaxExemptInterest', values.int.box8TaxExemptInterest, 'Helvetica', 9, true, 0);

  drawFooter(page1, 1, 2);

  // Page 2: DIV
  const page2 = new Page();
  pages.push(page2);
  y = 792 - margin - rowH;

  page2.setFont('Helvetica-Bold', 10);
  page2.text(margin, y + 8, 'Form 1099-DIV', 'Helvetica-Bold', 10);
  y -= rowH + 3;

  drawRow(page2, 'Total Ordinary Dividends (Box 1a)', 'box1aOrdinary', values.div.box1aOrdinary, 'Helvetica', 9, false, 1);
  drawRow(page2, 'Qualified Dividends (Box 1b)', 'box1bQualified', values.div.box1bQualified, 'Helvetica', 9, false, 1);
  drawRow(page2, 'Capital Gain Distributions (Box 2a)', 'box2aCapGainDistributions', values.div.box2aCapGainDistributions, 'Helvetica', 9, true, 1);
  drawRow(page2, 'Federal Tax Withheld (Box 4)', 'box4FederalWithheld', values.div.box4FederalWithheld, 'Helvetica', 9, true, 1);
  drawRow(page2, 'Section 199A Dividends (Box 5)', 'box5Section199A', values.div.box5Section199A, 'Helvetica', 9, true, 1);
  drawRow(page2, 'Foreign Tax Paid (Box 7)', 'box7ForeignTax', values.div.box7ForeignTax, 'Helvetica', 9, true, 1);
  drawRow(page2, 'Exempt-Interest Dividends (Box 12)', 'box12ExemptInterestDividends', values.div.box12ExemptInterestDividends, 'Helvetica', 9, true, 1);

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
