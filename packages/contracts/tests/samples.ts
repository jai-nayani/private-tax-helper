// Synthetic samples of each root type. `pnpm typecheck` compiles this file, so the generated
// types must accept the samples and reject the @ts-expect-error lines; contracts.test.mjs checks
// that the same samples pass the schema. The amounts are zeros: these are shapes, not answers.
import type { Amounts, EngineOutput, TaxInput } from '../src/types.ts';

export const sampleTaxInput: TaxInput = {
  schemaVersion: 1,
  taxYear: 2026,
  filingStatus: 'marriedFilingJointly',
  primary: { age65OrOlder: true, blind: false, claimedOnAnotherReturn: false, hasValidSsn: true, seniorDeductionEligible: true },
  spouse: { age65OrOlder: false, blind: false, claimedOnAnotherReturn: false, hasValidSsn: true },
  dependents: { childTaxCreditChildren: 1, otherDependents: 0 },
  w2s: [{
    id: 'w2-sample', owner: 'spouse', employerName: 'Example Employer (synthetic)',
    box1Wages: 100, box2FederalWithheld: 0, box3SsWages: 100, box4SsWithheld: 6, box5MedicareWages: 100, box6MedicareWithheld: 1,
    box12: [{ code: 'D', amount: 5 }],
    box13: { statutoryEmployee: false, retirementPlan: true, thirdPartySickPay: false },
    box14b: ['000'],
    provenance: { source: 'typed', fields: { box1Wages: { confirmedByUser: true } } },
  }],
  f1099Int: [{ id: 'int-sample', owner: 'joint', box1Interest: 1 }],
  f1099Div: [{ id: 'div-sample', owner: 'primary', box1aOrdinary: 2, box1bQualified: 1 }],
  screening: {
    nonresidentAlien: false, youngFilerOrStudent: false, selfEmployment: false, soldAssets: false,
    unemploymentOrStateRefund: false, socialSecurityBenefits: false, retirementDistributions: false,
    marketplaceCoverage: false, healthSavingsAccount: false, rentalPartnershipTrustIncome: false,
    foreignIncomeOrAccounts: false, householdEmployees: false, alimony: false, gamblingWinnings: false,
    otherIncome: false, railroadRetirementTax: false, cleanVehicle: false, creditRecapture: false,
    unreportedTips: false, contractorPayForEmployment: false, reportingChildIncome: false,
    publicBenefitNotConfirmed: false, form2439: false, excessContributions: false,
    nondividendBasisUsedUp: false, wantsToItemize: true, estimatedPayments: false, educationExpenses: false,
    childCareExpenses: false, retirementContributions: false, studentLoanInterest: false,
    charitableGifts: false, vehicleLoanInterest: false, educatorExpenses: false, armedForcesMoving: false,
    reservistArtistOfficialExpenses: false, adoption: false, elderlyOrDisabledCredit: false,
    priorYearMinimumTax: false, businessCreditCarryforward: false, mortgageCreditCertificate: false,
    taxCreditBonds: false, energyCreditCarryforward: false, chargingStationOrVehicleCarryforward: false,
    extensionPayment: false, offHighwayFuel: false, repaidIncome: false, dcHomebuyerCredit: false,
    savingsBondEducation: false, savingsBondInterestPreviouslyReported: false,
    interestBelongsToSomeoneElse: false
  },
};

export const sampleAmounts: Amounts = {
  wages: 0, taxableInterest: 0, taxExemptInterest: 0, ordinaryDividends: 0, qualifiedDividends: 0,
  capitalGainDistributions: 0, totalIncome: 0, adjustments: 0, agi: 0, standardDeduction: 0, tipsDeduction: 0,
  overtimeDeduction: 0, seniorDeduction: 0, totalDeductions: 0, taxableIncome: 0, taxBeforeCredits: 0,
  nonrefundableChildAndDependentCredits: 0, totalTax: 0, withholdingW2: 0, withholding1099: 0,
  additionalChildTaxCredit: 0, totalPayments: 0, refund: 0, amountOwed: 0,
};

const engine = {
  upstreamCommit: '31e040b58d57c68d17309f8c1942969d2dae93b4',
  rulesSha256: '1ae41fec91bc2e510673e741f0d60f02228ae7a7c91e675f8e0d4896ebc70ad0',
  upstreamRulesSha256: '6a4114c0bc94b9d4888cadff3cc999e7cc56d16ad2c3018948a079c12ecf1ea0',
  patches: ['P-01'],
  appVersion: '0.0.0',
};

export const sampleOkOutput: EngineOutput = {
  schemaVersion: 1, status: 'ok', refusals: [], missing: [], assumedZero: ['pensions'],
  notices: [{ code: 'EIC-NOT-CALCULATED', class: 'conservative', where: '/', what: 'Earned income credit', why: 'Not calculated in this version.' }],
  amounts: sampleAmounts, engine,
};

export const sampleRefusedOutput: EngineOutput = {
  schemaVersion: 1, status: 'refused', notices: [], missing: [], assumedZero: [],
  refusals: [{ code: 'W2-BOX8', class: 'refuse', where: '/w2s/0/box8AllocatedTips', what: 'Allocated tips', why: 'Not supported in this version.' }],
  engine,
};

// @ts-expect-error the tax year is fixed
export const wrongYear: TaxInput = { ...sampleTaxInput, taxYear: 2025 };
// @ts-expect-error amounts are numbers of cents, never strings
export const stringMoney: Amounts = { ...sampleAmounts, wages: '100' };
// @ts-expect-error a W-2 belongs to the primary filer or the spouse, not jointly
export const jointW2: TaxInput = { ...sampleTaxInput, w2s: [{ ...sampleTaxInput.w2s[0]!, owner: 'joint' }] };
// @ts-expect-error a status the contract does not know
export const unknownStatus: EngineOutput = { ...sampleOkOutput, status: 'done' };
