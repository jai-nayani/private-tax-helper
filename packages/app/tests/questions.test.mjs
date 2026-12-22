// T-APP-02 (D-134): the screening questions and the refusals they settle. Every question of the
// contract is asked once, and every item that rules a return out has its own sentences.
import { describe, expect, it } from 'vitest';
import scopeRules from '../../engine/scope-rules.json' with { type: 'json' };
import { SCREENING_KEYS } from '../src/contracts.ts';
import { GROUP_TITLE, QUESTION } from '../src/copy/questions.ts';
import { NOTHING_SAID } from '../src/about.ts';
import { NO_DEPENDENTS_SAID } from '../src/dependents.ts';
import { GROUPS, NO_ANSWERS, screeningOf, tickItem, tickNone, unanswered } from '../src/questions.ts';
import { refusedAnswers, refusedByAnswers, refusedStatus } from '../src/refusals.ts';
import { answered } from './households.mjs';

const keys = GROUPS.flatMap((group) => group.keys);
const REFUSED = [
  'selfEmployment', 'contractorPayForEmployment', 'unreportedTips', 'railroadRetirementTax', 'householdEmployees', 'soldAssets', 'retirementDistributions',
  'socialSecurityBenefits', 'unemploymentOrStateRefund', 'rentalPartnershipTrustIncome', 'foreignIncomeOrAccounts', 'alimony', 'gamblingWinnings', 'form2439',
  'reportingChildIncome', 'otherIncome', 'nonresidentAlien', 'marketplaceCoverage', 'healthSavingsAccount', 'excessContributions', 'cleanVehicle', 'creditRecapture',
];

describe('the questions', () => {
  it('ask every key of the contract once, each in its own words', () => {
    expect([...keys].sort()).toEqual([...SCREENING_KEYS].sort());
    expect(Object.keys(QUESTION).sort()).toEqual([...SCREENING_KEYS].sort());
    expect(new Set(Object.values(QUESTION)).size).toBe(SCREENING_KEYS.length);
    expect(Object.keys(GROUP_TITLE).sort()).toEqual(GROUPS.map((group) => group.id).sort());
  });

  it('are unanswered until something in the group is ticked: nothing is taken as "no"', () => {
    expect(unanswered(NO_ANSWERS)).toEqual(GROUPS.map((group) => group.id));
    expect(screeningOf(NO_ANSWERS)).toBeNull();
    const all = answered();
    for (const { id } of GROUPS) expect(screeningOf(tickNone(all, id, false))).toBeNull();
    expect(screeningOf(all)).toEqual(Object.fromEntries(SCREENING_KEYS.map((key) => [key, false])));
  });

  it('give exactly the ticked items as true', () => {
    for (const key of SCREENING_KEYS) {
      const screening = screeningOf(tickItem(answered(), key, true));
      expect(Object.entries(screening).filter(([, value]) => value).map(([name]) => name)).toEqual([key]);
    }
  });

  it('never hold an item and "None of these" of one group together', () => {
    for (const { id, keys: [first, second] } of GROUPS) {
      const ticked = tickItem(tickItem(answered(), first, true), second, true);
      expect(ticked.none).not.toContain(id);
      expect(tickNone(ticked, id, true)).toEqual({ ticked: [], none: expect.arrayContaining([id]) });
      // Unticking the last item leaves the group unanswered again.
      expect(unanswered(tickItem(tickItem(ticked, first, false), second, false))).toEqual([id]);
    }
  });
});

describe('the refusals the answers settle', () => {
  it('are the rules that refuse on an answer alone, each with its own two sentences', () => {
    expect(keys.filter((key) => refusedAnswers(answered(key)).length > 0).sort()).toEqual([...REFUSED].sort());
    const items = REFUSED.flatMap((key) => refusedAnswers(answered(key)));
    expect(items).toHaveLength(REFUSED.length);
    expect(new Set(items.map((item) => item.what)).size).toBe(REFUSED.length);
    for (const { what, why } of items) {
      expect(what).toMatch(/^[A-Z].*\.$/);
      expect(why).toMatch(/^[A-Z].*\.$/);
    }
  });

  it('leave a rule that also looks at an amount to the scope guard', () => {
    const computed = scopeRules.rules.filter((rule) => rule.class === 'refuse' && rule.detect?.screening && rule.detect.computed).map((rule) => rule.detect.screening);
    expect(computed.sort()).toEqual(['nondividendBasisUsedUp', 'publicBenefitNotConfirmed', 'youngFilerOrStudent']);
    expect(refusedAnswers(answered(...computed))).toEqual([]);
  });

  it('include the filing statuses not covered (D-44)', () => {
    const refused = (filingStatus) => refusedStatus({ ...NOTHING_SAID, filingStatus }).map((item) => item.what);
    expect(refused('marriedFilingSeparately')).toEqual(['Married filing separately.']);
    expect(refused('qualifiedSurvivingSpouse')).toEqual(['Qualifying surviving spouse.']);
    for (const status of [null, 'single', 'marriedFilingJointly', 'headOfHousehold']) expect(refused(status)).toEqual([]);
    expect(refusedByAnswers(answered('alimony'), { ...NOTHING_SAID, filingStatus: 'marriedFilingSeparately' }, NO_DEPENDENTS_SAID)).toHaveLength(2);
  });
});
