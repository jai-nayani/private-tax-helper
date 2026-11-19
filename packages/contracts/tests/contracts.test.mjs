// T-INT-01: the contract schema, our validator and the generated types. Offline and
// deterministic. The hand fixtures are read, never changed.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  assertTaxInput, checkSchema, checkTaxInput, ContractError, schema, SchemaError, validateAgainst, validateAmounts,
  SCREENING_KEYS, validateEngineOutput, validateTaxInput, validateTraceNode, W2_BOX12_CODES_2026,
} from '../src/index.ts';
import { generateTypes, typesPath } from '../scripts/generate-types.mjs';
import { sampleOkOutput, sampleRefusedOutput, sampleTaxInput } from './samples.ts';
import { withNoScreening } from '../../../tests/support/screening.mjs';

const handDir = new URL('../../../tests/fixtures/hand/', import.meta.url);
// The fixtures' frame has none of the class R or C situations, so every screening answer is no
// (tests/support/screening.mjs, D-112); the files are read, never changed.
const fixtures = readdirSync(handDir).filter((name) => /^H\d+\.json$/.test(name)).sort()
  .map((name) => JSON.parse(readFileSync(new URL(name, handDir), 'utf8')))
  .map((f) => ({ ...f, input: withNoScreening(f.input) }));
const copy = (value) => structuredClone(value);
const fixture = (id) => copy(fixtures.find((f) => f.fixtureId === id));
const at = (errors) => errors.map((e) => `${e.path} ${e.message}`);

/** A root with one definition X, checked like the real schema. */
function only(definition, extra = {}) {
  const root = { $defs: { X: definition, ...extra } };
  checkSchema(root);
  return (value) => at(validateAgainst(root, 'X', value));
}

