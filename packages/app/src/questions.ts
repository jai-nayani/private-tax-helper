// T-APP-02 (D-134): the screening questions (TaxInput.screening, D-112). Each group is a tick list
// that ends in "None of these", so every answer is the user's: a group with nothing ticked is
// unanswered, never "no". Pure: no screen, no Worker. The words are in copy/questions.ts.
import type { Screening } from './contracts.ts';

export type ScreeningKey = keyof Screening;
export type GroupId = 'work' | 'income' | 'you' | 'homeAndHealth' | 'payments' | 'costs' | 'credits' | 'interest';

/** Every key of the contract, once. The first four groups hold what the app cannot work out; the others what it leaves out or needs to ask more about. */
export const GROUPS: readonly { readonly id: GroupId; readonly keys: readonly ScreeningKey[] }[] = [
  { id: 'work', keys: ['selfEmployment', 'contractorPayForEmployment', 'unreportedTips', 'railroadRetirementTax', 'householdEmployees'] },
  {
    id: 'income',
    keys: [
      'soldAssets', 'retirementDistributions', 'socialSecurityBenefits', 'unemploymentOrStateRefund', 'rentalPartnershipTrustIncome', 'foreignIncomeOrAccounts',
      'alimony', 'gamblingWinnings', 'form2439', 'reportingChildIncome', 'otherIncome',
    ],
  },
  { id: 'you', keys: ['nonresidentAlien', 'publicBenefitNotConfirmed', 'youngFilerOrStudent'] },
  { id: 'homeAndHealth', keys: ['marketplaceCoverage', 'healthSavingsAccount', 'excessContributions', 'cleanVehicle', 'creditRecapture'] },
  { id: 'payments', keys: ['estimatedPayments', 'extensionPayment'] },
  {
    id: 'costs',
    keys: [
      'wantsToItemize', 'charitableGifts', 'educationExpenses', 'studentLoanInterest', 'childCareExpenses', 'retirementContributions', 'vehicleLoanInterest',
      'adoption', 'educatorExpenses', 'armedForcesMoving', 'reservistArtistOfficialExpenses', 'offHighwayFuel', 'repaidIncome',
    ],
  },
  {
    id: 'credits',
    keys: [
      'elderlyOrDisabledCredit', 'priorYearMinimumTax', 'businessCreditCarryforward', 'mortgageCreditCertificate', 'taxCreditBonds', 'energyCreditCarryforward',
      'chargingStationOrVehicleCarryforward', 'dcHomebuyerCredit',
    ],
  },
  { id: 'interest', keys: ['nondividendBasisUsedUp', 'savingsBondEducation', 'savingsBondInterestPreviouslyReported', 'interestBelongsToSomeoneElse'] },
];

export interface QuestionAnswers {
  readonly ticked: readonly ScreeningKey[];
  /** The groups whose "None of these" is ticked. */
  readonly none: readonly GroupId[];
}

export const NO_ANSWERS: QuestionAnswers = { ticked: [], none: [] };

function groupOf(key: ScreeningKey): GroupId {
  const group = GROUPS.find((each) => each.keys.includes(key));
  if (group === undefined) throw new Error(`no group for ${key}`);
  return group.id;
}

/** Ticking an item takes back its group's "None of these". */
export function tickItem(answers: QuestionAnswers, key: ScreeningKey, ticked: boolean): QuestionAnswers {
  const others = answers.ticked.filter((each) => each !== key);
  if (!ticked) return { ...answers, ticked: others };
  const group = groupOf(key);
  return { ticked: [...others, key], none: answers.none.filter((each) => each !== group) };
}

/** Ticking "None of these" takes back every item of its group. */
export function tickNone(answers: QuestionAnswers, id: GroupId, ticked: boolean): QuestionAnswers {
  const others = answers.none.filter((each) => each !== id);
  if (!ticked) return { ...answers, none: others };
  return { ticked: answers.ticked.filter((key) => groupOf(key) !== id), none: [...others, id] };
}

/** The groups with neither an item nor "None of these" ticked, in the order of the screen. */
export function unanswered(answers: QuestionAnswers): readonly GroupId[] {
  return GROUPS.filter(({ id, keys }) => !answers.none.includes(id) && !keys.some((key) => answers.ticked.includes(key))).map(({ id }) => id);
}

/** The contract's answers, or null while a group is unanswered. */
export function screeningOf(answers: QuestionAnswers): Screening | null {
  if (unanswered(answers).length > 0) return null;
  return Object.fromEntries(GROUPS.flatMap(({ keys }) => keys).map((key) => [key, answers.ticked.includes(key)])) as unknown as Screening;
}
