// T-APP-04 (D-135): the dependents checklist against the verifier's own file, and every way through it.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { NOTHING_SAID } from '../src/about.ts';
import { outcomeText, REFUSED, wordsOf } from '../src/copy/dependents.ts';
import { addPerson, answerPerson, checklist, CHECKLIST, countsOf, NO_DEPENDENTS_SAID, removePerson, walk } from '../src/dependents.ts';
import { refusedByAnswers } from '../src/refusals.ts';
import { answered, CHILD, RELATIVE } from './households.mjs';

const research = join(dirname(fileURLToPath(import.meta.url)), '../../../docs/RESEARCH');
const rows = new Map(readFileSync(join(research, 'DEPENDENTS_2026.md'), 'utf8').split('\n')
  .filter((line) => /^\| D[CR]-\d\d \|/.test(line))
  .map((line) => line.split('|').map((cell) => cell.trim()).slice(1, -1))
  .map(([id, ...cells]) => [id, cells]));

const filer = (change) => ({ age65OrOlder: false, blind: false, claimedOnAnotherReturn: false, hasValidSsn: true, ...change });
const single = (change) => ({ ...NOTHING_SAID, filingStatus: 'single', primary: filer(change), dependents: true });
const joint = (primary, spouse) => ({ ...single(primary), filingStatus: 'marriedFilingJointly', spouse: filer(spouse) });
const said = (change) => ({ ...NO_DEPENDENTS_SAID, denied: false, ...change });
const person = (answers, id = 1) => ({ id, answers });
const FILERS = ['DC-25', 'DC-26', 'DC-28'];

/** Every way through the checklist for these filers: the answers given, and what they lead to. */
function ways(about, dependents, answers = {}) {
  const { asked, outcome } = walk(about, dependents, person(answers));
  if (outcome !== null) return [{ answers, asked, outcome }];
  const id = asked.at(-1);
  return Object.keys(CHECKLIST[id]).flatMap((answer) => ways(about, dependents, { ...answers, [id]: answer }));
}

describe('the checklist and the verifier\'s table (DEPENDENTS_2026.md)', () => {
  const leadsTo = (cell) => {
    const [, answer] = /^(Yes|No)\b/.exec(cell);
    const [, end, refusal, credit, next] = /(DOES NOT COUNT)|REFUSE (DR-\d\d)|COUNTS (CTC|ODC)|(DC-\d\d)/.exec(cell);
    return [answer.toLowerCase(), end === undefined ? refusal ?? credit ?? next : 'NONE'];
  };

  it('lead to the same place from every question, for every answer', () => {
    const ids = [...rows.keys()].filter((id) => id.startsWith('DC'));
    expect(ids).toHaveLength(28);
    expect(Object.keys(CHECKLIST).sort()).toEqual(ids.filter((id) => id !== 'DC-01'));
    for (const id of Object.keys(CHECKLIST)) {
      const [, onwards, otherwise] = rows.get(id);
      const { dhs, ...plain } = CHECKLIST[id];
      expect(dhs, id).toBe(id === 'DC-24' ? 'DR-07' : undefined);
      // DC-25 has a cell with two targets: "single" ends there, "joint" goes on to DC-26.
      if (id === 'DC-25') {
        expect(onwards).toBe('Yes, single or head of household: COUNTS CTC. Yes, joint: DC-26');
        expect(plain).toEqual({ yes: 'DC-26', no: leadsTo(otherwise)[1] });
      } else {
        expect(plain, id).toEqual(Object.fromEntries([leadsTo(onwards), leadsTo(otherwise)]));
      }
    }
    expect(rows.get('DR-07')[1]).toContain('DC-24');
  });

  it('hold the same dates, ages and amounts', () => {
    const facts = /\$[\d,]+|December \d+, \d{4}|\bage \d+|\bfive\b|\b20\d\d\b/g;
    let checked = 0;
    for (const id of Object.keys(CHECKLIST).filter((each) => !FILERS.includes(each))) {
      for (const isJoint of [false, true]) {
        const { question, hint = '' } = wordsOf(id, isJoint);
        for (const fact of `${question} ${hint}`.match(facts) ?? []) {
          expect(rows.get(id).join(' '), `${id}: ${fact}`).toContain(fact);
          checked += 1;
        }
      }
    }
    expect(checked).toBeGreaterThan(20);
    expect(readFileSync(join(research, 'THRESHOLDS_2026.md'), 'utf8')).toMatch(/TH-06[^\n]*5,300/);
  });

  it('refuse the same situations, each with its own two sentences', () => {
    // DR-08 is the scope guard's rule B-18, and DR-09 the screening questions' H-04 and H-14 (D-135).
    expect(Object.keys(REFUSED)).toEqual([...rows.keys()].filter((id) => id.startsWith('DR') && !['DR-08', 'DR-09'].includes(id)));
    expect(new Set(Object.values(REFUSED).map(({ what }) => what)).size).toBe(Object.keys(REFUSED).length);
    for (const { what, why } of Object.values(REFUSED)) for (const sentence of [what, why]) expect(sentence).toMatch(/^[A-Z].*\.$/);
  });
});

