// T-ENG-10: engine-cli. Offline and deterministic. Expected amounts come from the verifier's hand
// fixtures only (D-65).
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateEngineOutput } from '../../contracts/src/index.ts';
import { EngineError, engineInfoFromMeta, GUARD_PENDING, loadEngine } from '../../engine/src/index.ts';
import { run } from '../src/run.ts';

const bin = fileURLToPath(new URL('../bin/engine-cli.mjs', import.meta.url));
const fixture = (id) => JSON.parse(readFileSync(new URL(`../../../tests/fixtures/hand/${id}.json`, import.meta.url), 'utf8'));
const meta = JSON.parse(readFileSync(new URL('../../engine/dist/dictionary.meta.json', import.meta.url), 'utf8'));
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const info = engineInfoFromMeta(meta, version);
const cli = (args, stdin) => spawnSync(process.execPath, [bin, ...args], { input: stdin, encoding: 'utf8' });

describe('the program', () => {
  it('turns a TaxInput on stdin into a valid EngineOutput (the interim guard refuses it)', () => {
    const result = cli([], JSON.stringify(fixture('H01').input));
    expect([result.status, result.stderr]).toEqual([0, '']);
    const output = JSON.parse(result.stdout);
    expect(validateEngineOutput(output)).toEqual([]);
    expect([output.status, output.refusals, output.engine]).toEqual(['refused', [GUARD_PENDING], info]);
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
  const passGuard = () => ({ refusals: [], notices: [] });
  let engine;
  const shipped = () => (engine ??= loadEngine(readFileSync(new URL('../../engine/dist/dictionary.xml', import.meta.url), 'utf8')));
  it('with a guard that refuses nothing: the 24 amounts of rounding fixture H66, as the program gives them once T-ENG-07 lands', () => {
    const { input, expected } = fixture('H66');
    const result = run(shipped, info, JSON.stringify(input), { guard: passGuard });
    expect([result.exitCode, result.stderr]).toEqual([0, '']);
    const output = JSON.parse(result.stdout);
    expect(output.status).toBe('ok');
    const { formLines, ...amounts } = expected;
    expect(Object.keys(formLines)).toEqual(Object.keys(amounts));
    expect(output.amounts).toEqual(amounts);
  });
  it('loads the engine only for an input the guard lets through', () => {
    const never = () => { throw new Error('the engine was loaded'); };
    expect(run(never, info, JSON.stringify(fixture('H01').input)).exitCode).toBe(0);
    expect(run(never, info, '{').exitCode).toBe(2);
  });
  it('an engine that stops gives exit 1 with its message', () => {
    const stopping = () => ({ newGraph: () => { throw new EngineError('INCOMPLETE', '/totalTax', 'is incomplete'); } });
    expect(run(stopping, info, JSON.stringify(fixture('H01').input), { guard: passGuard })).toEqual({
      stdout: '', stderr: 'INCOMPLETE: /totalTax is incomplete\n', exitCode: 1,
    });
  });
});
