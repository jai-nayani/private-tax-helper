// T-ENG-10: the output mapping (computeReturn). Offline and deterministic. Expected amounts come
// from the verifier's hand fixtures only (D-65); the identities are the form's own arithmetic.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { schema, validateAgainst, validateEngineOutput } from '../../contracts/src/index.ts';
import { buildGraph, closure } from '../../../tools/audit/dictionary-graph.mjs';
import { graphForTaxInput } from '../src/adapter.ts';
import { AMOUNT_FACTS, ASSUMED, computeReturn, EngineError, engineInfoFromMeta, incompleteReturn, readAmounts } from '../src/compute.ts';
import { getFact } from '../src/facts.ts';
import { loadEngine } from '../src/load.ts';
import { decimalToCents, MoneyError, roundToWholeDollar } from '../src/money.ts';
import { withNoScreening } from '../../../tests/support/screening.mjs';
import { engineRoot } from '../scripts/check-vendor.mjs';
import { ROOTS } from '../scripts/closure-inputs.mjs';
import { readDictionary } from '../scripts/read-dictionary.mjs';

const shippedXml = readDictionary();
const meta = JSON.parse(readFileSync(join(engineRoot, 'dist/dictionary.meta.json'), 'utf8'));
const table = JSON.parse(readFileSync(join(engineRoot, 'closure-inputs.json'), 'utf8'));
const info = engineInfoFromMeta(meta, '0.0.0-test');
const passGuard = () => ({ refusals: [], notices: [] });
// Any use of this engine fails the test: a refused input must never reach the engine.
const untouchable = new Proxy({}, { get: (_, property) => { throw new Error(`the engine was used (${String(property)})`); } });
let engine;
beforeAll(() => { engine = loadEngine(shippedXml); });

const fixtures = readdirSync(new URL('../../../tests/fixtures/hand/', import.meta.url)).filter((n) => /^H\d+\.json$/.test(n)).sort()
  .map((n) => JSON.parse(readFileSync(new URL(`../../../tests/fixtures/hand/${n}`, import.meta.url), 'utf8')));
const byId = (id) => fixtures.find((f) => f.fixtureId === id);
const inScope = fixtures.filter((f) => !f.tags.includes('scopePending'));
// One ok output per fixture, computed on first use and shared by the checks below.
const outputs = new Map();
const okOutput = (fixture) => {
  if (!outputs.has(fixture.fixtureId)) outputs.set(fixture.fixtureId, computeReturn(engine, fixture.input, info, passGuard));
  return outputs.get(fixture.fixtureId);
};
const thrown = (fn) => {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error('expected a throw');
};

describe('money: an engine amount to whole dollars (I1040-2025 p.23)', () => {
  it.each([['0.00', 0], ['0.49', 49], ['0.50', 50], ['5840.50', 584050], ['30000.50', 3000050], ['007.10', 710]])('"%s" is %i cents', (text, cents) => {
    expect(decimalToCents(text)).toBe(cents);
  });
  it.each(['1.5', '1', '-1.00', '1e3', '', ' 1.00', '1.000', '1,000.00', '90071992547409.92'])('"%s" is not an amount', (text) => {
    expect(decimalToCents(text)).toBeNull();
  });
  it.each([[0, 0], [49, 0], [50, 100], [99, 100], [100, 100], [149, 100], [150, 200], [584050, 584100], [3000049, 3000000]])('%i cents round to %i', (cents, rounded) => {
    expect(roundToWholeDollar(cents, '/x')).toBe(rounded);
  });
  it('stops on negative, fractional or unsafe cents', () => {
    for (const bad of [-1, 1.5, Number.MAX_SAFE_INTEGER]) expect(() => roundToWholeDollar(bad, '/x')).toThrow(MoneyError);
  });
});

describe('the amount facts', () => {
  const graph = buildGraph(shippedXml);
  it("are the contract's 24 amounts, in its order", () => {
    expect(Object.keys(AMOUNT_FACTS)).toEqual(schema.$defs.Amounts.required);
  });
  it('need no input the adapter does not write', () => {
    const reached = closure(graph, ROOTS);
    // Line 3b is shown, and nothing depends on it.
    expect(Object.values(AMOUNT_FACTS).filter((path) => !reached.has(path))).toEqual(['/totalOrdinaryDividends']);
    const inputs = [...closure(graph, Object.values(AMOUNT_FACTS))].filter((path) => graph.facts.get(path).kind === 'writable');
    const rows = new Set(table.rows.map((row) => row.path));
    expect(inputs.filter((path) => !rows.has(path))).toEqual([]);
  });
});

