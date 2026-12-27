// T-ENG-10: engine-cli. T-ENG-09: unfinished inputs. Offline and deterministic. Expected amounts
// come from the verifier's hand fixtures only (D-65).
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { checkTaxInput, schema, validateEngineOutput } from '../../contracts/src/index.ts';
import { sampleTaxInput } from '../../contracts/tests/samples.ts';
import { EngineError, engineInfoFromMeta, loadEngine } from '../../engine/src/index.ts';
import { run } from '../src/run.ts';
import { withNoScreening } from '../../../tests/support/screening.mjs';

const bin = fileURLToPath(new URL('../bin/engine-cli.mjs', import.meta.url));
// The fixtures' frame: every screening answer is no (tests/support/screening.mjs, D-112).
const fixture = (id) => {
  const f = JSON.parse(readFileSync(new URL(`../../../tests/fixtures/hand/${id}.json`, import.meta.url), 'utf8'));
  return { ...f, input: withNoScreening(f.input) };
};
const meta = JSON.parse(readFileSync(new URL('../../engine/dist/dictionary.meta.json', import.meta.url), 'utf8'));
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const info = engineInfoFromMeta(meta, version);
const cli = (args, stdin) => spawnSync(process.execPath, [bin, ...args], { input: stdin, encoding: 'utf8' });
const amountsOf = (expected) => {
  const { formLines, ...amounts } = expected;
  expect(Object.keys(formLines)).toEqual(Object.keys(amounts));
  return amounts;
};
// H01 with "yes" to self-employment: the shipped guard refuses it (H-06), so no engine is needed.
const refusedInput = () => withNoScreening(fixture('H01').input, { selfEmployment: true });
const codes = (findings) => findings.map((finding) => finding.code);

describe('the program', () => {
  it('turns a TaxInput on stdin into a valid EngineOutput: the verifier\'s amounts, or the guard\'s refusal', () => {
    const result = cli([], JSON.stringify(fixture('H01').input));
    expect([result.status, result.stderr]).toEqual([0, '']);
    const output = JSON.parse(result.stdout);
    expect(validateEngineOutput(output)).toEqual([]);
    expect([output.status, output.refusals, output.engine]).toEqual(['ok', [], info]);
    expect(output.amounts).toEqual(amountsOf(fixture('H01').expected));
    const refused = JSON.parse(cli([], JSON.stringify(refusedInput())).stdout);
    expect(validateEngineOutput(refused)).toEqual([]);
    expect([refused.status, codes(refused.refusals), 'amounts' in refused]).toEqual(['refused', ['H-06'], false]);
  });
  it('the example in the README is the verifier\'s H55, and gives its amounts', () => {
    const example = readFileSync(new URL('../examples/married-one-senior.json', import.meta.url), 'utf8');
    expect(JSON.parse(example)).toEqual(fixture('H55').input);
    const result = cli([], example);
    expect([result.status, result.stderr]).toEqual([0, '']);
    expect(JSON.parse(result.stdout).amounts).toEqual(amountsOf(fixture('H55').expected));
  });
  it('--lines: one EngineOutput per input line', () => {
    const inputs = ['H01', 'H45', 'H66'].map((id) => JSON.stringify(fixture(id).input));
    const result = cli(['--lines'], `${inputs.join('\n')}\n\n`);
    expect([result.status, result.stderr]).toEqual([0, '']);
    const lines = result.stdout.split('\n');
    expect(lines.pop()).toBe('');
    expect(lines).toHaveLength(3);
    for (const line of lines) expect(validateEngineOutput(JSON.parse(line))).toEqual([]);
  });
  it.each([
    ['bad JSON', [], '{', /^BAD_JSON: stdin: /],
    ['a TaxInput the contract rejects', [], JSON.stringify({ ...fixture('H01').input, taxYear: 2025 }), /^BAD_TAX_INPUT: stdin: \/taxYear /],
    ['a bad line under --lines', ['--lines'], `${JSON.stringify(fixture('H01').input)}\nnot json\n`, /^BAD_JSON: line 2: /],
    ['an unknown option', ['--json'], '', /^USAGE: unknown argument --json/],
  ])('%s: exit 2, nothing on stdout, the problem named', (_, args, stdin, message) => {
    const result = cli(args, stdin);
    expect([result.status, result.stdout]).toEqual([2, '']);
    expect(result.stderr).toMatch(message);
  });
});

