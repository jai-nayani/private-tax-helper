// The overlay (D-51): T-ENG-06 computes Form 1040 lines 25a, 25b, 25d, 33, 34 and 37
// (returnPayments.xml); T-ENG-10 adds line 3b (incomeLines.xml). Offline and deterministic.
// Expected amounts come from the verifier's hand fixtures only.
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildGraph, closure } from '../../../tools/audit/dictionary-graph.mjs';
import { graphForTaxInput } from '../src/adapter.ts';
import { getFact } from '../src/facts.ts';
import { loadEngine } from '../src/load.ts';
import { appendOverlays, loadOverlays } from '../scripts/build-dictionary.mjs';
import { engineRoot } from '../scripts/check-vendor.mjs';
import { readDictionary, readUpstreamDictionary } from '../scripts/read-dictionary.mjs';
import { engineCents } from './irs-uat/checks.ts';

const shippedXml = readDictionary();
const overlays = loadOverlays();
const meta = JSON.parse(readFileSync(join(engineRoot, 'dist/dictionary.meta.json'), 'utf8'));
const LINES = {
  withholdingW2: '/federalIncomeTaxWithheldW2', withholding1099: '/federalIncomeTaxWithheld1099',
  totalPayments: '/returnTotalPayments', refund: '/returnOverpayment', amountOwed: '/returnAmountOwed',
};
let engine;
beforeAll(() => { engine = loadEngine(shippedXml); });
const cents = (graph, path) => engineCents(getFact(graph, path).value);

