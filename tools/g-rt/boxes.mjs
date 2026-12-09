// T-MOB-05b (D-120 e): the boxes the model is asked for on each form, with the captions the
// synthetic documents print. Each caption is copied from tools/documents/layouts.mjs, where the
// generator prints it (tools/g-rt/tests/boxes.test.mjs checks every caption against that file), and a caption
// that is printed on two lines has its line break replaced by a space. Names and checkboxes are
// not asked (D-120 e). Synthetic forms only. Not reviewed or endorsed by the IRS.
//
// `field` is the TaxInput field the box holds (the manifest of tests/documents/dev uses the same
// names). `pairs` marks the W-2 box 12: a list of code and amount pairs, not one amount.

export const READ_BOXES = Object.freeze({
  'W-2': Object.freeze([
    { key: 'box1', field: 'box1Wages', caption: '1 Wages, tips, other compensation' },
    { key: 'box2', field: 'box2FederalWithheld', caption: '2 Federal income tax withheld' },
    { key: 'box3', field: 'box3SsWages', caption: '3 Social security wages' },
    { key: 'box4', field: 'box4SsWithheld', caption: '4 Social security tax withheld' },
    { key: 'box5', field: 'box5MedicareWages', caption: '5 Medicare wages and tips' },
    { key: 'box6', field: 'box6MedicareWithheld', caption: '6 Medicare tax withheld' },
    { key: 'box10', field: 'box10DependentCare', caption: 'Box 10 Dependent care benefits' },
    { key: 'box11', field: 'box11Nonqualified', caption: 'Box 11 Nonqualified plans' },
    { key: 'box12', field: 'box12', caption: 'Box 12 Code', pairs: true },
  ]),
  '1099-INT': Object.freeze([
    { key: 'box1', field: 'box1Interest', caption: '1 Interest income' },
    { key: 'box3', field: 'box3TreasuryInterest', caption: '3 Interest on U.S. Savings Bonds and Treasury obligations' },
    { key: 'box4', field: 'box4FederalWithheld', caption: '4 Federal income tax withheld' },
    { key: 'box8', field: 'box8TaxExemptInterest', caption: '8 Tax-exempt interest' },
  ]),
  '1099-DIV': Object.freeze([
    { key: 'box1a', field: 'box1aOrdinary', caption: '1a Total ordinary dividends' },
    { key: 'box1b', field: 'box1bQualified', caption: '1b Qualified dividends' },
    { key: 'box2a', field: 'box2aCapGainDistributions', caption: '2a Total capital gain distributions' },
    { key: 'box4', field: 'box4FederalWithheld', caption: '4 Federal income tax withheld' },
    { key: 'box5', field: 'box5Section199A', caption: '5 Section 199A dividends' },
    { key: 'box7', field: 'box7ForeignTax', caption: '7 Foreign tax paid' },
    { key: 'box12', field: 'box12ExemptInterestDividends', caption: '12 Exempt-interest dividends' },
  ]),
});
