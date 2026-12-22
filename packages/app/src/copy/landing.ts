// T-APP-01: the landing page's words, in one place, so the scope checks (T-SCOPE-08) and the
// plain-language review (T-APP-09) change them here. What v1 covers comes from SCOPE.md
// section 2 and D-44, D-45 and D-46, at the headline level only: the detailed rows wait on
// T-SCOPE-01. The IRS sentence and "This app sends nothing" are D-64's. T-MOB-04: on the
// iPhone, iOS's App Privacy Report replaces D-64's private-window advice (D-120 h); the steps
// to it are Apple's (support.apple.com/en-us/102188). The page promises only what this version does
// (D-134 i): what waits for a later card is under "Returns it cannot check".
import type { NotBuiltYet } from '../about.ts';

export const PROMISE = 'Estimate your 2026 federal income tax, and compare it with your return.';

export const HOW = [
  'Add your Forms W-2, 1099-INT and 1099-DIV, and answer a few questions about your household.',
  'The app works out your refund or the amount you owe, here on this device. This version does not yet show how it got each number.',
] as const;

export const PRIVACY_HEADING = 'Your information stays on this device';
export const PRIVACY = [
  'This app sends nothing. Your documents and answers stay on this device, and the app does not keep them: they are gone once the app is closed. There is no account and no sign-in.',
  'You can check this yourself. On your iPhone, open Settings, tap Privacy & Security, then App Privacy Report, and turn it on. Use the app, then look under App Network Activity: it lists the internet domains each app has contacted in the past 7 days. It should list none for this app.',
] as const;

export const COVERS_HEADING = 'What it covers';
export const COVERS = [
  'Tax year 2026, federal income tax only. State taxes are not included.',
  'Wages on Form W-2, interest on Form 1099-INT, and dividends on Form 1099-DIV.',
  'Filing single, or married filing jointly.',
  'The standard deduction, with the extra amounts for age 65 or older and for blindness, and the 2026 deduction for seniors.',
  'Federal income tax withheld, and the refund or amount owed.',
] as const;

/** One line for each thing notBuiltYet stops: the card that builds one takes it out of the type, and then out of here. */
const NOT_YET: Readonly<Record<NotBuiltYet, string>> = {
  headOfHousehold: 'Head of household, for now.',
  dependents: 'Returns with children or other dependents, for now.',
};

export const CANNOT_HEADING = 'Returns it cannot check';
export const CANNOT_INTRO = 'If one of these applies to you, the app tells you, and shows no result.';
export const CANNOT = [
  'Married filing separately, or qualifying surviving spouse.',
  NOT_YET.headOfHousehold,
  NOT_YET.dependents,
  'Self-employment or gig income; sales of stocks, funds or crypto; rental, business, partnership or trust income.',
  'Retirement distributions, Social Security benefits, or unemployment benefits.',
  'Marketplace health insurance (Form 1095-A), or a health savings account.',
  'Tips or overtime reported on a 2026 Form W-2 (box 12 codes TP and TT), for now.',
  'Higher incomes, where the extra Medicare tax or the investment income tax can apply.',
] as const;

export const NOT_CALCULATED_HEADING = 'What it does not calculate';
export const NOT_CALCULATED = [
  'The earned income credit, itemized deductions, education and child care credits, and some other deductions and credits.',
  'When one of these might apply to you, the app names it, and shows the result as the most you could owe or the least you could get back.',
] as const;

export const LIMITS = [
  'It does not file your return, and it is not tax advice.',
  'Built on public-domain code published by the IRS; not reviewed or endorsed by the IRS.',
] as const;

export const START = 'Start';