describe("the verifier's fixtures not tagged scopePending, with a guard that refuses nothing", () => {
  const ACTC = ['additionalChildTaxCredit', 'totalPayments', 'refund'];
  it('are 59', () => {
    expect(inScope).toHaveLength(59);
  });
  it.each(inScope.map((f) => [f.fixtureId, f]))('%s: a valid ok output with the expected 24 amounts', (id, fixture) => {
    const output = okOutput(fixture);
    expect(validateEngineOutput(output)).toEqual([]);
    expect([output.status, output.refusals, output.missing, output.assumedZero]).toEqual(['ok', [], [], ASSUMED]);
    for (const field of Object.keys(AMOUNT_FACTS)) {
      if (id === 'H51' && ACTC.includes(field)) continue;
      expect(output.amounts[field], field).toBe(fixture.expected[field]);
    }
  });
  it('H51: the additional child tax credit, total payments and refund differ by the same amount (T-ENG-15)', () => {
    const fixture = byId('H51');
    const { amounts } = okOutput(fixture);
    const gaps = ACTC.map((field) => amounts[field] - fixture.expected[field]);
    expect(gaps[0]).not.toBe(0);
    expect(gaps).toEqual([gaps[0], gaps[0], gaps[0]]);
  });
  it.each([['H66', 'taxableInterest'], ['H66', 'ordinaryDividends']])(
    '%s %s: boxes with cents give a whole-dollar line in the engine (D-105), the fixture\'s',
    (id, field) => {
      const fixture = byId(id);
      const engineValue = getFact(graphForTaxInput(engine, fixture.input).graph, AMOUNT_FACTS[field]).value;
      expect(engineValue.endsWith('.00'), engineValue).toBe(true);
      expect(okOutput(fixture).amounts[field]).toBe(fixture.expected[field]);
    },
  );
  it.each([['H64', 'wages'], ['H65', 'wages'], ['H45', 'taxBeforeCredits']])(
    '%s %s: the engine keeps the cents (W-2 box 1; the qualified dividends worksheet), and the output rounds them as the fixture does',
    (id, field) => {
      const fixture = byId(id);
      const engineValue = getFact(graphForTaxInput(engine, fixture.input).graph, AMOUNT_FACTS[field]).value;
      expect(engineValue.endsWith('.00'), engineValue).toBe(false);
      expect(okOutput(fixture).amounts[field]).toBe(fixture.expected[field]);
    },
  );
  it.each(inScope.map((f) => [f.fixtureId, f]))("%s: the form's own arithmetic holds", (_, fixture) => {
    const a = okOutput(fixture).amounts;
    // Line 33 is 25d plus 28 in v1: no estimated payments, and every other refundable credit is zero.
    expect(a.totalPayments).toBe(a.withholdingW2 + a.withholding1099 + a.additionalChildTaxCredit);
    expect(a.refund - a.amountOwed).toBe(a.totalPayments - a.totalTax);
    expect(a.refund > 0 && a.amountOwed > 0).toBe(false);
  });
});

describe('what the output says was assumed', () => {
  it('every refused, conservative and unclassified row of closure-inputs.json, sorted; no device or policy row', () => {
    const withBasis = (bases) => table.rows.filter((row) => bases.includes(row.basis)).map((row) => row.path);
    expect(ASSUMED).toEqual(withBasis(['refused', 'conservative', 'unclassified']).sort());
    expect(ASSUMED).toHaveLength(54);
    for (const path of withBasis(['device', 'policy'])) expect(ASSUMED).not.toContain(path);
  });
});