describe('validator keywords', () => {
  it('type, including whole numbers', () => {
    const v = only({ type: 'integer' });
    expect(v(3)).toEqual([]);
    expect(v(3.5)).toEqual([' must be a whole number']);
    expect(v('3')).toEqual([' must be a whole number']);
    expect(only({ type: 'object' })([])).toEqual([' must be an object']);
    expect(only({ type: 'array' })({})).toEqual([' must be an array']);
    expect(only({ type: 'number' })(Number.NaN)).toEqual([' must be a number']);
    expect(only({ type: 'boolean' })(0)).toEqual([' must be a boolean']);
  });
  it('enum, const, minimum, maximum', () => {
    expect(only({ enum: ['a', 'b'] })('c')).toEqual([' must be one of "a", "b"']);
    expect(only({ const: 1 })(2)).toEqual([' must be 1']);
    const range = only({ type: 'integer', minimum: 0, maximum: 9 });
    expect(range(-1)).toEqual([' must be at least 0']);
    expect(range(10)).toEqual([' must be at most 9']);
    expect(range(0)).toEqual([]);
  });
  it('pattern, minLength, maxLength (characters, not bytes)', () => {
    const v = only({ type: 'string', pattern: '^[0-9]{3}$' });
    expect(v('012')).toEqual([]);
    expect(v('12')).toEqual([' must match ^[0-9]{3}$']);
    const length = only({ type: 'string', minLength: 1, maxLength: 2 });
    expect(length('')).toEqual([' must have at least 1 characters']);
    expect(length('éé')).toEqual([]);
    expect(length('abc')).toEqual([' must have at most 2 characters']);
  });
  it('items, minItems, maxItems', () => {
    const v = only({ type: 'array', items: { type: 'integer' }, minItems: 1, maxItems: 2 });
    expect(v([])).toEqual([' must have at least 1 item(s)']);
    expect(v([1, 2, 3])).toEqual([' must have at most 2 item(s)']);
    expect(v([1, 'x'])).toEqual(['/1 must be a whole number']);
  });
  it('properties, required, additionalProperties false or a schema', () => {
    const v = only({ type: 'object', properties: { a: { type: 'integer' } }, required: ['a'], additionalProperties: false });
    expect(v({ a: 1 })).toEqual([]);
    expect(v({})).toEqual(['/a is required']);
    expect(v({ a: 1, b: 2 })).toEqual(['/b is not a known field']);
    const map = only({ type: 'object', additionalProperties: { type: 'boolean' } });
    expect(map({ x: true, 'a/b': 1 })).toEqual(['/a~1b must be a boolean']);
  });
  it('$ref, allOf, if/then/else and not', () => {
    const v = only({
      type: 'object',
      properties: { kind: { $ref: '#/$defs/Kind' }, extra: { type: 'integer' } },
      allOf: [{ if: { properties: { kind: { const: 'a' } } }, then: { required: ['extra'] }, else: { not: { required: ['extra'] } } }],
    }, { Kind: { enum: ['a', 'b'] } });
    expect(v({ kind: 'a', extra: 1 })).toEqual([]);
    expect(v({ kind: 'a' })).toEqual(['/extra is required']);
    expect(v({ kind: 'b', extra: 1 })).toEqual(['/extra must be absent here']);
    expect(v({ kind: 'c' })).toEqual(['/kind must be one of "a", "b"']);
    expect(v({ kind: 'c', extra: 1 })).toEqual(['/kind must be one of "a", "b"', '/extra must be absent here']);
    expect(only({ not: { const: 1 } })(1)).toEqual([' matches a form that is not allowed here']);
  });
  it('refuses a schema it cannot enforce in full', () => {
    expect(() => checkSchema({ $defs: { X: { type: 'string', format: 'email' } } })).toThrow('unsupported keyword "format"');
    expect(() => checkSchema({ $defs: { X: { oneOf: [] } } })).toThrow('unsupported keyword "oneOf"');
    expect(() => checkSchema({ $defs: { X: { type: 'array', uniqueItems: true } } })).toThrow('unsupported keyword "uniqueItems"');
    expect(() => checkSchema({ $defs: { X: { $ref: '#/$defs/Y' } } })).toThrow('unresolvable $ref #/$defs/Y');
    expect(() => checkSchema({ $defs: { X: { then: {} } } })).toThrow('then or else without if');
    expect(() => checkSchema({ $defs: { X: { type: 'null' } } })).toThrow('unsupported type null');
    expect(() => checkSchema({ $defs: { X: { pattern: '(' } } })).toThrow();
    expect(() => checkSchema({ $defs: { X: { $defs: {} } } })).toThrow('$defs only at the root');
    expect(() => checkSchema({ $defs: { X: { enum: [{}] } } })).toThrow('enum must list plain values');
    expect(() => checkSchema({})).toThrow(SchemaError);
  });
});

describe('the contract schema', () => {
  it('passes its own check and defines the root types', () => {
    expect(() => checkSchema(schema)).not.toThrow();
    expect(Object.keys(schema.$defs)).toEqual(expect.arrayContaining(['TaxInput', 'Amounts', 'EngineOutput', 'Finding', 'W2', 'F1099Int', 'F1099Div']));
  });
  it('src/types.ts is what the generator writes from the schema', () => {
    expect(readFileSync(typesPath, 'utf8')).toBe(generateTypes(schema));
  });
  it('the TypeScript samples pass the schema', () => {
    expect(at(validateTaxInput(sampleTaxInput))).toEqual([]);
    expect(at(validateEngineOutput(sampleOkOutput))).toEqual([]);
    expect(at(validateEngineOutput(sampleRefusedOutput))).toEqual([]);
  });
});

describe("the verifier's hand fixtures", () => {
  // 68 from T-VER-01, and H69 to H72 from T-SCOPE-02 (D-114).
  it('there are 72', () => {
    expect(fixtures).toHaveLength(72);
  });
  it.each(fixtures.map((f) => [f.fixtureId, f]))('%s: input is a valid TaxInput and expected a valid Amounts', (_, f) => {
    expect(at(validateTaxInput(f.input))).toEqual([]);
    const { formLines, ...amounts } = f.expected;
    expect(typeof formLines).toBe('object');
    expect(at(validateAmounts(amounts))).toEqual([]);
  });
});

