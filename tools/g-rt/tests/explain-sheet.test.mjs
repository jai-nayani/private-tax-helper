// T-MOB-05b: the explanation sheets (tools/g-rt/explain-sheet.mjs). Each sentence's arithmetic is
// checked here again, on the cents, without the module's own checks. Offline. Synthetic data only.
import { describe, expect, it } from 'vitest';
import { loadTraceDictionary, traceReturn } from '../../../packages/engine/src/index.ts';
import { explainHouseholds } from '../households.mjs';
import { explainSheet, LABELS, renderSheet, wholeDollars } from '../explain-sheet.mjs';
import { shippedEngine } from '../engine.mjs';

const households = explainHouseholds();
const sheets = households.map(({ id, input, amounts }) => explainSheet(id, input, amounts));
/** The facts of a sheet as cents, with a fact left out counting as zero. */
const factCents = (sheet) => Object.fromEntries(sheet.facts.filter((fact) => fact.kind === 'amount').map((fact) => [fact.key, BigInt(fact.value) * 100n]));
const cents = (facts, key) => facts[key] ?? 0n;

describe('the connections', () => {
  it('hold on the cents for all thirty households, checked again here', () => {
    households.forEach(({ id, amounts }, index) => {
      const facts = factCents(sheets[index]);
      const agi = cents(facts, 'agi');
      const deductions = cents(facts, 'totalDeductions');
      expect(id).toBe(sheets[index].id);
      expect(cents(facts, 'wages') + cents(facts, 'taxableInterest') + cents(facts, 'ordinaryDividends')).toBe(cents(facts, 'totalIncome'));
      expect(agi).toBe(cents(facts, 'totalIncome'));
      expect(cents(facts, 'standardDeduction') + cents(facts, 'seniorDeduction')).toBe(deductions);
      expect(cents(facts, 'taxableIncome')).toBe(agi >= deductions ? agi - deductions : 0n);
      expect(cents(facts, 'totalTax')).toBe(cents(facts, 'taxBeforeCredits') - cents(facts, 'nonrefundableChildAndDependentCredits'));
      expect(cents(facts, 'totalPayments')).toBe(cents(facts, 'withholdingW2') + cents(facts, 'additionalChildTaxCredit'));
      if (cents(facts, 'refund') > 0n) expect(cents(facts, 'refund')).toBe(cents(facts, 'totalPayments') - cents(facts, 'totalTax'));
      else expect(cents(facts, 'amountOwed')).toBe(cents(facts, 'totalTax') - cents(facts, 'totalPayments'));
      expect(BigInt(amounts.totalIncome)).toBe(cents(facts, 'totalIncome'));
    });
  });

  it('name qualified dividends only where the household has some', () => {
    households.forEach((household, index) => {
      const sheet = sheets[index];
      const qualified = cents(factCents(sheet), 'qualifiedDividends') > 0n;
      const taxStep = sheet.steps.find((step) => step.startsWith('Tax on taxable income is '));
      expect(sheet.steps.some((step) => /^Of the ordinary dividends, \$[\d,]+ are qualified dividends\.$/.test(step))).toBe(qualified);
      expect(taxStep.includes('worked out from taxable income and qualified dividends')).toBe(qualified);
    });
  });

  it('name the qualified dividends under tax on taxable income in the engine trace where there are some', () => {
    const { engine, xml } = shippedEngine();
    const dictionary = loadTraceDictionary(xml);
    const below = (node, found = new Set(), root = true) => {
      if (!root && node.amount !== undefined) found.add(node.amount.field);
      for (const child of node.children ?? []) below(child, found, false);
      return found;
    };
    households.forEach(({ input }, index) => {
      const trace = traceReturn(engine, dictionary, input, 'taxBeforeCredits', { depth: 12 });
      expect(trace.status).toBe('ok');
      const fields = below(trace.trace);
      expect(fields.has('taxableIncome')).toBe(true);
      if (cents(factCents(sheets[index]), 'qualifiedDividends') > 0n) expect(fields.has('qualifiedDividends')).toBe(true);
    });
  });

  it('say the zero-taxable case, and the refund, for a planted household', () => {
    const { input, amounts } = households[0];
    const planted = {
      ...amounts,
      wages: 100_000,
      taxableInterest: 0,
      ordinaryDividends: 0,
      qualifiedDividends: 0,
      totalIncome: 100_000,
      agi: 100_000,
      standardDeduction: 200_000,
      seniorDeduction: 0,
      totalDeductions: 200_000,
      taxableIncome: 0,
      taxBeforeCredits: 0,
      nonrefundableChildAndDependentCredits: 0,
      totalTax: 0,
      withholdingW2: 5_000,
      additionalChildTaxCredit: 0,
      totalPayments: 5_000,
      refund: 5_000,
      amountOwed: 0,
    };
    const sheet = explainSheet('planted', input, planted);
    expect(sheet.steps).toEqual([
      // A sum of one amount says which amount it is, not a sum.
      'Total income is $1,000, which is wages from W-2 forms.',
      'Adjusted gross income is $1,000, the same as total income.',
      'Total deductions are $2,000, which is the standard deduction.',
      'Taxable income is $0, because total deductions are larger than adjusted gross income.',
      'Tax on taxable income is $0, worked out from taxable income by the 2026 tax rules.',
      'Total tax is $0, the same as tax on taxable income.',
      'Total payments are $50, which is federal income tax withheld.',
      'The refund is $50: total payments minus total tax.',
    ]);
    expect(sheet.facts.map((fact) => fact.key)).toContain('refund');
    expect(sheet.facts.map((fact) => fact.key)).not.toContain('amountOwed');
  });

  it('join two or more amounts of a sum with plus, each with its amount', () => {
    const senior = sheets.find((sheet) => sheet.facts.some((fact) => fact.key === 'seniorDeduction'));
    expect(senior.steps.find((step) => step.startsWith('Total deductions'))).toMatch(/^Total deductions are \$[\d,]+: the standard deduction of \$[\d,]+ plus the senior deduction of \$6,000\.$/);
    const refundable = sheets.find((sheet) => sheet.facts.some((fact) => fact.key === 'additionalChildTaxCredit'));
    expect(refundable.steps.find((step) => step.startsWith('Total payments'))).toMatch(/^Total payments are \$[\d,]+: federal income tax withheld of \$[\d,]+ plus the refundable child tax credit of \$[\d,]+\.$/);
  });

  it('give the tax again where a credit is taken from it, and start no step with an amount', () => {
    const credited = sheets.filter((sheet) => sheet.facts.some((fact) => fact.key === 'nonrefundableChildAndDependentCredits'));
    expect(credited.length).toBeGreaterThan(0);
    for (const sheet of credited) {
      const tax = sheet.facts.find((fact) => fact.key === 'taxBeforeCredits').value.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      expect(sheet.steps.find((step) => step.startsWith('Total tax is '))).toMatch(new RegExp(`^Total tax is \\$[\\d,]+: tax on taxable income of \\$${tax} minus the child tax credit and credit for other dependents of \\$[\\d,]+\\.$`));
    }
    for (const sheet of sheets) for (const step of sheet.steps) expect(step, sheet.id).toMatch(/^[A-Z]/);
  });

  it('put every amount the explanation may use into a step, in dollars with commas', () => {
    for (const sheet of sheets) {
      const text = sheet.steps.join(' ');
      for (const fact of sheet.facts.filter((entry) => entry.kind === 'amount')) {
        expect(text, `${sheet.id} ${fact.key}`).toContain(`$${fact.value.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`);
      }
    }
  });

  it('refuse an amount that is not in whole dollars, and a check that fails, naming the household', () => {
    const { id, input, amounts } = households[1];
    expect(() => explainSheet(id, input, { ...amounts, wages: amounts.wages + 1 })).toThrow('NOT_WHOLE_DOLLARS');
    expect(() => explainSheet(id, input, { ...amounts, totalIncome: amounts.totalIncome + 100 })).toThrow(`CONNECTION_FAILED: ${id}`);
  });
});

describe('the rendering', () => {
  it('gives the facts that are not amounts, then every step', () => {
    const text = renderSheet(sheets[0]);
    expect(text.startsWith('Tax year: 2026\nFiling status: Single\n\nSteps:\n- Total income is ')).toBe(true);
    for (const step of sheets[0].steps) expect(text).toContain(`\n- ${step}`);
  });

  it('turns cents into whole dollars as digits, and refuses anything else', () => {
    expect(wholeDollars(5_231_000, 'x')).toBe('52310');
    expect(wholeDollars(0, 'x')).toBe('0');
    expect(wholeDollars(100, 'x')).toBe('1');
    expect(() => wholeDollars(150, 'x')).toThrow('NOT_WHOLE_DOLLARS');
    expect(LABELS.refund).toBe('Refund');
  });
});