describe('refusals (AGENTS.md Never 8)', () => {
  const refusal = { code: 'TEST-REFUSAL', class: 'refuse', where: '/w2s/0', what: 'A test refusal.', why: 'A test.' };
  const notice = { code: 'TEST-NOTICE', class: 'check', where: '/w2s/0/box4SsWithheld', what: 'A test notice.', why: 'A test.' };
  it.each(fixtures.map((f) => [f.fixtureId, f]))('%s: a refusing guard gives no amounts and never touches the engine', (_, fixture) => {
    const output = computeReturn(untouchable, fixture.input, info, () => ({ refusals: [refusal], notices: [notice] }));
    expect(validateEngineOutput(output)).toEqual([]);
    expect(output).toEqual({ schemaVersion: 1, status: 'refused', refusals: [refusal], notices: [notice], missing: [], assumedZero: [], engine: info });
  });
  it('the shipped guard (T-ENG-07) lets through the 59 fixtures in scope, with every screening answer no, and their amounts are unchanged', () => {
    for (const fixture of inScope) {
      const output = computeReturn(engine, withNoScreening(fixture.input), info);
      expect(validateEngineOutput(output), fixture.fixtureId).toEqual([]);
      expect([output.status, output.refusals], fixture.fixtureId).toEqual(['ok', []]);
      expect(output.amounts, fixture.fixtureId).toEqual(okOutput(fixture).amounts);
      expect(output.notices.every((n) => n.class !== 'refuse'), fixture.fixtureId).toBe(true);
    }
  });
  it('the shipped guard refuses the 13 fixtures tagged scopePending, by their capital gain distributions or tips and overtime, without the engine', () => {
    const pending = fixtures.filter((f) => f.tags.includes('scopePending'));
    expect(pending).toHaveLength(13);
    for (const fixture of pending) {
      const output = computeReturn(untouchable, withNoScreening(fixture.input), info);
      expect(validateEngineOutput(output), fixture.fixtureId).toEqual([]);
      expect([output.status, 'amounts' in output], fixture.fixtureId).toEqual(['refused', false]);
      expect(output.refusals.map((r) => r.code).every((c) => ['DIV-2A', 'W2-12-TP', 'W2-12-TT'].includes(c)), fixture.fixtureId).toBe(true);
    }
  });
});

describe('an unfinished input (T-ENG-09)', () => {
  it('gets the status incomplete with its missing fields and nothing else', () => {
    const missing = ['/filingStatus', '/w2s/0/box13'];
    const output = incompleteReturn(missing, info);
    expect(validateEngineOutput(output)).toEqual([]);
    expect(output).toEqual({ schemaVersion: 1, status: 'incomplete', refusals: [], notices: [], missing, assumedZero: [], engine: info });
    missing.push('/primary');
    expect(output.missing).toEqual(['/filingStatus', '/w2s/0/box13']);
    expect(output.engine).not.toBe(info);
  });
  it('a list with nothing missing is not an incomplete output: the contract says so', () => {
    expect(validateEngineOutput(incompleteReturn([], info)).map((e) => `${e.path} ${e.message}`)).toEqual(['/missing must have at least 1 item(s)']);
  });
});

describe('stops instead of guessing', () => {
  it('an incomplete amount stops with the fact named: after a valid TaxInput it is a defect, never a missing field (D-107)', () => {
    const error = thrown(() => readAmounts(engine.newGraph()));
    expect(error).toBeInstanceOf(EngineError);
    expect([error.code, Object.values(AMOUNT_FACTS).includes(error.field)]).toEqual(['INCOMPLETE', true]);
  });
  it('a negative or malformed engine value stops with the fact named', () => {
    const graphReturning = (text) => ({ get: () => ({ hasValue: true, complete: true, get: { toString: () => text } }) });
    expect(() => readAmounts(graphReturning('-5.00'))).toThrow('BAD_ENGINE_VALUE: /jobsIncomeTotal is "-5.00"');
    expect(() => readAmounts(graphReturning('5.5'))).toThrow('BAD_ENGINE_VALUE: /jobsIncomeTotal is "5.5"');
  });
});

describe('engine info', () => {
  it('comes from the build metadata and satisfies the contract', () => {
    expect(info).toEqual({
      upstreamCommit: meta.upstreamCommit, rulesSha256: meta.sha256, upstreamRulesSha256: meta.upstreamSha256,
      patches: meta.patches.map((p) => p.id), appVersion: '0.0.0-test',
    });
    expect(validateAgainst(schema, 'EngineInfo', info)).toEqual([]);
  });
});
