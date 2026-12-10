// T-MOB-05b (D-81, D-118): the explanation sheet the model receives for one result. It holds the
// facts the model may use, and the steps of the result: each amount of the chain with the amounts it
// comes from, written in (v2, D-129). A step is written only after the engine's cents have been
// checked against it, exactly, with integers: when a check fails the sheet is not built and the
// household is named in the error. The model never sees a document, only this sheet. The labels are
// provisional names written for this test (T-EXP-01 writes the real ones).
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
const FILING = Object.freeze({ single: 'Single', marriedFilingJointly: 'Married filing jointly', headOfHousehold: 'Head of household' });
/** How a part of a sum is named inside a step. */
const SAID = Object.freeze({
  wages: 'wages from W-2 forms',
  taxableInterest: 'taxable interest',
  ordinaryDividends: 'ordinary dividends',
  standardDeduction: 'the standard deduction',
  seniorDeduction: 'the senior deduction',
  withholdingW2: 'federal income tax withheld',
  additionalChildTaxCredit: 'the refundable child tax credit',
});

/** The whole dollars of an amount in cents, as digits: 5231000 gives "52310". Anything else is refused. */
export function wholeDollars(cents, where) {
  if (!Number.isSafeInteger(cents) || cents < 0 || cents % 100 !== 0) throw new Error(`NOT_WHOLE_DOLLARS: ${where} ${cents}`);
  return String(cents).slice(0, -2) || '0';
}

const withCommas = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/**
 * The sheet for one household: `input` is its TaxInput, `amounts` the engine's amounts in cents.
 * Returns { id, facts, steps }. A fact is { key, label, value, kind }, where kind 'amount' means
 * `value` is whole dollars as digits and 'other' means the value is written as it is; the facts are
 * the numbers an explanation may use (the guard's list). The steps are sentences, in the order of the
 * return, and hold every amount of the facts.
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

  const dollars = (key) => `$${withCommas(wholeDollars(value(key), `${id} ${key}`))}`;
  const sum = (keys) => keys.reduce((total, key) => total + value(key), 0);
  const check = (ok, what) => {
    if (!ok) throw new Error(`CONNECTION_FAILED: ${id} ${what}`);
  };
  /** "<subject> <verb> $T, which is <part>." for one part that is not zero; "<subject> <verb> $T: <part> of $A plus <part> of $B." for more. */
  const sumStep = (subject, verb, totalKey, keys) => {
    const parts = keys.filter((key) => value(key) > 0);
    if (parts.length === 0) throw new Error(`NO_TERMS: ${id} ${keys.join(', ')}`);
    check(sum(keys) === value(totalKey), totalKey);
    if (parts.length === 1) return `${subject} ${verb} ${dollars(totalKey)}, which is ${SAID[parts[0]]}.`;
    return `${subject} ${verb} ${dollars(totalKey)}: ${parts.map((key) => `${SAID[key]} of ${dollars(key)}`).join(' plus ')}.`;
  };
  const qualified = value('qualifiedDividends') > 0;
  const steps = [];

  steps.push(sumStep('Total income', 'is', 'totalIncome', INCOME));
  if (qualified) {
    check(value('qualifiedDividends') <= value('ordinaryDividends'), 'qualified dividends above ordinary dividends');
    // A step never starts with an amount: the model then writes the amount out in words (v2, e01).
    steps.push(`Of the ordinary dividends, ${dollars('qualifiedDividends')} are qualified dividends.`);
  }
  check(value('agi') === value('totalIncome'), 'adjusted gross income');
  steps.push(`Adjusted gross income is ${dollars('agi')}, the same as total income.`);
  steps.push(sumStep('Total deductions', 'are', 'totalDeductions', DEDUCTIONS));
  if (value('agi') >= value('totalDeductions')) {
    check(value('agi') - value('totalDeductions') === value('taxableIncome'), 'taxable income');
    steps.push(`Taxable income is ${dollars('taxableIncome')}: adjusted gross income minus total deductions.`);
  } else {
    check(value('taxableIncome') === 0, 'taxable income when deductions are larger');
    steps.push(`Taxable income is ${dollars('taxableIncome')}, because total deductions are larger than adjusted gross income.`);
  }
  steps.push(`Tax on taxable income is ${dollars('taxBeforeCredits')}, worked out from taxable income${qualified ? ' and qualified dividends' : ''} by the 2026 tax rules.`);
  if (value('nonrefundableChildAndDependentCredits') > 0) {
    check(value('taxBeforeCredits') - value('nonrefundableChildAndDependentCredits') === value('totalTax'), 'total tax after the credit');
    // The tax's own amount is said again, so that "tax on taxable income" is not read as taxable income (v2, e13).
    steps.push(`Total tax is ${dollars('totalTax')}: tax on taxable income of ${dollars('taxBeforeCredits')} minus the child tax credit and credit for other dependents of ${dollars('nonrefundableChildAndDependentCredits')}.`);
  } else {
    check(value('totalTax') === value('taxBeforeCredits'), 'total tax without a credit');
    steps.push(`Total tax is ${dollars('totalTax')}, the same as tax on taxable income.`);
  }
  steps.push(sumStep('Total payments', 'are', 'totalPayments', PAYMENTS));
  if (refundShown) {
    check(value('totalPayments') - value('totalTax') === value('refund'), 'refund');
    steps.push(`The refund is ${dollars('refund')}: total payments minus total tax.`);
  } else {
    check(value('totalTax') - value('totalPayments') === value('amountOwed'), 'amount owed');
    steps.push(`The amount owed is ${dollars('amountOwed')}: total tax minus total payments.`);
  }
  return { id, facts, steps };
}

/**
 * The user message the model receives: the facts that are not amounts (tax year, filing status,
 * children), then the steps, which hold every amount.
 */
export function renderSheet(sheet) {
  const about = sheet.facts.filter((fact) => fact.kind !== 'amount').map((fact) => `${fact.label}: ${fact.value}`);
  const steps = sheet.steps.map((step) => `- ${step}`);
  return [...about, '', 'Steps:', ...steps].join('\n');
}