describe('TaxInput rules', () => {
  const joint = () => {
    const f = fixtures.find((x) => x.input.filingStatus === 'marriedFilingJointly');
    return copy(f.input);
  };
  const single = () => fixture('H68').input;

  it('a spouse exactly on a joint return', () => {
    const j = joint();
    delete j.spouse;
    expect(at(validateTaxInput(j))).toEqual(['/spouse is required']);
    const s = single();
    s.spouse = copy(s.primary);
    expect(at(validateTaxInput(s))).toEqual(['/spouse must be absent here']);
  });
  it('documents of the spouse or held jointly only on a joint return', () => {
    const s = single();
    s.w2s[0].owner = 'spouse';
    s.f1099Int[0].owner = 'joint';
    expect(at(validateTaxInput(s))).toEqual(['/w2s/0/owner must be "primary"', '/f1099Int/0/owner must be "primary"']);
    const j = joint();
    j.w2s[0].owner = 'spouse';
    j.f1099Int.push({ id: 'int-joint', owner: 'joint', box1Interest: 100 });
    expect(at(validateTaxInput(j))).toEqual([]);
  });
  it('money is whole, non-negative, safe cents', () => {
    const s = single();
    s.w2s[0].box1Wages = -1;
    s.w2s[0].box2FederalWithheld = 100.5;
    s.w2s[0].box3SsWages = Number.MAX_SAFE_INTEGER + 2;
    s.w2s[0].box4SsWithheld = '558.00';
    expect(at(validateTaxInput(s))).toEqual([
      '/w2s/0/box1Wages must be at least 0',
      '/w2s/0/box2FederalWithheld must be a whole number',
      '/w2s/0/box3SsWages must be at most 9007199254740991',
      '/w2s/0/box4SsWithheld must be a whole number',
    ]);
  });
  it('W-2 boxes 1 to 6, 12 and 13 are required; nothing unknown is accepted', () => {
    const s = single();
    delete s.w2s[0].box5MedicareWages;
    delete s.w2s[0].box13;
    s.w2s[0].box9 = 0;
    expect(at(validateTaxInput(s))).toEqual(['/w2s/0/box5MedicareWages is required', '/w2s/0/box13 is required', '/w2s/0/box9 is not a known field']);
  });
  it('box 12 has at most four entries with one- or two-letter codes; box 14b one or two three-digit codes', () => {
    const s = single();
    s.w2s[0].box12 = ['D', 'E', 'F', 'G', 'tp'].map((code) => ({ code, amount: 1 }));
    s.w2s[0].box14b = ['101', '102', '12'];
    expect(at(validateTaxInput(s))).toEqual([
      '/w2s/0/box12 must have at most 4 item(s)', '/w2s/0/box12/4/code must match ^[A-Z]{1,2}$',
      '/w2s/0/box14b must have at most 2 item(s)', '/w2s/0/box14b/2 must match ^[0-9]{3}$',
    ]);
    s.w2s[0].box12 = [{ code: 'XX', amount: 1 }];
    s.w2s[0].box14b = [];
    expect(at(validateTaxInput(s))).toEqual(['/w2s/0/box14b must have at least 1 item(s)']);
    delete s.w2s[0].box14b;
    expect(at(validateTaxInput(s))).toEqual([]);
    expect(W2_BOX12_CODES_2026).not.toContain('XX');
  });
  it('the senior deduction answer exactly when the filer is 65 or older', () => {
    const s = single();
    s.primary.seniorDeductionEligible = true;
    expect(at(validateTaxInput(s))).toEqual(['/primary/seniorDeductionEligible must be absent here']);
    s.primary.age65OrOlder = true;
    expect(at(validateTaxInput(s))).toEqual([]);
    delete s.primary.seniorDeductionEligible;
    expect(at(validateTaxInput(s))).toEqual(['/primary/seniorDeductionEligible is required']);
  });
  it('the version, year and filing status are fixed lists; the guard, not the schema, refuses statuses', () => {
    const s = single();
    s.schemaVersion = 2;
    s.taxYear = 2025;
    s.filingStatus = 'separate';
    expect(at(validateTaxInput(s))).toEqual(['/schemaVersion must be 1', '/taxYear must be 2026', '/filingStatus must be one of "single", "marriedFilingJointly", "marriedFilingSeparately", "headOfHousehold", "qualifiedSurvivingSpouse"']);
    const m = single();
    m.filingStatus = 'marriedFilingSeparately';
    expect(at(validateTaxInput(m))).toEqual([]);
  });
  it('document ids are unique, and 1099-DIV box 1b is not more than box 1a', () => {
    const s = single();
    s.f1099Int[0].id = s.w2s[0].id;
    s.f1099Div[0].box1bQualified = s.f1099Div[0].box1aOrdinary + 1;
    expect(at(validateTaxInput(s))).toEqual([`/f1099Int/0/id repeats the id at /w2s/0/id`, '/f1099Div/0/box1bQualified must not be more than box 1a']);
  });
  it('assertTaxInput throws a ContractError naming each field', () => {
    const s = single();
    delete s.dependents;
    expect(() => assertTaxInput(s)).toThrow(ContractError);
    try {
      assertTaxInput(s);
    } catch (error) {
      expect(error.code).toBe('INVALID_TAX_INPUT');
      expect(at(error.errors)).toEqual(['/dependents is required']);
    }
    expect(() => assertTaxInput(single())).not.toThrow();
  });
});