describe('every way through the checklist', () => {
  const cases = {
    'a single filer with a valid number': [single(), said()],
    'a single filer with an ITIN': [single({ hasValidSsn: false }), said({ numbers: { primary: 'number', spouse: null } })],
    'a single filer with no number': [single({ hasValidSsn: false }), said({ numbers: { primary: 'none', spouse: null } })],
    'a couple with one valid number and one ITIN': [joint({}, { hasValidSsn: false }), said({ numbers: { primary: null, spouse: 'number' } })],
    'a couple with one valid number and none': [joint({ hasValidSsn: false }, {}), said({ numbers: { primary: 'none', spouse: null } })],
    'a couple with two ITINs': [joint({ hasValidSsn: false }, { hasValidSsn: false }), said({ numbers: { primary: 'number', spouse: 'number' } })],
  };
  const kinds = (name) => new Set(ways(...cases[name]).map(({ outcome }) => outcome.kind));

  it('ends, within the sixteen questions the verifier counted, with words for where it ends', () => {
    for (const [name, [about, dependents]] of Object.entries(cases)) {
      const all = ways(about, dependents);
      expect(all.length, name).toBeGreaterThan(50);
      expect(Math.max(...all.map(({ asked }) => asked.length)), name).toBeLessThanOrEqual(16);
      for (const { asked, outcome } of all) {
        expect(new Set(asked).size).toBe(asked.length);
        expect(outcomeText(outcome)).toMatch(/^[A-Z].*\.$/);
      }
    }
  });

  it('counts a person for a credit only when the filers have the numbers it needs (DC-25, DC-26, DC-28)', () => {
    expect(kinds('a single filer with a valid number')).toEqual(new Set(['CTC', 'ODC', 'NONE', 'refused']));
    expect(kinds('a couple with one valid number and one ITIN')).toEqual(new Set(['CTC', 'ODC', 'NONE', 'refused']));
    // No filer has a valid number: no child tax credit, and no input the guard's D-101 (c) refuses.
    for (const name of ['a single filer with an ITIN', 'a couple with two ITINs']) expect(kinds(name), name).toEqual(new Set(['ODC', 'NONE', 'refused']));
    for (const name of ['a single filer with no number', 'a couple with one valid number and none']) expect(kinds(name), name).toEqual(new Set(['NONE', 'refused']));
  });

  it('counts for the child tax credit only a child under 17 with a valid number of their own, and nobody without one', () => {
    for (const { answers, outcome } of ways(...cases['a single filer with a valid number'])) {
      if (outcome.kind === 'CTC') expect(answers).toEqual(expect.objectContaining({ 'DC-02': 'yes', 'DC-03': 'yes', 'DC-09': 'no', 'DC-10': 'no', 'DC-11': 'no', 'DC-12': 'yes', 'DC-23': 'yes', 'DC-24': 'yes' }));
      if (outcome.kind === 'ODC') expect(answers['DC-27']).toBe('yes');
      if (answers['DC-12'] === 'no' || answers['DC-22'] === 'no') expect(outcome.kind).toBe('NONE');
    }
  });

  it('forgets an answer that is no longer on the way', () => {
    const child = { ...CHILD, 'DC-02': 'no' };
    expect(walk(single(), said(), person(child))).toEqual({ asked: ['DC-02', 'DC-13'], outcome: null });
    expect(walk(single(), said(), person(CHILD)).outcome).toEqual({ kind: 'CTC' });
    expect(walk(single(), said(), person(RELATIVE)).outcome).toEqual({ kind: 'ODC' });
  });
});