describe('the overlay in the build', () => {
  it('appends each module once under its own module comment, and records its hash and facts', () => {
    expect(overlays.map((o) => o.name)).toEqual(['incomeLines.xml', 'returnPayments.xml']);
    expect(meta.overlays).toEqual(overlays.map((o) => ({ module: `overlay/${o.name}`, sha256: o.sha256, facts: o.paths })));
    for (const overlay of overlays) {
      expect(shippedXml.split(`<!-- module: overlay/${overlay.name} -->`), overlay.name).toHaveLength(2);
      for (const path of overlay.paths) expect(shippedXml.split(`<Fact path="${path}">`), path).toHaveLength(2);
    }
  });
  it('stops on an overlay fact that reuses a path, or a module without facts', () => {
    const upstream = readUpstreamDictionary();
    const fact = (path) => ({ name: 'test.xml', body: `\n    <Fact path="${path}">\n      <Derived><Dollar>0</Dollar></Derived>\n    </Fact>\n  `, paths: [path] });
    expect(() => appendOverlays(upstream, [fact('/totalTax')])).toThrow('/totalTax is already defined; replacing a fact is a patch');
    expect(() => appendOverlays(upstream, [fact('/brandNew'), fact('/brandNew')])).toThrow('/brandNew is already defined');
    expect(() => appendOverlays(`${upstream}x`, [fact('/brandNew')])).toThrow('does not end as the build writes it');
    const dir = mkdtempSync(join(tmpdir(), 'pth-overlay-'));
    try {
      writeFileSync(join(dir, 'empty.xml'), '<FactDictionaryModule><Facts>\n</Facts></FactDictionaryModule>\n');
      expect(() => loadOverlays(dir)).toThrow('Overlay empty.xml: no facts');
      writeFileSync(join(dir, 'empty.xml'), '<FactDictionaryModule/>\n');
      expect(() => loadOverlays(dir)).toThrow('Overlay empty.xml: no <Facts> block');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('a derivation the trace can follow (T-ENG-08)', () => {
  const graph = buildGraph(shippedXml);
  const CITES = {
    'incomeLines.xml': { card: 'T-ENG-10', line: /Form 1040 line 3b \(draft 2026 form\)/ },
    'returnPayments.xml': { card: 'T-ENG-06', line: /Form 1040 line (25a|25b|25d|33|34|37) \(draft 2026 form\)/ },
  };
  it.each(overlays.map((o) => [o.name, o]))('%s: every fact resolves, cites its card, and the derived ones name their line', (name, overlay) => {
    for (const path of overlay.paths) {
      const fact = graph.facts.get(path);
      expect(fact.module).toBe(`overlay/${name}`);
      expect(fact.description, path).toContain(CITES[name].card);
      if (fact.kind === 'derived') expect(fact.description, path).toMatch(CITES[name].line);
    }
  });
  it('line 3b reaches box 1a through the two dividend inputs the adapter writes', () => {
    const reached = closure(graph, ['/totalOrdinaryDividends']);
    expect(['/ordinaryDividendsIncome', '/qualifiedDividendsIncome'].every((path) => reached.has(path))).toBe(true);
  });
  it('lines 34 and 37 reach the three withholding inputs, total tax and upstream payments', () => {
    const reached = closure(graph, ['/returnOverpayment', '/returnAmountOwed']);
    for (const path of ['/jobs/*/w2FederalIncomeTaxWithheld', '/interestFormsFederalIncomeTaxWithheld', '/dividendFormsFederalIncomeTaxWithheld',
      '/federalIncomeTaxWithheldTotal', '/returnTotalPayments', '/totalTax', '/totalPayments']) expect(reached.has(path), path).toBe(true);
  });
});

const filer = { age65OrOlder: false, blind: false, claimedOnAnotherReturn: false, hasValidSsn: true };
const noBox13 = { statutoryEmployee: false, retirementPlan: false, thirdPartySickPay: false };
const w2 = (id, box2) => ({ id, owner: 'primary', box1Wages: 3000000, box2FederalWithheld: box2, box3SsWages: 3000000, box4SsWithheld: 186000, box5MedicareWages: 3000000, box6MedicareWithheld: 43500, box12: [], box13: noBox13 });
const input = (w2s, intBox4 = 0, divBox4 = 0) => ({
  schemaVersion: 1, taxYear: 2026, filingStatus: 'single', primary: filer, dependents: { childTaxCreditChildren: 0, otherDependents: 0 }, w2s,
  f1099Int: [{ id: 'i', owner: 'primary', box1Interest: 10000, box4FederalWithheld: intBox4 }],
  f1099Div: [{ id: 'd', owner: 'primary', box1aOrdinary: 10000, box1bQualified: 0, box4FederalWithheld: divBox4 }],
});

describe('rounding: add with cents, round the total; 50 cents and up go to the next dollar (I1040-2025 p.23)', () => {
  it.each([
    ['two W-2s adding to x.50', [10025, 20025], 0, 0, '301.00', '0.00'],
    ['two W-2s adding to x.49', [10024, 20025], 0, 0, '300.00', '0.00'],
    ['1099-INT and 1099-DIV box 4 adding to 0.50', [0], 30, 20, '0.00', '1.00'],
    ['1099 box 4 adding to 0.49', [0], 29, 20, '0.00', '0.00'],
  ])('%s', (_, box2s, intBox4, divBox4, line25a, line25b) => {
    const { graph } = graphForTaxInput(engine, input(box2s.map((b, i) => w2(`w${i}`, b)), intBox4, divBox4));
    expect([getFact(graph, LINES.withholdingW2).value, getFact(graph, LINES.withholding1099).value]).toEqual([line25a, line25b]);
  });
});

const fixtures = readdirSync(new URL('../../../tests/fixtures/hand/', import.meta.url)).filter((n) => /^H\d+\.json$/.test(n)).sort()
  .map((n) => JSON.parse(readFileSync(new URL(`../../../tests/fixtures/hand/${n}`, import.meta.url), 'utf8')));
// One graph per fixture, built on first use and shared by the checks below.
const graphs = new Map();
const fixtureGraph = (fixture) => {
  if (!graphs.has(fixture.fixtureId)) graphs.set(fixture.fixtureId, graphForTaxInput(engine, fixture.input).graph);
  return graphs.get(fixture.fixtureId);
};
const refusedNow = (i) => i.w2s.some((w) => w.box12.some((b) => b.code === 'TP' || b.code === 'TT')) || i.f1099Div.some((d) => (d.box2aCapGainDistributions ?? 0) > 0);

describe("the verifier's fixtures the guard would not refuse", () => {
  const inScope = fixtures.filter((f) => !refusedNow(f.input));
  it.each(inScope.filter((f) => f.fixtureId !== 'H51').map((f) => [f.fixtureId, f]))('%s: lines 25a, 25b, 33, 34 and 37', (_, fixture) => {
    const graph = fixtureGraph(fixture);
    for (const [field, path] of Object.entries(LINES)) expect(cents(graph, path), `${field} ${path}`).toBe(BigInt(fixture.expected[field]));
  });
  it('H51: withholding agrees; payments and refund differ by exactly the additional child tax credit difference (T-ENG-15)', () => {
    const fixture = fixtures.find((f) => f.fixtureId === 'H51');
    const graph = fixtureGraph(fixture);
    const actcGap = cents(graph, '/additionalCtc') - BigInt(fixture.expected.additionalChildTaxCredit);
    expect(actcGap).not.toBe(0n);
    expect(cents(graph, LINES.withholdingW2)).toBe(BigInt(fixture.expected.withholdingW2));
    expect(cents(graph, LINES.withholding1099)).toBe(BigInt(fixture.expected.withholding1099));
    expect(cents(graph, LINES.totalPayments) - BigInt(fixture.expected.totalPayments)).toBe(actcGap);
    expect(cents(graph, LINES.refund) - BigInt(fixture.expected.refund)).toBe(actcGap);
    expect([cents(graph, LINES.amountOwed), BigInt(fixture.expected.amountOwed)]).toEqual([0n, 0n]);
  });
  it.each(fixtures.map((f) => [f.fixtureId, f]))('%s: lines 34 and 37 are never both above zero, and one is |33 - 24c|', (_, fixture) => {
    const graph = fixtureGraph(fixture);
    const [refund, owed] = [cents(graph, LINES.refund), cents(graph, LINES.amountOwed)];
    const gap = cents(graph, LINES.totalPayments) - cents(graph, '/totalTax');
    expect(refund > 0n && owed > 0n).toBe(false);
    expect(refund - owed).toBe(gap);
  });
});