describe('missing fields (T-ENG-09)', () => {
  const single = () => fixture('H68').input;
  const joint = () => copy(fixtures.find((x) => x.input.filingStatus === 'marriedFilingJointly').input);
  const missingOf = (value) => {
    const check = checkTaxInput(value);
    return check.status === 'incomplete' ? check.missing : check.status;
  };

  it('a finished TaxInput is valid and comes back as given', () => {
    const s = single();
    expect(checkTaxInput(s)).toEqual({ status: 'valid', input: s });
  });
  it('an empty object lacks the nine top-level fields, in the order the schema lists them', () => {
    expect(missingOf({})).toEqual(['/schemaVersion', '/taxYear', '/filingStatus', '/primary', '/dependents', '/w2s', '/f1099Int', '/f1099Div', '/screening']);
  });
  it('screening (D-112): each answer is required and a boolean, and no other key is allowed', () => {
    const s = single();
    delete s.screening.selfEmployment;
    delete s.screening.wantsToItemize;
    expect(missingOf(s)).toEqual(['/screening/selfEmployment', '/screening/wantsToItemize']);
    const t = single();
    t.screening.selfEmployment = 'no';
    t.screening.ownsABoat = false;
    expect(checkTaxInput(t).status).toBe('invalid');
    expect(validateTaxInput(t).map((e) => e.path)).toEqual(['/screening/selfEmployment', '/screening/ownsABoat']);
  });
  it('SCREENING_KEYS is the schema\'s 51 screening answers, in its order, and cannot be changed', () => {
    expect(SCREENING_KEYS).toEqual(Object.keys(schema.$defs.Screening.properties));
    expect(SCREENING_KEYS).toHaveLength(51);
    expect(schema.$defs.Screening.required).toEqual(SCREENING_KEYS);
    expect(Object.isFrozen(SCREENING_KEYS)).toBe(true);
  });
  it('only an absent required field is flagged missing; the message is never read', () => {
    const s = single();
    delete s.dependents.otherDependents;
    s.w2s[0].box1Wages = -1;
    s.spouse = copy(s.primary);
    const errors = validateTaxInput(s);
    expect(errors.map((e) => [e.path, e.missing === true])).toEqual([
      ['/dependents/otherDependents', true], ['/w2s/0/box1Wages', false], ['/spouse', false],
    ]);
    expect(errors.filter((e) => 'missing' in e && e.missing !== true)).toEqual([]);
  });
  it('filing status absent: neither condition applies, so only the status is missing', () => {
    const s = single();
    delete s.filingStatus;
    expect(missingOf(s)).toEqual(['/filingStatus']);
    const j = joint();
    delete j.filingStatus;
    expect(missingOf(j)).toEqual(['/filingStatus']);
    j.w2s[0].owner = 'spouse';
    delete j.spouse;
    expect(missingOf(j)).toEqual(['/filingStatus']);
  });
  it('filing status present: joint asks for the spouse; any other status has none, and documents are the primary filer\'s', () => {
    const j = joint();
    delete j.spouse;
    expect(missingOf(j)).toEqual(['/spouse']);
    const s = single();
    s.spouse = copy(s.primary);
    s.w2s[0].owner = 'spouse';
    expect(at(checkTaxInput(s).errors)).toEqual(['/w2s/0/owner must be "primary"', '/spouse must be absent here']);
  });
  it('age 65 absent: the senior deduction answer is neither asked for nor refused', () => {
    const s = single();
    delete s.primary.age65OrOlder;
    expect(missingOf(s)).toEqual(['/primary/age65OrOlder']);
    s.primary.seniorDeductionEligible = true;
    expect(missingOf(s)).toEqual(['/primary/age65OrOlder']);
    s.primary.age65OrOlder = true;
    expect(missingOf(s)).toBe('valid');
    delete s.primary.seniorDeductionEligible;
    expect(missingOf(s)).toEqual(['/primary/seniorDeductionEligible']);
    s.primary.age65OrOlder = false;
    expect(missingOf(s)).toBe('valid');
    s.primary.seniorDeductionEligible = false;
    expect(at(checkTaxInput(s).errors)).toEqual(['/primary/seniorDeductionEligible must be absent here']);
  });
  it('several absent fields are each listed, in the order the validator meets them', () => {
    const s = single();
    delete s.w2s[0].box2FederalWithheld;
    delete s.w2s[0].box13;
    delete s.primary.blind;
    expect(missingOf(s)).toEqual(['/primary/blind', '/w2s/0/box2FederalWithheld', '/w2s/0/box13']);
  });
  it('anything wrong in what is present makes the input invalid, with the missing fields among its errors', () => {
    const negative = single();
    delete negative.dependents;
    negative.w2s[0].box1Wages = -1;
    expect(checkTaxInput(negative)).toEqual({ status: 'invalid', errors: [
      { path: '/dependents', message: 'is required', missing: true },
      { path: '/w2s/0/box1Wages', message: 'must be at least 0' },
    ] });
    const unanswered = single();
    unanswered.primary.blind = null;
    expect(at(checkTaxInput(unanswered).errors)).toEqual(['/primary/blind must be a boolean']);
    expect(checkTaxInput(null).status).toBe('invalid');
    expect(checkTaxInput([]).status).toBe('invalid');
  });
  it('a partial input still gets the two cross-checks on what is present', () => {
    const s = single();
    delete s.dependents;
    s.f1099Int[0].id = s.w2s[0].id;
    s.f1099Div[0].box1bQualified = s.f1099Div[0].box1aOrdinary + 1;
    expect(at(checkTaxInput(s).errors)).toEqual([
      '/dependents is required', '/f1099Int/0/id repeats the id at /w2s/0/id', '/f1099Div/0/box1bQualified must not be more than box 1a',
    ]);
    const noIds = single();
    noIds.f1099Int[0].id = noIds.w2s[0].id;
    delete noIds.w2s[0].id;
    delete noIds.f1099Div[0].box1aOrdinary;
    noIds.f1099Div[0].box1bQualified = 1e9;
    expect(missingOf(noIds)).toEqual(['/w2s/0/id', '/f1099Div/0/box1aOrdinary']);
  });
});