describe('the whole checklist', () => {
  it('asks nothing when there is nobody to claim', () => {
    const { asked, walks, unanswered } = checklist({ ...single(), dependents: false }, NO_DEPENDENTS_SAID);
    expect([asked, walks, unanswered]).toEqual([[], [], []]);
    expect(countsOf(checklist({ ...single(), dependents: false }, said({ people: [person(CHILD)] })))).toEqual({ childTaxCreditChildren: 0, otherDependents: 0 });
  });

  it('has no default answer, and is unfinished until each person is settled', () => {
    expect(checklist(single(), NO_DEPENDENTS_SAID)).toMatchObject({ asked: ['denied'], unanswered: ['denied', '1/DC-02'], refusals: [] });
    const both = joint({ hasValidSsn: false }, { hasValidSsn: false });
    expect(checklist(both, NO_DEPENDENTS_SAID)).toMatchObject({ asked: ['number/primary', 'number/spouse', 'denied'], unanswered: ['number/primary', 'number/spouse', 'denied', '1/DC-02'] });
    // The spouse is asked about on a joint return only.
    expect(checklist({ ...both, filingStatus: 'single' }, NO_DEPENDENTS_SAID).asked).toEqual(['number/primary', 'denied']);
    expect(() => countsOf(checklist(single(), said()))).toThrow('not finished');
  });

  it('counts people, and nobody twice', () => {
    const people = [person(CHILD, 1), person(RELATIVE, 2), person(CHILD, 3), person({ ...CHILD, 'DC-10': 'yes' }, 4)];
    expect(countsOf(checklist(single(), said({ people })))).toEqual({ childTaxCreditChildren: 2, otherDependents: 1 });
  });

  it('counts nobody when a filer can be claimed by someone who files (DC-01), and says so without asking about anyone', () => {
    for (const about of [single({ claimedOnAnotherReturn: true }), joint({}, { claimedOnAnotherReturn: true })]) {
      const people = [person(CHILD)];
      expect(checklist(about, said({ people }))).toMatchObject({ asked: ['claimer'], nobody: false, walks: [], unanswered: ['claimer'] });
      const claimed = checklist(about, said({ people, claimerFiles: true }));
      expect(claimed).toMatchObject({ asked: ['claimer'], nobody: true, walks: [], unanswered: [] });
      expect(countsOf(claimed)).toEqual({ childTaxCreditChildren: 0, otherDependents: 0 });
      const free = checklist(about, said({ people, claimerFiles: false }));
      expect([free.asked, countsOf(free).childTaxCreditChildren]).toEqual([['claimer', 'denied'], 1]);
    }
  });

  it('refuses each situation once, whatever else is unanswered', () => {
    const relative = (change) => ({ ...RELATIVE, ...change });
    const situations = {
      'DR-01': { ...CHILD, 'DC-09': 'yes' },
      'DR-02': relative({ 'DC-16': 'yes' }),
      'DR-03': { 'DC-02': 'yes', 'DC-03': 'no', 'DC-04': 'yes' },
      'DR-04': relative({ 'DC-17': 'no', 'DC-18': 'yes' }),
      'DR-05': relative({ 'DC-19': 'no', 'DC-20': 'yes' }),
      'DR-07': { ...CHILD, 'DC-24': 'dhs' },
    };
    for (const [id, answers] of Object.entries(situations)) {
      const dependents = said({ people: [person(answers, 1), person(answers, 2), person({}, 3)] });
      expect(checklist(single(), dependents).refusals, id).toEqual([id]);
      expect(refusedByAnswers(answered(), single(), dependents), id).toEqual([REFUSED[id]]);
      // Not for a user who has nobody to claim any more.
      expect(refusedByAnswers(answered(), { ...single(), dependents: false }, dependents), id).toEqual([]);
    }
    expect(checklist(single(), said({ denied: true })).refusals).toEqual(['DR-06']);
    expect(checklist(single({ hasValidSsn: false }), said({ numbers: { primary: 'dhs', spouse: null } })).refusals).toEqual(['DR-07']);
    // A spouse's answer from before the return stopped being joint is not looked at.
    expect(checklist(single(), said({ numbers: { primary: null, spouse: 'dhs' } })).refusals).toEqual([]);
  });

  it('adds, answers and removes a person without touching the others', () => {
    const two = answerPerson(addPerson(NO_DEPENDENTS_SAID), 2, 'DC-02', 'yes');
    expect(two.people).toEqual([person({}, 1), person({ 'DC-02': 'yes' }, 2)]);
    expect(removePerson(two, 1).people).toEqual([person({ 'DC-02': 'yes' }, 2)]);
    // A new person never gets the id of one still on the screen.
    expect(addPerson(removePerson(two, 1)).people.map(({ id }) => id)).toEqual([2, 3]);
  });
});
