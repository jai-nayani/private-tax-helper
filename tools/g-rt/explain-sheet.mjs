// T-MOB-05b (D-81, D-118): the explanation sheet the model receives for one result. It holds the
// facts the model may use, and the connections between them. A connection is written only after the
// engine's cents have been checked against it, exactly, with integers: when a check fails the sheet
// is not built and the household is named in the error. The model never sees a document, only this
// sheet. The labels are provisional names written for this test (T-EXP-01 writes the real ones).
// Synthetic only. Not reviewed or endorsed by the IRS.

export const LABELS = Object.freeze({
  wages: 'Wages from W-2 forms',
  taxableInterest: 'Taxable interest',
  ordinaryDividends: 'Ordinary dividends',
  qualifiedDividends: 'Qualified dividends',
  totalIncome: 'Total income',
  agi: 'Adjusted gross income',
  standardDeduction: 'Standard deduction',
  seniorDeduction: 'Senior deduction',
  totalDeductions: 'Total deductions',
  taxableIncome: 'Taxable income',
  taxBeforeCredits: 'Tax on taxable income',
  nonrefundableChildAndDependentCredits: 'Child tax credit and credit for other dependents',
  totalTax: 'Total tax',
  withholdingW2: 'Federal income tax withheld',
  additionalChildTaxCredit: 'Refundable child tax credit',
  totalPayments: 'Total payments',
  refund: 'Refund',
  amountOwed: 'Amount owed',
});

/** The amounts shown even when zero: the chain of the return. */
const ALWAYS_SHOWN = new Set(['totalIncome', 'agi', 'standardDeduction', 'totalDeductions', 'taxableIncome', 'taxBeforeCredits', 'totalTax', 'totalPayments']);
const INCOME = ['wages', 'taxableInterest', 'ordinaryDividends'];
const DEDUCTIONS = ['standardDeduction', 'seniorDeduction'];
const PAYMENTS = ['withholdingW2', 'additionalChildTaxCredit'];
const CREDIT = LABELS.nonrefundableChildAndDependentCredits;
const FILING = Object.freeze({ single: 'Single', marriedFilingJointly: 'Married filing jointly', headOfHousehold: 'Head of household' });

/** The whole dollars of an amount in cents, as digits: 5231000 gives "52310". Anything else is refused. */
export function wholeDollars(cents, where) {
  if (!Number.isSafeInteger(cents) || cents < 0 || cents % 100 !== 0) throw new Error(`NOT_WHOLE_DOLLARS: ${where} ${cents}`);
  return String(cents).slice(0, -2) || '0';
}

const withCommas = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/**
 * The sheet for one household: `input` is its TaxInput, `amounts` the engine's amounts in cents.
 * Returns { id, facts, connections }. A fact is { key, label, value, kind }, where kind 'amount'
 * means `value` is whole dollars as digits and 'other' means the value is written as it is.
 */
export function explainSheet(id, input, amounts) {
  const value = (key) => amounts[key];
  const filing = FILING[input.filingStatus];
  if (filing === undefined) throw new Error(`UNKNOWN_FILING_STATUS: ${id} ${input.filingStatus}`);
  const facts = [
    { key: 'taxYear', label: 'Tax year', value: '2026', kind: 'other' },
    { key: 'filingStatus', label: 'Filing status', value: filing, kind: 'other' },
  ];
  const children = input.dependents.childTaxCreditChildren;
  if (children > 0) facts.push({ key: 'children', label: 'Children counted for the child tax credit', value: String(children), kind: 'other' });

  // The refund is shown when there is one, otherwise the amount owed, even when it is zero.
  const refundShown = value('refund') > 0;
  for (const key of Object.keys(LABELS)) {
    if (key === (refundShown ? 'amountOwed' : 'refund')) continue;
    if (!ALWAYS_SHOWN.has(key) && key !== 'refund' && key !== 'amountOwed' && value(key) === 0) continue;
    facts.push({ key, label: LABELS[key], value: wholeDollars(value(key), `${id} ${key}`), kind: 'amount' });
  }

  const sum = (keys) => keys.reduce((total, key) => total + value(key), 0);
  // The terms of a sum that are not zero: "the same as X" for one term, "X plus Y" for more.
  const listed = (keys) => {
    const names = keys.filter((key) => value(key) > 0).map((key) => LABELS[key]);
    if (names.length === 0) throw new Error(`NO_TERMS: ${id} ${keys.join(', ')}`);
    return names.length === 1 ? `the same as ${names[0]}` : names.join(' plus ');
  };
  const check = (ok, what) => {
    if (!ok) throw new Error(`CONNECTION_FAILED: ${id} ${what}`);
  };
  const connections = [];

  connections.push(`Total income is ${listed(INCOME)}.`);
  check(sum(INCOME) === value('totalIncome'), 'total income');
  if (value('qualifiedDividends') > 0) {
    check(value('qualifiedDividends') <= value('ordinaryDividends'), 'qualified dividends above ordinary dividends');
    connections.push('Qualified dividends are part of Ordinary dividends.');
  }
  connections.push('Adjusted gross income is the same as Total income.');
  check(value('agi') === value('totalIncome'), 'adjusted gross income');
  connections.push(`Total deductions are ${listed(DEDUCTIONS)}.`);
  check(sum(DEDUCTIONS) === value('totalDeductions'), 'total deductions');
  if (value('agi') >= value('totalDeductions')) {
    connections.push('Taxable income is Adjusted gross income minus Total deductions.');
    check(value('agi') - value('totalDeductions') === value('taxableIncome'), 'taxable income');
  } else {
    connections.push('Taxable income is zero because Total deductions are larger than Adjusted gross income.');
    check(value('taxableIncome') === 0, 'taxable income when deductions are larger');
  }
  const throughQualified = value('qualifiedDividends') > 0 ? ' and Qualified dividends' : '';
  connections.push(`Tax on taxable income is worked out from Taxable income${throughQualified} by the 2026 tax rules.`);
  if (value('nonrefundableChildAndDependentCredits') > 0) {
    connections.push(`Total tax is Tax on taxable income minus ${CREDIT}.`);
    check(value('taxBeforeCredits') - value('nonrefundableChildAndDependentCredits') === value('totalTax'), 'total tax after the credit');
  } else {
    connections.push('Total tax is the same as Tax on taxable income.');
    check(value('totalTax') === value('taxBeforeCredits'), 'total tax without a credit');
  }
  connections.push(`Total payments are ${listed(PAYMENTS)}.`);
  check(sum(PAYMENTS) === value('totalPayments'), 'total payments');
  if (value('refund') > 0) {
    connections.push('Refund is Total payments minus Total tax.');
    check(value('totalPayments') - value('totalTax') === value('refund'), 'refund');
  } else {
    connections.push('Amount owed is Total tax minus Total payments.');
    check(value('totalTax') - value('totalPayments') === value('amountOwed'), 'amount owed');
  }
  return { id, facts, connections };
}

/**
 * The user message the model receives: the facts (amounts as "$52,310"), then the connections.
 */
export function renderSheet(sheet) {
  const facts = sheet.facts.map((fact) => `- ${fact.label}: ${fact.kind === 'amount' ? `$${withCommas(fact.value)}` : fact.value}`);
  const connections = sheet.connections.map((sentence) => `- ${sentence}`);
  return ['Facts:', ...facts, '', 'Connections:', ...connections].join('\n');
}
