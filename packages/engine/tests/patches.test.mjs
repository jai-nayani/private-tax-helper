// T-ENG-16: the patch mechanism (rules-patches.json, D-99) and patch P-01, the standard
// deduction of a filer who can be claimed as a dependent. T-ENG-05: patch P-02, Schedule 1-A
// line 40 rounded. Offline and deterministic. Expected
// amounts come only from the verifier's hand fixtures (tests/fixtures/hand); no number here is
// taken from the engine.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { appendOverlays, applyPatches, loadOverlays, loadPatches, mergeUpstream, replacementFact, scenarioDictionary } from '../scripts/build-dictionary.mjs';
import { engineRoot, sha256 } from '../scripts/check-vendor.mjs';
import { readDictionary, readUpstreamDictionary } from '../scripts/read-dictionary.mjs';
import { loadEngine } from '../src/load.ts';
import { getFact } from '../src/facts.ts';
import { engineCents } from './irs-uat/checks.ts';
import { ROOTS } from '../../../tools/audit/audit.mjs';
import { buildGraph, closure, formula, repoRoot } from '../../../tools/audit/dictionary-graph.mjs';
import { graphForTaxInput } from '../src/adapter.ts';
import { computeReturn, engineInfoFromMeta } from '../src/compute.ts';
import { work } from '../../../tests/fixtures/hand/tools/rules.mjs';
import { buildHousehold, centsToString, loadPlan } from '../../../tools/audit/households.mjs';

const patches = loadPatches();
const shippedXml = readDictionary();
const upstreamXml = readUpstreamDictionary();
const meta = JSON.parse(readFileSync(join(engineRoot, 'dist/dictionary.meta.json'), 'utf8'));

// A two-fact dictionary in the merge's own format, for testing the mechanism on its own.
const toyUpstream = [
  '<FactDictionaryModule><Facts>',
  '<!-- module: a.xml -->',
  '    <Fact path="/x">\n      <Derived><Dollar>1</Dollar></Derived>\n    </Fact>',
  '<!-- module: b.xml -->',
  '    <Fact path="/y">\n      <Derived><Dependency path="/x"/></Derived>\n    </Fact>',
  '</Facts></FactDictionaryModule>',
].join('\n');
const toyFact = (path) => toyUpstream.slice(toyUpstream.indexOf(`<Fact path="${path}">`), toyUpstream.indexOf('</Fact>', toyUpstream.indexOf(`<Fact path="${path}">`)) + 7);
const toyPatch = (overrides = {}) => ({
  id: 'P-T', card: 'T-TEST', path: '/y', module: 'b.xml', upstreamFactSha256: sha256(toyFact('/y')),
  fact: '<Fact path="/y">\n      <Derived><Dollar>2</Dollar></Derived>\n    </Fact>', ...overrides,
});

describe('patch mechanism (D-99)', () => {
  it('swaps one fact, marks it, and undoing the swap gives the upstream text back', () => {
    const { xml, applied } = applyPatches(toyUpstream, [toyPatch()]);
    expect(xml).toContain('<!-- patch P-T (T-TEST): replaces upstream /y; see rules-patches.json -->');
    expect(xml).toContain('<Dollar>2</Dollar>');
    expect(xml).not.toContain('<Dependency path="/x"/>');
    expect(xml.replace(applied[0].inserted, applied[0].upstreamText)).toBe(toyUpstream);
  });
  it('stops when the upstream fact changed, is missing, is duplicated or sits in another module', () => {
    expect(() => applyPatches(toyUpstream, [toyPatch({ upstreamFactSha256: sha256('other') })])).toThrow('P-T: upstream /y has changed');
    expect(() => applyPatches(toyUpstream, [toyPatch({ path: '/z' })])).toThrow('P-T: no upstream fact /z');
    const doubled = toyUpstream.replace('</Facts>', `${toyFact('/y')}\n</Facts>`);
    expect(() => applyPatches(doubled, [toyPatch()])).toThrow('P-T: more than one fact /y');
    expect(() => applyPatches(toyUpstream, [toyPatch({ module: 'a.xml' })])).toThrow('P-T: /y is in b.xml, not a.xml');
  });
  it('stops on two patches for one path', () => {
    expect(() => applyPatches(toyUpstream, [toyPatch(), toyPatch({ id: 'P-U' })])).toThrow('P-U: a second patch for /y');
  });
  it('accepts a replacement module only if it holds exactly one fact with the patch path', () => {
    const module = (body) => `<?xml version="1.0"?>\n<FactDictionaryModule>\n  <Facts>\n${body}\n  </Facts>\n</FactDictionaryModule>\n`;
    const one = '    <Fact path="/y">\n      <Derived><Dollar>2</Dollar></Derived>\n    </Fact>';
    expect(replacementFact(module(one), toyPatch())).toBe(one.trim());
    expect(() => replacementFact(module(one.replace('/y', '/z')), toyPatch())).toThrow('must hold exactly one fact, /y');
    expect(() => replacementFact(module(`${one}\n${one}`), toyPatch())).toThrow('must hold exactly one fact, /y');
    expect(() => replacementFact('<Fact path="/y"/>', toyPatch())).toThrow('no <Facts> block');
  });
});

