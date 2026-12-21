// T-APP-03 (D-134): what "About you" asks and what it makes of the answers.
import { describe, expect, it } from 'vitest';
import { filerOf, isJoint, notBuiltYet, NOTHING_SAID, ownerOf, ownersFor, people, unansweredAbout } from '../src/about.ts';

const w2 = { id: 'a-w2', documentId: 'a', page: 1, form: 'W-2', values: { id: 'a-w2' } };
const int = { id: 'b-int', documentId: 'b', page: 1, form: '1099-INT', values: { id: 'b-int' } };
const filer = { age65OrOlder: false, blind: false, claimedOnAnotherReturn: false, hasValidSsn: true };
const said = (change) => ({ ...NOTHING_SAID, filingStatus: 'single', primary: filer, dependents: false, ...change });

describe('about you', () => {
  it('has no default: every question is unanswered at the start, in the order of the screen', () => {
    expect(unansweredAbout(NOTHING_SAID, [w2])).toEqual([
      'filingStatus', 'primary/age65OrOlder', 'primary/blind', 'primary/claimedOnAnotherReturn', 'primary/hasValidSsn', 'dependents',
    ]);
    expect(unansweredAbout(said(), [w2, int])).toEqual([]);
  });

  it('asks about the spouse, and whose each form is, on a joint return only', () => {
    const joint = said({ filingStatus: 'marriedFilingJointly' });
    expect([isJoint(said()), people(said()), isJoint(joint), people(joint)]).toEqual([false, ['primary'], true, ['primary', 'spouse']]);
    expect(unansweredAbout(joint, [w2, int])).toEqual([
      'spouse/age65OrOlder', 'spouse/blind', 'spouse/claimedOnAnotherReturn', 'spouse/hasValidSsn', 'owner/a-w2', 'owner/b-int',
    ]);
    expect(unansweredAbout({ ...joint, spouse: filer, owners: { 'a-w2': 'spouse', 'b-int': 'joint' } }, [w2, int])).toEqual([]);
  });

  it('never makes a W-2 joint, and gives every form to the filer when the return is not joint', () => {
    expect([ownersFor(w2), ownersFor(int)]).toEqual([['primary', 'spouse'], ['primary', 'spouse', 'joint']]);
    const owners = { 'a-w2': 'joint', 'b-int': 'spouse' };
    expect(ownerOf(said({ filingStatus: 'marriedFilingJointly', owners }), w2)).toBeNull();
    expect(ownerOf(said({ filingStatus: 'marriedFilingJointly', owners }), int)).toBe('spouse');
    expect(ownerOf(said({ owners }), int)).toBe('primary');
  });

  it('works out the senior deduction\'s conditions from age, number and filing status (Schedule 1-A Part V)', () => {
    const senior = (change, status = 'single') => filerOf(said({ filingStatus: status, primary: { ...filer, age65OrOlder: true, ...change } }), 'primary');
    expect(filerOf(said(), 'primary')).toEqual(filer);
    expect(senior({}).seniorDeductionEligible).toBe(true);
    expect(senior({}, 'marriedFilingJointly').seniorDeductionEligible).toBe(true);
    expect(senior({ hasValidSsn: false }).seniorDeductionEligible).toBe(false);
    expect(senior({}, 'marriedFilingSeparately').seniorDeductionEligible).toBe(false);
    expect(() => filerOf(NOTHING_SAID, 'primary')).toThrow('not answered');
  });

  it('names what needs a checklist this app does not have yet', () => {
    expect(notBuiltYet(said())).toEqual([]);
    expect(notBuiltYet(said({ filingStatus: 'headOfHousehold', dependents: true }))).toEqual(['headOfHousehold', 'dependents']);
  });
});
