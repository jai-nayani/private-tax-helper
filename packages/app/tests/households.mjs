// T-APP-06: the verifier's hand-worked returns (tests/fixtures/hand) as what a user of the app would
// have confirmed and answered. The expected amounts are the verifier's, never this app's.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GROUPS } from '../src/questions.ts';
import { INITIAL_STATE } from '../src/state.tsx';

// Paths, not URLs: happy-dom puts its own URL class in place, which node:fs does not take.
const folder = join(dirname(fileURLToPath(import.meta.url)), '../../../tests/fixtures/hand');
export const FIXTURES = readdirSync(folder).filter((name) => /^H\d+\.json$/.test(name)).sort()
  .map((name) => JSON.parse(readFileSync(join(folder, name), 'utf8')));
export const fixture = (id) => FIXTURES.find((each) => each.fixtureId === id);

/** Every question answered "None of these", with these items ticked instead. */
export function answered(...ticked) {
  return { ticked, none: GROUPS.filter(({ keys }) => !keys.some((key) => ticked.includes(key))).map(({ id }) => id) };
}

const FORMS = [['w2s', 'W-2'], ['f1099Int', '1099-INT'], ['f1099Div', '1099-DIV']];

/** The app's state of a user who confirmed the fixture's forms, one document each, and answered every question. */
export function stateOf({ input }, questions = answered()) {
  const documents = FORMS.flatMap(([list, form]) => input[list].map(({ owner, ...values }) => ({ owner, form, values })));
  const filer = (person) => (person === undefined ? { age65OrOlder: null, blind: null, claimedOnAnotherReturn: null, hasValidSsn: null } : {
    age65OrOlder: person.age65OrOlder, blind: person.blind, claimedOnAnotherReturn: person.claimedOnAnotherReturn, hasValidSsn: person.hasValidSsn,
  });
  return {
    ...INITIAL_STATE,
    questions,
    about: {
      filingStatus: input.filingStatus,
      primary: filer(input.primary),
      spouse: filer(input.spouse),
      dependents: input.dependents.childTaxCreditChildren + input.dependents.otherDependents > 0,
      owners: Object.fromEntries(documents.map(({ owner, values }) => [values.id, owner])),
    },
    nativeDocuments: documents.map(({ values }) => ({ id: `doc-${values.id}`, name: `Scan of ${values.id}`, kind: 'scan', pages: [], refused: null })),
    confirmed: documents.map(({ form, values }) => ({ id: values.id, documentId: `doc-${values.id}`, page: 1, form, values })),
  };
}