describe('run()', () => {
  let engine;
  const shipped = () => (engine ??= loadEngine(readFileSync(new URL('../../engine/dist/dictionary.xml', import.meta.url), 'utf8')));
  it('with the shipped guard (T-ENG-07): the 24 amounts of rounding fixture H66', () => {
    const { input, expected } = fixture('H66');
    const result = run(shipped, info, JSON.stringify(input));
    expect([result.exitCode, result.stderr]).toEqual([0, '']);
    const output = JSON.parse(result.stdout);
    expect([output.status, output.refusals]).toEqual(['ok', []]);
    expect(output.amounts).toEqual(amountsOf(expected));
  });
  it('loads the engine only for an input the guard lets through', () => {
    const never = () => { throw new Error('the engine was loaded'); };
    const refused = run(never, info, JSON.stringify(refusedInput()));
    expect([refused.exitCode, JSON.parse(refused.stdout).status]).toEqual([0, 'refused']);
    expect(run(never, info, '{').exitCode).toBe(2);
  });
  it('an engine that stops gives exit 1 with its message', () => {
    const stopping = () => ({ newGraph: () => { throw new EngineError('INCOMPLETE', '/totalTax', 'is incomplete'); } });
    expect(run(stopping, info, JSON.stringify(fixture('H01').input))).toEqual({
      stdout: '', stderr: 'INCOMPLETE: /totalTax is incomplete\n', exitCode: 1,
    });
  });
});

