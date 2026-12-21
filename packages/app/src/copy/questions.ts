// T-APP-02 (D-134): the words of the screening questions and of the "not covered" screen, in one
// place for the owner's approval (T-SCOPE-06) and the plain-language review (T-APP-09). Each
// sentence follows the verifier's question for the same key (docs/RESEARCH/SCOPE_2026_CHECKED.md,
// the row ids are in the contract's description of the key).
import type { GroupId, ScreeningKey } from '../questions.ts';

export const INTRO = [
  'These find out whether this app can work out your return. Answer for all of 2026. If you file a joint return, answer for both of you.',
  'In each list, tick everything that applies, or that you are not sure about. If nothing does, tick "None of these".',
] as const;
export const NONE = 'None of these';
export const CONTINUE = 'Continue';
export const ANSWER_THIS = 'Tick what applies, or "None of these".';

export const GROUP_TITLE: Readonly<Record<GroupId, string>> = {
  work: 'Work and pay',
  income: 'Other income',
  you: 'You',
  homeAndHealth: 'Health coverage, accounts, home and vehicles',
  payments: 'Tax you already paid',
  costs: 'Costs you paid',
  credits: 'Credits',
  interest: 'Investments and savings bonds',
};

export const QUESTION: Readonly<Record<ScreeningKey, string>> = {
  selfEmployment: 'I had self-employment, gig or contract income (such as on a Form 1099-NEC, 1099-K or 1099-MISC)',
  contractorPayForEmployment: 'A business paid me as a contractor for work that I believe was really employment',
  unreportedTips: 'I received cash tips that I did not tell my employer about',
  railroadRetirementTax: 'I worked for a railroad, and my W-2 shows railroad retirement (RRTA) tax',
  householdEmployees: 'I paid a household employee, someone who works in my home',

  soldAssets: 'I sold stocks, funds, crypto or other assets, including shares from a stock option',
  retirementDistributions: 'I received money from a pension, annuity, IRA or retirement plan (Form 1099-R)',
  socialSecurityBenefits: 'I received Social Security or railroad retirement benefits (Form SSA-1099 or RRB-1099)',
  unemploymentOrStateRefund: 'I received unemployment compensation, or a state or local tax refund (Form 1099-G)',
  rentalPartnershipTrustIncome: 'I had rental, royalty, partnership, S corporation, estate or trust income (such as on a Schedule K-1)',
  foreignIncomeOrAccounts: 'I had foreign income or a foreign account, or I lived abroad',
  alimony: 'I paid or received alimony',
  gamblingWinnings: 'I had gambling winnings (Form W-2G)',
  form2439: 'A mutual fund or REIT sent me a Form 2439',
  reportingChildIncome: "I am including my child's interest or dividends on my own return",
  otherIncome: 'I received other income that is not on a W-2, 1099-INT or 1099-DIV, such as cancelled debt, prizes, jury pay, a scholarship or fellowship, hobby income, or payment in crypto',

  nonresidentAlien: 'I was a nonresident or dual-status alien for any part of 2026',
  publicBenefitNotConfirmed: 'I am not a U.S. citizen, a U.S. national or a qualified alien (such as a lawful permanent resident), or my spouse on a joint return is not',
  youngFilerOrStudent: 'At the end of 2026 I was under 19, or a full-time student under 24',

  marketplaceCoverage: 'I, or anyone on my return, had health coverage from the Marketplace (Form 1095-A)',
  healthSavingsAccount: 'I had health savings account or medical savings account activity (such as on a Form 1099-SA or 5498-SA)',
  excessContributions: 'I put more into an IRA or a health savings account for 2026 than the yearly limit allows',
  cleanVehicle: 'I got a vehicle that runs on electricity or hydrogen, or a dealer lowered its price because of a federal credit',
  creditRecapture: 'I sold my home, or sold or stopped using something for which I took a credit in an earlier year',

  estimatedPayments: "I made estimated tax payments for 2026, or applied last year's refund to 2026",
  extensionPayment: 'I paid money with a request for more time to file for 2026 (Form 4868)',

  wantsToItemize: 'I want to itemize deductions',
  charitableGifts: 'I gave to charity',
  educationExpenses: 'I paid education expenses, for the American opportunity or lifetime learning credit',
  studentLoanInterest: 'I paid student loan interest',
  childCareExpenses: 'I paid for child care or dependent care',
  retirementContributions: 'I put money into a traditional IRA, or into a retirement plan',
  vehicleLoanInterest: 'I paid interest on a loan for a new personal vehicle',
  adoption: 'I adopted a child or paid adoption costs, or I carry an adoption credit forward',
  educatorExpenses: 'I paid for classroom supplies or equipment as a teacher, instructor, counselor, principal or aide in a school',
  armedForcesMoving: 'I moved under a military order or an intelligence community assignment, and paid part of the cost',
  reservistArtistOfficialExpenses: 'I paid my own work expenses as a military reservist, a performing artist, a fee-basis state or local government official, or an employee with a disability',
  offHighwayFuel: 'I used fuel off the highway for business or farming',
  repaidIncome: 'I repaid income that I reported in an earlier year',

  elderlyOrDisabledCredit: 'I am retired on permanent and total disability, or 65 or older with a low income',
  priorYearMinimumTax: 'I paid alternative minimum tax for an earlier year, or carry a minimum tax credit forward',
  businessCreditCarryforward: 'I carry a business tax credit forward from an earlier year',
  mortgageCreditCertificate: 'I hold a mortgage credit certificate from a state or local government',
  taxCreditBonds: 'I own tax credit bonds, such as clean renewable energy or Build America bonds',
  energyCreditCarryforward: 'I carry forward an unused home solar, wind, geothermal or battery credit',
  chargingStationOrVehicleCarryforward: 'I installed a home charging or fueling station for a vehicle, or have an unused electric vehicle credit from an earlier year',
  dcHomebuyerCredit: 'I carry forward a District of Columbia first-time homebuyer credit',

  nondividendBasisUsedUp: 'A 1099-DIV shows nondividend distributions (box 3) that may be more than the cost basis I have left',
  savingsBondEducation: 'I cashed savings bonds and paid college or other qualified higher education costs',
  savingsBondInterestPreviouslyReported: 'I reported savings bond interest on an earlier return, or I report it each year',
  interestBelongsToSomeoneElse: 'Some of the interest belongs to someone else, such as a co-owner who paid for the bond',
};

export const NOT_COVERED_HEADING = 'This app cannot check your return';
export const NOT_COVERED_INTRO = 'It does not handle:';
export const NO_NUMBER = 'No amount is shown, because it could be wrong.';
export const INSTEAD = 'Tax software that covers these items, or a tax preparer, can work out this return.';
export const NOTHING_REFUSED = 'Nothing you answered so far rules your return out.';
export const CHANGE_ANSWERS = 'Change my answers';
export const TO_QUESTIONS = 'Go to the questions';