describe('the shipped dictionary', () => {
  it('is the upstream merge with each listed fact swapped, then the overlay appended, and nothing else changed', () => {
    const upstream = mergeUpstream();
    expect(upstream.xml).toBe(upstreamXml);
    expect(sha256(upstreamXml)).toBe(meta.upstreamSha256);
    const { xml, applied } = applyPatches(upstreamXml, patches);
    expect(appendOverlays(xml, loadOverlays())).toBe(shippedXml);
    expect(sha256(shippedXml)).toBe(meta.sha256);
    let undone = xml;
    for (const { inserted, upstreamText } of applied) undone = undone.replace(inserted, upstreamText);
    expect(undone).toBe(upstreamXml);
  });
  it('records every patch with its card, hashes and citations, and each listed test and fixture exists', () => {
    expect(meta.patches.map((p) => p.id)).toEqual(patches.map((p) => p.id));
    for (const patch of patches) {
      const recorded = meta.patches.find((p) => p.id === patch.id);
      expect(recorded).toEqual({
        id: patch.id, card: patch.card, path: patch.path, module: patch.module,
        upstreamFactSha256: patch.upstreamFactSha256, replacementSha256: sha256(patch.fact), citations: patch.citations,
      });
      expect(patch.fact).toContain(`Patch ${patch.id} (${patch.card})`);
      for (const test of patch.tests) expect(existsSync(join(repoRoot, test)), test).toBe(true);
      for (const id of patch.fixtures) expect(existsSync(join(repoRoot, `tests/fixtures/hand/${id}.json`)), id).toBe(true);
    }
  });
  it('reaches the upstream closure of the totals except where P-03 reads W-2 boxes 4 and 6: 739 facts and 127 inputs', () => {
    const shipped = buildGraph(shippedXml);
    const upstream = buildGraph(upstreamXml);
    const shippedClosure = closure(shipped, ROOTS);
    const upstreamClosure = closure(upstream, ROOTS);
    // P-01 and P-02 change no dependency the closure sees. P-03 (T-ENG-15) drops upstream's
    // estimate of the two taxes, with its two rates, and adds the two W-2 inputs.
    expect([...upstreamClosure].filter((p) => !shippedClosure.has(p)).sort())
      .toEqual(['/medicareEmployeeTaxRate', '/medicareTaxesWithheld', '/socialSecurityEmployeeTaxRate', '/socialSecurityTaxesWithheld']);
    expect([...shippedClosure].filter((p) => !upstreamClosure.has(p)).sort()).toEqual(['/jobs/*/w2MedicareTaxWithheld', '/jobs/*/w2SocialSecurityTaxWithheld']);
    expect(upstreamClosure.size).toBe(741);
    expect(shippedClosure.size).toBe(739);
    expect([...shippedClosure].filter((p) => shipped.facts.get(p).kind === 'writable')).toHaveLength(127);
  });
});

