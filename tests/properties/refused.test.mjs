// T-ENG-12 P5 (BLUEPRINT L4; AGENTS.md Never 8): a refused input never yields a number. For any
// input the contract accepts and any guard that refuses, no path gives an amount or a trace, and
// none uses the engine: computeReturn, traceReturn, the Worker's handler and engine-cli's run().
import { describe, expect, it } from 'vitest';
import { validateEngineOutput } from '../../packages/contracts/src/index.ts';
import { AMOUNT_FACTS, computeReturn, scopeGuard, traceReturn } from '../../packages/engine/src/index.ts';
import { run } from '../../packages/engine-cli/src/run.ts';
import { handle } from '../../packages/engine-worker/src/handler.ts';
import { prng } from '../../tools/audit/households.mjs';
import { info } from './engine.mjs';
import { anyTaxInput, refusingGuard, RUNS } from './generate.mjs';

// Any use of these fails the run: a refused input must never reach the engine or the trace reader.
const untouchable = (what) => new Proxy({}, { get: (_t, property) => { throw new Error(`${what} was used (${String(property)})`); } });
const engine = untouchable('the engine');
const dictionary = untouchable('the trace reader');
const never = () => { throw new Error('the engine was loaded'); };
const FIELDS = Object.keys(AMOUNT_FACTS);

function expectRefused(output, refusals, where) {
  expect(validateEngineOutput(output), where).toEqual([]);
  expect([output.status, 'amounts' in output, output.refusals], where).toEqual(['refused', false, refusals]);
}

describe('P5: a refused input', () => {
  it(`never yields a number on any path, for any guard that refuses (${RUNS} inputs)`, () => {
    let runs = 0;
    for (let seed = 1; seed <= RUNS; seed += 1) {
      const input = anyTaxInput(510_000 + seed);
      const guard = refusingGuard(520_000 + seed);
      const { refusals } = guard(input);
      const r = prng(530_000 + seed);
      const field = r.pick(FIELDS);
      const where = `seed ${seed}`;
      expectRefused(computeReturn(engine, input, info, guard), refusals, where);
      expect(traceReturn(engine, dictionary, input, field, { depth: r.int(0, 5) }, guard), where).toEqual({ status: 'refused', refusals });
      const context = { engine, traceDictionary: () => dictionary.build, info };
      expectRefused(handle(context, { id: seed, kind: 'compute', input }, { guard }).output, refusals, where);
      expect(handle(context, { id: seed, kind: 'trace', input, field }, { guard }).result, where).toEqual({ status: 'refused', refusals });
      const cli = run(never, info, JSON.stringify(input), { guard });
      expect([cli.exitCode, cli.stderr], where).toEqual([0, '']);
      expectRefused(JSON.parse(cli.stdout), refusals, where);
      runs += 1;
    }
    expect(runs).toBe(RUNS);
  });
  it(`never yields a number with the shipped guard (T-ENG-07) (${RUNS} inputs, at least 600 refused)`, () => {
    let runs = 0;
    let refused = 0;
    for (let seed = 1; seed <= RUNS; seed += 1) {
      const input = anyTaxInput(540_000 + seed);
      const where = `seed ${seed}`;
      const { refusals } = scopeGuard(input);
      runs += 1;
      // Inputs the guard lets through are P1 to P4's; this property is about the refused ones.
      if (refusals.length === 0) continue;
      refused += 1;
      expectRefused(computeReturn(engine, input, info), refusals, where);
      expect(traceReturn(engine, dictionary, input, 'totalTax'), where).toEqual({ status: 'refused', refusals });
      const context = { engine, traceDictionary: () => dictionary.build, info };
      expectRefused(handle(context, { id: seed, kind: 'compute', input }).output, refusals, where);
      expectRefused(JSON.parse(run(never, info, JSON.stringify(input)).stdout), refusals, where);
    }
    expect(runs).toBe(RUNS);
    expect(refused).toBeGreaterThanOrEqual(600);
  });
});