describe('EngineOutput rules', () => {
  it('ok: amounts present, no refusals, nothing missing', () => {
    const o = copy(sampleOkOutput);
    delete o.amounts;
    o.refusals = copy(sampleRefusedOutput.refusals);
    o.missing = ['/w2s/0/box1Wages'];
    expect(at(validateEngineOutput(o))).toEqual(['/amounts is required', '/refusals must have at most 0 item(s)', '/missing must have at most 0 item(s)']);
  });
  it('refused: at least one refusal and no amounts (AGENTS.md Never 8)', () => {
    const o = copy(sampleRefusedOutput);
    o.amounts = copy(sampleOkOutput.amounts);
    expect(at(validateEngineOutput(o))).toEqual(['/amounts must be absent here']);
    o.refusals = [];
    delete o.amounts;
    expect(at(validateEngineOutput(o))).toEqual(['/refusals must have at least 1 item(s)']);
  });
  it('incomplete: something missing, no refusals, no amounts', () => {
    const o = { ...copy(sampleRefusedOutput), status: 'incomplete', refusals: [], missing: [], amounts: copy(sampleOkOutput.amounts) };
    expect(at(validateEngineOutput(o))).toEqual(['/missing must have at least 1 item(s)', '/amounts must be absent here']);
  });
  it('refusals have class refuse and notices never do; engine hashes are checked', () => {
    const o = copy(sampleOkOutput);
    o.notices[0].class = 'refuse';
    o.engine.rulesSha256 = 'abc';
    expect(at(validateEngineOutput(o))).toEqual([
      '/notices/0/class must be one of "conservative", "informational", "check"',
      '/engine/rulesSha256 must match ^[0-9a-f]{64}$',
    ]);
    const r = copy(sampleRefusedOutput);
    r.refusals[0].class = 'check';
    expect(at(validateEngineOutput(r))).toEqual(['/refusals/0/class must be "refuse"']);
  });
});