describe('P-01: standard deduction of a filer who can be claimed as a dependent (T-ENG-16)', () => {
  const p01 = patches.find((p) => p.id === 'P-01');

  it('reads earned income where upstream read total income, and changes nothing else', () => {
    const shipped = buildGraph(shippedXml).facts.get('/minimumStandardDeduction');
    const upstream = buildGraph(upstreamXml).facts.get('/minimumStandardDeduction');
    expect(shipped.deps.filter((d) => !upstream.deps.includes(d))).toEqual(['/earnedIncomeTotal']);
    expect(upstream.deps.filter((d) => !shipped.deps.includes(d))).toEqual(['/incomeTotal']);
    expect(p01.fact).toContain('Rev. Proc. 2025-32 section 3.14(2)');
    expect(p01.fact.replace('/earnedIncomeTotal', '/incomeTotal').replace(/<Description>[\s\S]*<\/Description>/, ''))
      .toBe(readUpstreamFact('/minimumStandardDeduction').replace(/<Description>[\s\S]*<\/Description>/, ''));
  });

  describe("on the verifier's dependent-filer fixtures", () => {
    const fixtures = handFixtures().filter((f) => f.input.primary.claimedOnAnotherReturn || f.input.spouse?.claimedOnAnotherReturn);
    const AMOUNTS = { agi: '/agi', standardDeduction: '/standardDeduction', totalDeductions: '/totalDeductions', taxableIncome: '/taxableIncome', totalTax: '/totalTax' };
    let shippedEngine;
    let upstreamEngine;
    beforeAll(() => {
      shippedEngine = loadEngine(shippedXml);
      upstreamEngine = loadEngine(upstreamXml);
    });

    it('are exactly the fixtures the patch lists', () => {
      expect(fixtures.map((f) => f.fixtureId)).toEqual(p01.fixtures);
    });
    it.each(p01.fixtures)('%s: the shipped rules give the expected AGI, deductions, taxable income and total tax', (id) => {
      const fixture = fixtures.find((f) => f.fixtureId === id);
      const values = run(shippedEngine, fixture, AMOUNTS);
      for (const [field, path] of Object.entries(AMOUNTS)) {
        expect(values[path], `${id} ${field} ${path}`).toEqual({ complete: true, cents: BigInt(fixture.expected[field]) });
      }
    });
    it('the upstream rules give the same amounts where the filer has only earned income, and a larger deduction for H68', () => {
      for (const fixture of fixtures) {
        const values = run(upstreamEngine, fixture, AMOUNTS);
        const unearned = fixture.expected.taxableInterest + fixture.expected.ordinaryDividends;
        for (const [field, path] of Object.entries(AMOUNTS)) {
          const matches = values[path].cents === BigInt(fixture.expected[field]);
          const changesWithDeduction = field !== 'agi';
          expect(matches, `${fixture.fixtureId} ${field}`).toBe(unearned === 0 || !changesWithDeduction);
        }
        if (unearned > 0) expect(values['/standardDeduction'].cents > BigInt(fixture.expected.standardDeduction)).toBe(true);
      }
    });
  });
});

describe('P-02: Schedule 1-A line 40 rounded before line 41 subtracts it (T-ENG-05)', () => {
  const p02 = patches.find((p) => p.id === 'P-02');
  const fact = (xml) => buildGraph(xml).facts.get('/phaseOutAmountSeniorDeduction');

  it('rounds the 6% product before multiplying by the number of people, and changes nothing else', () => {
    expect(formula(fact(upstreamXml))).toBe('Derived: Multiply(Dollar(0.06), /excessOverThresholdSeniorDeduction, /eligibleTaxpayersForSeniorDeduction)');
    expect(formula(fact(shippedXml))).toBe('Derived: Multiply(Round(Multiply(Dollar(0.06), /excessOverThresholdSeniorDeduction)), /eligibleTaxpayersForSeniorDeduction)');
    expect([...fact(shippedXml).deps].sort()).toEqual([...fact(upstreamXml).deps].sort());
    expect(p02.fact).toContain('Multiply line 39 by 6% (0.06)');
  });

  describe("on the verifier's fixtures where the phase-out applies", () => {
    const eligible = (person, ok) => Boolean(ok && person?.age65OrOlder && person.hasValidSsn);
    const people = (input) => Number(eligible(input.primary, true)) + Number(eligible(input.spouse, input.filingStatus === 'marriedFilingJointly'));
    const fixtures = handFixtures().filter((f) => people(f.input) > 0 && f.expected.seniorDeduction < people(f.input) * 600_000);
    let shippedEngine;
    beforeAll(() => {
      shippedEngine = loadEngine(shippedXml);
    });
    it('are exactly the fixtures the patch lists', () => {
      expect(fixtures.map((f) => f.fixtureId)).toEqual(p02.fixtures);
    });
    it.each(p02.fixtures)('%s: the senior deduction, total deductions, taxable income and total tax are the expected ones', (id) => {
      const fixture = fixtures.find((f) => f.fixtureId === id);
      const { graph } = graphForTaxInput(shippedEngine, fixture.input);
      const paths = { seniorDeduction: '/seniorDeduction', totalDeductions: '/totalDeductions', taxableIncome: '/taxableIncome', totalTax: '/totalTax' };
      for (const [field, path] of Object.entries(paths)) {
        const read = getFact(graph, path);
        expect({ complete: read.complete, cents: engineCents(String(read.value)) }, `${id} ${field}`).toEqual({ complete: true, cents: BigInt(fixture.expected[field]) });
      }
    });
  });
});