describe('an unfinished TaxInput (T-ENG-09)', () => {
  const never = () => { throw new Error('the engine was loaded'); };
  // A guard that refuses everything, so an input left valid by a removal never loads the engine:
  // these tests are about what is missing, not about scope.
  const refuseAll = () => ({ refusals: [{ code: 'TEST-REFUSE-ALL', class: 'refuse', where: '/', what: 'Refused by the test.', why: 'The test refuses every input.' }], notices: [] });
  const handDir = new URL('../../../tests/fixtures/hand/', import.meta.url);
  const inputs = [
    ...readdirSync(handDir).filter((name) => /^H\d+\.json$/.test(name)).sort()
      .map((name) => [name.slice(0, -5), withNoScreening(JSON.parse(readFileSync(new URL(name, handDir), 'utf8')).input)]),
    ['sampleTaxInput', sampleTaxInput],
    // The same synthetic sample with provenance on every document, so each of its fields is removed too.
    ['sampleTaxInput, provenance everywhere', {
      ...sampleTaxInput,
      f1099Int: sampleTaxInput.f1099Int.map((doc) => ({ ...doc, provenance: { source: 'pdf-text', fields: { box1Interest: { page: 1, confirmedByUser: true } } } })),
      f1099Div: sampleTaxInput.f1099Div.map((doc) => ({ ...doc, provenance: { source: 'typed', fields: { box1aOrdinary: { confirmedByUser: false } } } })),
    }],
  ];
  const defs = schema.$defs;
  const resolve = (node) => (typeof node.$ref === 'string' ? defs[node.$ref.slice('#/$defs/'.length)] : node);
  const escape = (key) => key.replaceAll('~', '~0').replaceAll('/', '~1');

  /** Every field the contract can require, as a pattern: * for a list position or a map key. Read from the schema, not the validator. */
  function requiredPatterns() {
    const out = new Set();
    const visit = (node, at) => {
      const def = resolve(node);
      if (def.type === 'array') return visit(def.items, `${at}/*`);
      if (def.type !== 'object') return;
      const conditional = (def.allOf ?? []).flatMap((rule) => rule.then?.required ?? []);
      for (const key of [...(def.required ?? []), ...conditional]) out.add(`${at}/${key}`);
      for (const [key, sub] of Object.entries(def.properties ?? {})) visit(sub, `${at}/${key}`);
      if (typeof def.additionalProperties === 'object') visit(def.additionalProperties, `${at}/*`);
    };
    visit(defs.TaxInput, '');
    return out;
  }
  /** Each field present in a value, at every depth: its JSON Pointer and its pattern. List items are not fields. */
  function* fields(value, node, pointer = '', pattern = '') {
    const def = resolve(node);
    if (Array.isArray(value)) {
      for (const [i, item] of value.entries()) yield* fields(item, def.items, `${pointer}/${i}`, `${pattern}/*`);
      return;
    }
    if (value === null || typeof value !== 'object') return;
    for (const [key, item] of Object.entries(value)) {
      const known = def.properties?.[key];
      const at = [`${pointer}/${escape(key)}`, `${pattern}/${known ? key : '*'}`];
      yield at;
      yield* fields(item, known ?? def.additionalProperties, ...at);
    }
  }
  function without(value, pointer) {
    const copy = structuredClone(value);
    const keys = pointer.slice(1).split('/').map((k) => k.replaceAll('~1', '/').replaceAll('~0', '~'));
    const last = keys.pop();
    delete keys.reduce((node, key) => node[key], copy)[last];
    return copy;
  }

  it('removing any one field gives exactly that field in missing, or leaves a valid input (the field was optional)', () => {
    const required = requiredPatterns();
    const reported = new Set();
    let optional = 0;
    for (const [name, input] of inputs) {
      for (const [pointer, pattern] of fields(input, defs.TaxInput)) {
        const partial = without(input, pointer);
        const result = run(never, info, JSON.stringify(partial), { guard: refuseAll });
        expect([name, pointer, result.exitCode, result.stderr]).toEqual([name, pointer, 0, '']);
        const output = JSON.parse(result.stdout);
        expect(validateEngineOutput(output)).toEqual([]);
        if (output.status === 'incomplete') {
          expect([name, output.missing]).toEqual([name, [pointer]]);
          reported.add(pattern);
        } else {
          expect([name, pointer, output.status, checkTaxInput(partial).status, required.has(pattern)]).toEqual([name, pointer, 'refused', 'valid', false]);
          optional += 1;
        }
      }
    }
    expect([...reported].sort()).toEqual([...required].sort());
    // TaxInput 9 and spouse; each filer 4 and the senior answer; dependents 2; a W-2 10, a box 12
    // entry 2, box 13 3, provenance 2 and a provenance field 1; a 1099-INT 3 + 3; a 1099-DIV 4 + 3;
    // the 51 screening answers (D-112).
    expect(reported.size).toBe(104);
    expect(optional).toBeGreaterThan(0);
  });
  it('is answered with its missing fields before the guard or the engine runs', () => {
    const input = structuredClone(fixture('H01').input);
    delete input.filingStatus;
    delete input.w2s[0].box13.retirementPlan;
    const guard = () => { throw new Error('the guard ran'); };
    const result = run(never, info, JSON.stringify(input), { guard });
    expect([result.exitCode, result.stderr]).toEqual([0, '']);
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1, status: 'incomplete', refusals: [], notices: [], missing: ['/filingStatus', '/w2s/0/box13/retirementPlan'], assumedZero: [], engine: info,
    });
  });
  it('the program prints it with exit 0, one per line under --lines', () => {
    const partial = structuredClone(fixture('H45').input);
    delete partial.dependents;
    const single = cli([], JSON.stringify(partial));
    expect([single.status, single.stderr]).toEqual([0, '']);
    expect(JSON.parse(single.stdout)).toMatchObject({ status: 'incomplete', missing: ['/dependents'] });
    const lines = cli(['--lines'], `${JSON.stringify(refusedInput())}\n${JSON.stringify(partial)}\n`);
    expect([lines.status, lines.stderr]).toEqual([0, '']);
    expect(lines.stdout.trim().split('\n').map((line) => JSON.parse(line).status)).toEqual(['refused', 'incomplete']);
  });
  it('with anything wrong in what is present, it is bad input (exit 2), and the missing fields are named too', () => {
    const input = structuredClone(fixture('H01').input);
    delete input.dependents;
    input.w2s[0].box1Wages = -1;
    expect(run(never, info, JSON.stringify(input))).toEqual({
      stdout: '', stderr: 'BAD_TAX_INPUT: stdin: /dependents is required; /w2s/0/box1Wages must be at least 0\n', exitCode: 2,
    });
  });
});