describe('TraceNode rules (T-ENG-08)', () => {
  const constant = { kind: 'constant', value: '0', operation: 'Dollar', children: [] };
  const input = { path: '/jobs/#00000000-0000-4000-8000-000000000001/income', kind: 'input', value: '100.50', fields: ['/w2s/0/box1Wages'], children: [] };
  const fixed = { path: '/eitcQualifyingChildren', kind: 'fixed', value: '0', basis: 'policy', children: [] };
  const derived = { path: '/jobsIncomeTotal', kind: 'derived', value: '100.50', operation: 'Add', amount: { field: 'wages', cents: 10100 }, children: [input, constant] };
  it('accepts each kind, nested', () => {
    expect(at(validateTraceNode({ path: '/totalTax', kind: 'derived', value: '0.00', operation: 'Add', children: [derived, fixed] }))).toEqual([]);
    expect(at(validateTraceNode({ ...derived, children: [], truncated: true }))).toEqual([]);
  });
  it('refuses a node missing what its kind needs, or carrying what it must not', () => {
    const { operation, ...noOperation } = derived;
    expect(at(validateTraceNode(noOperation))).toEqual(['/operation is required']);
    const { fields, ...noFields } = input;
    expect(at(validateTraceNode(noFields))).toEqual(['/fields is required']);
    expect(at(validateTraceNode({ ...fixed, operation: 'Add' }))).toEqual(['/operation is not allowed']);
    expect(at(validateTraceNode({ ...constant, path: '/x' }))).toEqual(['/path is not allowed']);
    expect(at(validateTraceNode({ ...input, children: [constant] }))).toEqual(['/children must have at most 0 item(s)']);
    expect(at(validateTraceNode({ ...derived, children: [{ ...fixed, basis: 'guess' }] }))).toHaveLength(1);
    expect(at(validateTraceNode({ ...derived, amount: { field: 'salary', cents: 1 } }))).toHaveLength(1);
    expect(at(validateTraceNode({ ...derived, label: 'x' }))).toEqual(['/label is not a known field']);
    expect([operation, fields]).toEqual(['Add', ['/w2s/0/box1Wages']]);
  });
});

describe('W-2 box 12 codes for 2026', () => {
  it('lists 33 distinct codes, each of the shape the schema accepts, including TA, TP and TT', () => {
    expect(new Set(W2_BOX12_CODES_2026).size).toBe(33);
    for (const code of W2_BOX12_CODES_2026) expect(code).toMatch(/^[A-Z]{1,2}$/);
    expect(W2_BOX12_CODES_2026).toEqual(expect.arrayContaining(['TA', 'TP', 'TT']));
  });
});