describe('P-03: Schedule 8812 line 21 from W-2 boxes 4 and 6 (T-ENG-15)', () => {
  const p03 = patches.find((p) => p.id === 'P-03');
  const fact = (xml) => buildGraph(xml).facts.get('/withheldFICA');
  const info = engineInfoFromMeta(meta, '0.0.0-test');
  const passGuard = () => ({ refusals: [], notices: [] });
  const CREDIT = ['additionalChildTaxCredit', 'totalPayments', 'refund', 'amountOwed'];
  let shippedEngine;
  let withoutP03;
  beforeAll(() => {
    shippedEngine = loadEngine(shippedXml);
    withoutP03 = loadEngine(appendOverlays(applyPatches(upstreamXml, patches.filter((p) => p.id !== 'P-03')).xml, loadOverlays()));
  });
  const amounts = (engine, input) => computeReturn(engine, input, info, passGuard).amounts;
  const line21 = (engine, input) => getFact(graphForTaxInput(engine, input).graph, '/withheldFICA').value;

  it('reads boxes 4 and 6 of every job where upstream estimated them from box 1, and only line 21 reads it', () => {
    expect(formula(fact(upstreamXml))).toBe('Derived: Add(/socialSecurityTaxesWithheld, /medicareTaxesWithheld)');
    expect(formula(fact(shippedXml))).toBe('Derived: Round(Add(CollectionSum(/jobs/*/w2SocialSecurityTaxWithheld), CollectionSum(/jobs/*/w2MedicareTaxWithheld)))');
    for (const xml of [upstreamXml, shippedXml]) {
      expect([...buildGraph(xml).facts.values()].filter((f) => f.deps.includes('/withheldFICA')).map((f) => f.path)).toEqual(['/additionalMedicareTaxAndFICA']);
    }
    expect(p03.fact).toContain('Form(s) W-2, boxes 4 and 6');
  });
  it('the IRS scenarios run on the shipped dictionary with only this fact left as upstream, since they have no boxes 4 and 6 (D-116)', () => {
    expect(patches.filter((p) => p.irsScenariosUseUpstream !== undefined).map((p) => p.id)).toEqual(['P-03']);
    const scenarios = scenarioDictionary(upstreamXml);
    expect(formula(fact(scenarios))).toBe(formula(fact(upstreamXml)));
    expect(applyPatches(scenarios, [p03]).xml).toBe(shippedXml);
  });
  it('a patch that keeps the upstream fact for the IRS scenarios must say why', () => {
    const dir = mkdtempSync(join(tmpdir(), 'patches-'));
    try {
      mkdirSync(join(dir, 'rules-patches'));
      copyFileSync(join(engineRoot, p03.replacement), join(dir, p03.replacement));
      const { fact: _, ...entry } = p03;
      writeFileSync(join(dir, 'rules-patches.json'), JSON.stringify({ patches: [{ ...entry, irsScenariosUseUpstream: ' ' }] }));
      expect(() => loadPatches(join(dir, 'rules-patches.json'))).toThrow('Patch P-03: "irsScenariosUseUpstream" must give the reason');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  describe("on the verifier's fixtures with three or more children", () => {
    const fixtures = handFixtures().filter((f) => !f.tags.includes('scopePending') && f.input.dependents.childTaxCreditChildren >= 3);
    it('are exactly the fixtures the patch lists', () => {
      expect(fixtures.map((f) => f.fixtureId)).toEqual(p03.fixtures);
    });
    it.each(p03.fixtures)('%s: the credit, total payments, refund and amount owed are the expected ones', (id) => {
      const fixture = fixtures.find((f) => f.fixtureId === id);
      const got = amounts(shippedEngine, fixture.input);
      for (const field of CREDIT) expect(got[field], `${id} ${field}`).toBe(fixture.expected[field]);
    });
    it('without P-03, H51 (Part II-B, a pre-tax deferral) gets the smaller credit and H21 (Part II-A decides) the same', () => {
      const h51 = fixtures.find((f) => f.fixtureId === 'H51');
      const h21 = fixtures.find((f) => f.fixtureId === 'H21');
      expect(amounts(withoutP03, h51.input).additionalChildTaxCredit).toBeLessThan(h51.expected.additionalChildTaxCredit);
      expect(amounts(withoutP03, h21.input).additionalChildTaxCredit).toBe(h21.expected.additionalChildTaxCredit);
    });
  });

  describe("against the verifier's return (work()) where line 21 decides the credit", () => {
    const h51 = () => structuredClone(handFixtures().find((f) => f.fixtureId === 'H51').input);
    const withBoxes = (box4, box6) => {
      const input = h51();
      Object.assign(input.w2s[0], { box4SsWithheld: box4, box6MedicareWithheld: box6 });
      return input;
    };
    it('boxes 4 and 6 are added with their cents and the total is rounded once: 1,800.49 gives 1,800 and 1,800.50 gives 1,801', () => {
      const credits = [];
      for (const input of [withBoxes(125_000, 55_049), withBoxes(125_000, 55_050)]) {
        const { x, L } = work(input);
        expect(L.s8812.partIIB).toBe(true);
        expect(amounts(shippedEngine, input).additionalChildTaxCredit).toBe(x.additionalChildTaxCredit);
        expect(line21(shippedEngine, input)).toBe(`${L.s8812.l21 / 100}.00`);
        credits.push(x.additionalChildTaxCredit);
      }
      expect(credits[1] - credits[0]).toBe(100);
    });
    it('on a joint return both spouses\' boxes count', () => {
      const input = h51();
      const [w2] = input.w2s;
      Object.assign(input, { filingStatus: 'marriedFilingJointly', spouse: { ...input.primary } });
      input.w2s = [
        { ...w2, box4SsWithheld: 60_000, box6MedicareWithheld: 14_000 },
        { ...w2, id: 'w2-spouse', owner: 'spouse', box1Wages: 0, box2FederalWithheld: 0, box3SsWages: 1_000_000, box4SsWithheld: 62_000, box5MedicareWages: 1_000_000, box6MedicareWithheld: 14_500, box12: [] },
      ];
      const { x, L } = work(input);
      expect(L.s8812.partIIB).toBe(true);
      expect(L.s8812.l21).toBe(150_500);
      expect(amounts(shippedEngine, input).additionalChildTaxCredit).toBe(x.additionalChildTaxCredit);
      expect(line21(shippedEngine, input)).toBe('1505.00');
    });
    it('box 1 no longer moves line 21; upstream\'s estimate did', () => {
      const higher = h51();
      higher.w2s[0].box1Wages += 100_000;
      expect(line21(shippedEngine, higher)).toBe(line21(shippedEngine, h51()));
      expect(line21(withoutP03, higher)).not.toBe(line21(withoutP03, h51()));
    });
  });
});

function readUpstreamFact(path) {
  const start = upstreamXml.indexOf(`<Fact path="${path}">`);
  return upstreamXml.slice(start, upstreamXml.indexOf('</Fact>', start) + '</Fact>'.length);
}

function handFixtures() {
  const dir = join(repoRoot, 'tests/fixtures/hand');
  return readdirSync(dir).filter((name) => /^H\d+\.json$/.test(name)).sort()
    .map((name) => JSON.parse(readFileSync(join(dir, name), 'utf8')));
}

// Strict mapping of the few input shapes these fixtures use onto the T-ENG-04 input plan
// (D-96 pins). It is not the adapter (T-ENG-03): it refuses every field it does not handle, so a
// fixture can never be read wrongly by accident.
function only(object, keys, where) {
  const extra = Object.keys(object).filter((k) => !keys.includes(k));
  if (extra.length > 0) throw new Error(`${where}: this test mapping does not handle ${extra.join(', ')}`);
}
function householdFor(fixture) {
  const input = fixture.input;
  const id = fixture.fixtureId;
  only(input, ['schemaVersion', 'taxYear', 'filingStatus', 'primary', 'dependents', 'w2s', 'f1099Int', 'f1099Div'], id);
  if (input.schemaVersion !== 1 || input.taxYear !== 2026 || input.filingStatus !== 'single') throw new Error(`${id}: only single 2026 returns`);
  only(input.primary, ['age65OrOlder', 'blind', 'claimedOnAnotherReturn', 'hasValidSsn'], `${id} primary`);
  if (input.primary.age65OrOlder) throw new Error(`${id}: this test mapping does not handle the senior deduction`);
  only(input.dependents, ['childTaxCreditChildren', 'otherDependents'], `${id} dependents`);
  const sum = (items, read) => items.reduce((total, item) => total + read(item), 0);
  for (const w2 of input.w2s) {
    only(w2, ['id', 'owner', 'box1Wages', 'box2FederalWithheld', 'box3SsWages', 'box4SsWithheld', 'box5MedicareWages', 'box6MedicareWithheld', 'box12', 'box13'], `${id} ${w2.id}`);
    if (w2.owner !== 'primary' || w2.box12.length > 0 || Object.values(w2.box13).some(Boolean)) throw new Error(`${id} ${w2.id}: not handled`);
  }
  for (const form of input.f1099Int ?? []) only(form, ['id', 'owner', 'box1Interest'], `${id} ${form.id}`);
  for (const form of input.f1099Div ?? []) only(form, ['id', 'owner', 'box1aOrdinary', 'box1bQualified'], `${id} ${form.id}`);
  const div = input.f1099Div ?? [];
  return {
    scalars: {
      '/filingStatus': 'single',
      '/primaryFilerAge65OrOlder': input.primary.age65OrOlder,
      '/primaryFilerIsBlind': input.primary.blind,
      '/primaryFilerIsClaimedOnAnotherReturn': input.primary.claimedOnAnotherReturn,
      '/secondaryFilerAge65OrOlder': false,
      '/secondaryFilerIsBlind': false,
      '/secondaryFilerIsClaimedOnAnotherReturn': false,
      '/primaryTaxpayerElectsForSeniorDeduction': false,
      '/secondaryTaxpayerElectsForSeniorDeduction': false,
      '/ctcEligibleDependents': input.dependents.childTaxCreditChildren,
      '/odcEligibleDependents': input.dependents.otherDependents,
      '/taxableInterestIncome': centsToString(sum(input.f1099Int ?? [], (f) => f.box1Interest)),
      '/taxExemptInterestIncome': '0',
      // AGENTS.md Always 4: ordinary = box 1a - box 1b, qualified = box 1b.
      '/ordinaryDividendsIncome': centsToString(sum(div, (f) => f.box1aOrdinary - f.box1bQualified)),
      '/qualifiedDividendsIncome': centsToString(sum(div, (f) => f.box1bQualified)),
      '/longTermCapitalGainsIncome': '0',
    },
    jobs: input.w2s.map((w2, index) => ({
      id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      values: { filerAssignment: 'self', yearToDateIncome: centsToString(w2.box1Wages), qualifiedTipIncome: '0', overtimeCompensationTotal: '0' },
    })),
  };
}
function run(engine, fixture, amounts) {
  const graph = buildHousehold(engine, loadPlan(), householdFor(fixture));
  const values = {};
  for (const path of Object.values(amounts)) {
    const fact = getFact(graph, path);
    values[path] = { complete: fact.complete, cents: engineCents(String(fact.value)) };
  }
  return values;
}
