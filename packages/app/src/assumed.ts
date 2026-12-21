// T-APP-06 (D-134): EngineOutput.assumedZero in plain words, for "What we assumed you do not have"
// (SCOPE.md section 8). The engine names fact paths; each belongs to one line here, and
// tests/assumed.test.mjs fails when the engine assumes something this list does not name. `named` are
// the codes of the notices that say the user has the item: it is then under "not calculated"
// instead, because nothing was assumed about it.
interface Assumption {
  readonly text: string;
  readonly paths: readonly string[];
  readonly named?: readonly string[];
}

export const ASSUMPTIONS: readonly Assumption[] = [
  {
    text: 'Self-employment income',
    paths: ['/selfEmploymentSources', '/selfEmploymentHealthInsuranceContributions', '/selfEmploymentRetirementPlanContributions', '/wantsDerivedQBIDeduction'],
  },
  {
    text: 'Sales of stocks, funds, crypto or other assets, or capital gain distributions',
    paths: ['/longTermCapitalGainsIncome', '/longTermCapitalLoss', '/shortTermCapitalGainsIncome', '/shortTermCapitalLoss'],
  },
  { text: 'Money from a pension, annuity, IRA or retirement plan', paths: ['/pensions', '/preTaxRetirementAccountIncome'] },
  { text: 'Social Security benefits', paths: ['/socialSecuritySources'] },
  { text: 'Unemployment compensation', paths: ['/unemploymentIncome'] },
  {
    text: 'Rental, royalty, partnership, S corporation, estate or trust income',
    paths: ['/rentalIncome', '/royaltyIncome', '/nonRentalRoyaltyScheduleEIncome', '/sCorpNonPassiveIncome', '/sCorpPassiveIncome'],
  },
  { text: 'Any other income that is not on your forms', paths: ['/nonSpecificOtherIncome'] },
  { text: 'Qualified tips or overtime on a W-2', paths: ['/jobs/*/qualifiedTipIncome', '/jobs/*/overtimeCompensationTotal'] },
  { text: 'Alimony payments', paths: ['/alimonyPaid'] },
  { text: 'Health savings account contributions', paths: ['/hsaContributionAmount'] },
  { text: 'A separate return as a married person', paths: ['/isMFSLivedTogether'] },
  { text: 'Estimated tax payments', paths: ['/totalEstimatedTaxesPaid'], named: ['H-18'] },
  {
    text: 'Costs to itemize, such as medical costs, state and local taxes, or mortgage interest',
    paths: [
      '/cashCharitableContributions', '/nonCashCharitableContributions', '/casualtyLossesTotal', '/medicalAndDentalExpenses', '/otherDeductionsTotal',
      '/qualifiedMortgageInsurancePremiums', '/qualifiedMortgageInterestAndInvestmentInterestExpenses', '/stateAndLocalTaxPayments',
    ],
    named: ['H-16'],
  },
  { text: 'Charitable gifts', paths: ['/nonItemizerCharitableContributionDeductionAmount'], named: ['H-19E'] },
  { text: 'Education expenses', paths: ['/aotcQualifiedEducationExpenses', '/llcQualifiedEducationExpenses', '/qualifyingStudents'], named: ['H-19A'] },
  { text: 'Child care or dependent care expenses', paths: ['/cdccQualifyingExpenses', '/cdccQualifyingPersons'], named: ['H-19B'] },
  { text: 'Traditional IRA contributions', paths: ['/deductionForTraditionalIRAContribution'], named: ['H-19C'] },
  { text: "The saver's credit", paths: ['/retirementSavingsContributionsTaxCreditAmount'], named: ['H-19C', 'H-19C-CODES'] },
  { text: 'Student loan interest', paths: ['/studentLoanInterestAmount'], named: ['H-19D'] },
  { text: 'Interest on a personal vehicle loan', paths: ['/personalVehicleLoanInterestAmount'], named: ['H-19F'] },
  { text: 'Educator expenses', paths: ['/educatorExpenses'], named: ['B-01'] },
  { text: 'A military move', paths: ['/movingExpensesForArmedServicesMembers'], named: ['B-02', 'B-02-CODEP'] },
  { text: 'Work expenses as a reservist, performing artist or fee-basis official', paths: ['/businessCreditsForEligible'], named: ['B-03'] },
  { text: 'Adoption expenses', paths: ['/adoptionEligibleChildren', '/estimatedTotalQualifiedAdoptionExpenses'], named: ['B-04'] },
  { text: 'The credit for the elderly or the disabled', paths: ['/elderlyAndDisabledTaxCreditAmount'], named: ['B-05'] },
  { text: 'A credit for prior-year minimum tax', paths: ['/alternativeMinimumTaxCreditAmount'], named: ['B-06'] },
  { text: 'A general business credit', paths: ['/schedule3Line6a'], named: ['B-07'] },
  { text: 'A mortgage credit certificate', paths: ['/tentativeSchedule3Line6g'], named: ['B-08'] },
  { text: 'An early withdrawal penalty', paths: ['/penaltyForEarlySavingsWithdrawal'], named: ['INT-2'] },
  { text: 'Foreign tax paid', paths: ['/schedule3Line1'], named: ['INT-6', 'DIV-7'] },
  { text: 'Section 199A dividends', paths: ['/qBIDeductionOverrideAmount'], named: ['DIV-5'] },
];

/** The lines to show. A path no line names is an error: an assumption is never left out silently. */
export function assumedText(assumedZero: readonly string[], noticeCodes: readonly string[]): readonly string[] {
  const unknown = assumedZero.filter((path) => !ASSUMPTIONS.some(({ paths }) => paths.includes(path)));
  if (unknown.length > 0) throw new Error(`no words for what the engine assumed: ${unknown.join(', ')}`);
  return ASSUMPTIONS
    .filter(({ paths, named = [] }) => paths.some((path) => assumedZero.includes(path)) && !named.some((code) => noticeCodes.includes(code)))
    .map(({ text }) => text);
}
