// T-ENG-07: the scope guard (D-112). Offline and deterministic. The rules are checked against the
// verifier's tables (docs/RESEARCH/SCOPE_2026_CHECKED.md) and closure-inputs.json; each acting
// rule is shown to fire on a household with only its item, and not at its boundary. Synthetic,
// obviously fake households only (AGENTS.md Never 11). No expected tax amount is written here:
// the AGI comparison is with the verifier's hand fixtures (D-65).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { schema, SCREENING_KEYS, validateEngineOutput, validateTaxInput, W2_BOX12_CODES_2026 } from '../../contracts/src/index.ts';
import { computeReturn, engineInfoFromMeta } from '../src/compute.ts';
import { traceReturn } from '../src/trace.ts';
import { loadEngine } from '../src/load.ts';
import {
  checkRules, findingCode, guardAgiCents, matches, SCOPE_RULES, scopeGuard, ScopeGuardError, ScopeRulesError,
} from '../src/scope-guard.ts';
import { NO_SCREENING, withNoScreening } from '../../../tests/support/screening.mjs';
import { engineRoot } from '../scripts/check-vendor.mjs';
import { readDictionary } from '../scripts/read-dictionary.mjs';

const repo = new URL('../../../', import.meta.url);
const text = (path) => readFileSync(new URL(path, repo), 'utf8');
const closureRows = JSON.parse(readFileSync(join(engineRoot, 'closure-inputs.json'), 'utf8')).rows;
const info = engineInfoFromMeta(JSON.parse(readFileSync(join(engineRoot, 'dist/dictionary.meta.json'), 'utf8')), '0.0.0-test');
// Any use of these fails the test: a refused input must never reach the engine or the trace reader.
const untouchable = new Proxy({}, { get: (_, property) => { throw new Error(`the engine was used (${String(property)})`); } });
const noDictionary = new Proxy({}, { get: (_, property) => { throw new Error(`the trace dictionary was used (${String(property)})`); } });
const acting = SCOPE_RULES.filter((rule) => rule.class !== null);
const ruleById = new Map(SCOPE_RULES.map((rule) => [rule.id, rule]));
const codes = (findings) => findings.map((finding) => finding.code);
const LETTERS = { R: 'refuse', C: 'conservative', K: 'check', I: 'informational' };

/** The verifier's rows: every table of Parts A and B, and the Part D question 4 table, as [id, class cell]. */
function verifierRows() {
  const lines = text('docs/RESEARCH/SCOPE_2026_CHECKED.md').split('\n');
  const start = (heading) => lines.findIndex((line) => line.startsWith(heading));
  const sections = [[start('## Part A.'), start('## Part C.')], [start('### D.4 '), start('## Part E.')]];
  const rows = [];
  for (const [from, to] of sections) {
    expect([from, to].every((i) => i >= 0)).toBe(true);
    let inTable = false;
    for (const line of lines.slice(from, to)) {
      if (!line.startsWith('|')) { inTable = false; continue; }
      const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
      if (cells[0] === 'Id') { expect(cells[2]).toBe('Class'); inTable = true; continue; }
      if (inTable && !/^-+$/.test(cells[0])) rows.push([cells[0], cells[2]]);
    }
  }
  return rows;
}

// A household that triggers no rule but the standing ones: single, 70,000 of wages on one W-2
// whose boxes 3 to 6 follow box 1 at the 2026 rates, no 1099, no dependents, every answer no.
const BOX13 = Object.freeze({ statutoryEmployee: false, retirementPlan: false, thirdPartySickPay: false });
function w2(id, owner, box1, changes = {}) {
  const box3 = Math.min(box1, 18_450_000);
  return {
    id, owner, box1Wages: box1, box2FederalWithheld: 0, box3SsWages: box3, box4SsWithheld: Math.floor((box3 * 62 + 500) / 1000),
    box5MedicareWages: box1, box6MedicareWithheld: Math.floor((box1 * 145 + 5000) / 10000), box12: [], box13: { ...BOX13 }, ...changes,
  };
}
const filer = (changes = {}) => ({ age65OrOlder: false, blind: false, claimedOnAnotherReturn: false, hasValidSsn: true, ...changes });
function household(changes = {}) {
  return {
    schemaVersion: 1, taxYear: 2026, filingStatus: 'single', primary: filer(), dependents: { childTaxCreditChildren: 0, otherDependents: 0 },
    w2s: [w2('w-1', 'primary', 7_000_000)], f1099Int: [], f1099Div: [], screening: { ...NO_SCREENING }, ...changes,
  };
}
const joint = (w2s, changes = {}) => household({ filingStatus: 'marriedFilingJointly', spouse: filer(), w2s, ...changes });
const answers = (keys) => ({ ...NO_SCREENING, ...Object.fromEntries(keys.map((key) => [key, true])) });
const interest = (boxes) => ({ id: 'i-1', owner: 'primary', box1Interest: 0, ...boxes });
const dividends = (boxes) => ({ id: 'd-1', owner: 'primary', box1aOrdinary: 0, box1bQualified: 0, ...boxes });
const code = (letters, amount) => [w2('w-1', 'primary', 7_000_000, { box12: [{ code: letters, amount }] })];

// The standing statements depend on the whole household (H-17, H-20, H-21); they are tested on their own.
const STANDING = new Set(['H-17-POSSIBLE', 'H-17-NOT', 'H-20', 'H-21']);
const found = (input) => {
  const { refusals, notices } = scopeGuard(input);
  return [...refusals, ...notices].filter((finding) => !STANDING.has(finding.code));
};

/**
 * For each acting rule: a household with only its item, the household at the boundary (it must
 * not fire), and any other rule the item cannot help but trigger. Simple detections (an answer, a
 * box, a code, a checkbox, a filing status) take their trigger from the rule, one cent above its
 * amount; the computed checks are written out.
 */
const COMPUTED_TRIGGERS = {
  'D-101c': {
    fires: household({ primary: filer({ hasValidSsn: false }), dependents: { childTaxCreditChildren: 1, otherDependents: 0 } }),
    quiet: joint([w2('w-1', 'primary', 7_000_000)], { primary: filer({ hasValidSsn: false }), dependents: { childTaxCreditChildren: 1, otherDependents: 0 } }),
  },
  // AGI 190,000 of wages plus 10,000.50 of interest, rounded to 10,001 (D-105): 200,001.
  'H-01/agi': {
    fires: household({ w2s: [w2('w-1', 'primary', 19_000_000)], f1099Int: [interest({ box1Interest: 1_000_050 })] }),
    quiet: household({ w2s: [w2('w-1', 'primary', 19_000_000)], f1099Int: [interest({ box1Interest: 1_000_049 })] }),
  },
  'H-01/box5': {
    fires: household({ w2s: [w2('w-1', 'primary', 19_000_000, { box5MedicareWages: 20_000_001, box6MedicareWithheld: 290_000 })] }),
    quiet: household({ w2s: [w2('w-1', 'primary', 19_000_000, { box5MedicareWages: 20_000_000, box6MedicareWithheld: 290_000 })] }),
  },
  'H-01/box5joint': {
    fires: joint([w2('w-1', 'primary', 13_000_001), w2('w-2', 'spouse', 12_000_000)]),
    quiet: joint([w2('w-1', 'primary', 13_000_000), w2('w-2', 'spouse', 12_000_000)]),
  },
  // Box 6 for 70,000 is 1,015.00; the tolerance is 1.00 (D-111).
  'H-01/box6': {
    fires: household({ w2s: [w2('w-1', 'primary', 7_000_000, { box6MedicareWithheld: 101_601 })] }),
    quiet: household({ w2s: [w2('w-1', 'primary', 7_000_000, { box6MedicareWithheld: 101_600 })] }),
  },
  'H-05': {
    fires: household({ screening: answers(['youngFilerOrStudent']), f1099Int: [interest({ box1Interest: 270_001 })] }),
    quiet: household({ screening: answers(['youngFilerOrStudent']), f1099Int: [interest({ box1Interest: 270_000 })] }),
  },
  'H-19c/codes': {
    fires: household({ w2s: [w2('w-1', 'primary', 4_025_000, { box12: [{ code: 'D', amount: 100_000 }] })] }),
    quiet: household({ w2s: [w2('w-1', 'primary', 4_025_100, { box12: [{ code: 'D', amount: 100_000 }] })] }),
  },
  // Box 3 above the wage base of 184,500 (box 4 still 6.2% of it).
  'W2-3': {
    fires: household({ w2s: [w2('w-1', 'primary', 19_000_000, { box3SsWages: 18_450_001 })] }),
    quiet: household({ w2s: [w2('w-1', 'primary', 19_000_000, { box3SsWages: 18_450_000 })] }),
  },
  // Box 4 for 70,000 is 4,340.00; the tolerance is 1.00.
  'W2-4': {
    fires: household({ w2s: [w2('w-1', 'primary', 7_000_000, { box4SsWithheld: 434_101 })] }),
    quiet: household({ w2s: [w2('w-1', 'primary', 7_000_000, { box4SsWithheld: 434_100 })] }),
  },
  'W2-4/one': {
    fires: household({ w2s: [w2('w-1', 'primary', 19_000_000, { box4SsWithheld: 1_143_901 })] }),
    quiet: household({ w2s: [w2('w-1', 'primary', 19_000_000, { box4SsWithheld: 1_143_900 })] }),
  },
  'W2-4/excess': {
    fires: household({ w2s: [w2('w-1', 'primary', 10_000_000), w2('w-2', 'primary', 9_000_000)] }),
    quiet: household({ w2s: [w2('w-1', 'primary', 10_000_000), w2('w-2', 'primary', 8_449_000)] }),
  },
  // Box 5 below boxes 3 and 7 cannot happen without box 7 (W2-7) or box 3 above box 5 (W2-3).
  'W2-5': {
    fires: household({ w2s: [w2('w-1', 'primary', 7_000_000, { box7SsTips: 1 })] }),
    quiet: household({ w2s: [w2('w-1', 'primary', 7_000_000, { box7SsTips: 1, box5MedicareWages: 7_000_001 })] }),
    also: ['W2-7'],
  },
  'W2-12-D': {
    fires: household({ w2s: code('D', 2_450_001) }),
    quiet: household({ w2s: code('D', 2_450_000) }),
  },
  'W2-12-D/catchup': {
    fires: household({ primary: filer({ age65OrOlder: true, seniorDeductionEligible: false }), w2s: code('AA', 3_250_000) }),
    quiet: household({ primary: filer({ age65OrOlder: true, seniorDeductionEligible: false }), w2s: code('AA', 2_450_000) }),
  },
  'W2-12-D/simple': {
    fires: household({ w2s: code('S', 1_700_001) }),
    quiet: household({ w2s: code('S', 1_700_000) }),
  },
  'W2-12-D/simplecatchup': {
    fires: household({ primary: filer({ age65OrOlder: true, seniorDeductionEligible: false }), w2s: code('S', 2_100_000) }),
    quiet: household({ primary: filer({ age65OrOlder: true, seniorDeductionEligible: false }), w2s: code('S', 1_700_000) }),
  },
  'W2-12-V': {
    fires: household({ w2s: code('V', 7_000_001) }),
    quiet: household({ w2s: code('V', 7_000_000) }),
  },
  'W2-12-other': {
    fires: household({ w2s: code('XZ', 1) }),
    quiet: household({ w2s: code('Y', 1) }),
  },
  'DIV-3/basis': {
    fires: household({ screening: answers(['nondividendBasisUsedUp']), f1099Div: [dividends({ box3Nondividend: 1 })] }),
    quiet: household({ screening: answers(['nondividendBasisUsedUp']), f1099Div: [dividends({})] }),
    also: ['DIV-3'],
  },
  'B-18': {
    fires: household({ screening: answers(['publicBenefitNotConfirmed']), dependents: { childTaxCreditChildren: 1, otherDependents: 0 } }),
    quiet: household({ screening: answers(['publicBenefitNotConfirmed']) }),
  },
};
// Simple detections whose trigger needs a second change to stay valid or alone.
const SIMPLE_EXTRA = {
  // Box 7 above zero with box 5 raised to match, so box 5 is not below boxes 3 and 7 (W2-5).
  'W2-7': (amount) => household({ w2s: [w2('w-1', 'primary', 7_000_000, { box7SsTips: amount, box5MedicareWages: 7_000_000 + amount })] }),
};
function simpleTrigger(rule, delta) {
  const d = rule.detect;
  const amount = (d.above ?? 0) + delta;
  if (SIMPLE_EXTRA[rule.id]) return SIMPLE_EXTRA[rule.id](amount);
  if (d.screening !== undefined) return household({ screening: answers(delta > 0 ? [d.screening] : []) });
  if (d.filingStatus !== undefined) return household({ filingStatus: delta > 0 ? d.filingStatus[0] : 'headOfHousehold' });
  if (d.w2 !== undefined) return household({ w2s: [w2('w-1', 'primary', 7_000_000, { [d.w2]: amount })] });
  if (d.w2Code !== undefined) return household({ w2s: code(d.w2Code[0], amount) });
  if (d.w2Box13 !== undefined) return household({ w2s: [w2('w-1', 'primary', 7_000_000, { box13: { ...BOX13, [d.w2Box13]: delta > 0 } })] });
  if (d.int !== undefined) return household({ f1099Int: [interest({ [d.int]: amount })] });
  if (d.div !== undefined) return household({ f1099Div: [dividends({ [d.div]: amount })] });
  return undefined;
}
const triggers = acting.filter((rule) => !rule.detect.always && !rule.id.startsWith('H-17/')).map((rule) => {
  const computed = COMPUTED_TRIGGERS[rule.id];
  if (rule.detect.computed !== undefined) return [rule, computed];
  return [rule, { fires: simpleTrigger(rule, 1), quiet: simpleTrigger(rule, 0) }];
});

describe('the rules against the verifier\'s tables (SCOPE_2026_CHECKED.md)', () => {
  const rows = verifierRows();
  it('reads every row of Parts A and B and of the D.4 table, each id once', () => {
    const ids = rows.map(([id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
    // Part A 118 rows (its Counts section), Part B 27, D.4 4.
    expect(ids.length).toBe(118 + 27 + 4);
  });
  it('every row has its rules: one per thing the guard detects (the id, or the id and a sub-id), and every rule\'s row is a verifier row', () => {
    const rowIds = new Set(rows.map(([id]) => id));
    const withRow = SCOPE_RULES.filter((rule) => rule.row !== undefined);
    expect(new Set(withRow.map((rule) => rule.row))).toEqual(rowIds);
    for (const rule of withRow) expect(rule.id === rule.row || rule.id.startsWith(`${rule.row}/`), rule.id).toBe(true);
    // The decisions the verifier's tables do not hold: D-44's filing statuses and D-101 (c).
    expect(SCOPE_RULES.filter((rule) => rule.row === undefined).map((rule) => rule.id)).toEqual(['D-44/mfs', 'D-44/qss', 'D-101c']);
  });
  it('each rule keeps the verifier\'s class cell verbatim', () => {
    const cell = new Map(rows);
    for (const rule of SCOPE_RULES.filter((r) => r.row !== undefined)) expect([rule.id, rule.verifierClass]).toEqual([rule.id, cell.get(rule.row)]);
  });
  // Where a rule's class is not one the verifier's cell names, a decision says why.
  const DECIDED = {
    'W2-12-Q': 'D-111: code Q stays refused until the combat pay election is screened',
    'W2-12-II': 'D-111: code II stays refused until the Medicaid waiver choice is screened',
    'H-17/not': 'D-46: when the credit cannot apply, the standing "not calculated" statement',
  };
  it('every acting rule has a class its verifier cell names, or a decision for it', () => {
    const decided = [];
    for (const rule of acting.filter((r) => r.row !== undefined)) {
      const named = new Set([...rule.verifierClass.matchAll(/\b([RCKI])\b/g)].map((m) => LETTERS[m[1]]));
      if (!named.has(rule.class)) decided.push(rule.id);
    }
    expect(decided.sort()).toEqual(Object.keys(DECIDED).sort());
    expect(['W2-12-Q', 'W2-12-II'].map((id) => ruleById.get(id).class)).toEqual(['refuse', 'refuse']);
  });
  it('the rules that refuse are exactly these 61: relaxing any of them needs a decision and this list changed with it', () => {
    // The verifier's cells name R for these, alone or with another class; D-111 keeps Q and II;
    // D-115 adds the SIMPLE limit. A test that read each rule's class from the file it tests
    // could not see a refusal turned into a notice.
    expect(acting.filter((rule) => rule.class === 'refuse').map((rule) => rule.id)).toEqual([
      'D-44/mfs', 'D-44/qss', 'D-101c', 'H-01/agi', 'H-01/box5', 'H-01/box5joint', 'H-01/box6', 'H-04', 'H-05', 'H-06', 'H-07',
      'H-08', 'H-09', 'H-10', 'H-11', 'H-12', 'H-13', 'H-14', 'H-15a', 'H-15b', 'H-15c', 'H-15d', 'W2-8', 'W2-10', 'W2-11',
      'W2-12-A', 'W2-12-B', 'W2-12-D', 'W2-12-D/simple', 'W2-12-K', 'W2-12-M', 'W2-12-N', 'W2-12-Q', 'W2-12-R', 'W2-12-T',
      'W2-12-W', 'W2-12-Z', 'W2-12-II', 'W2-12-TP', 'W2-12-TT', 'W2-12-other', 'W2-13-statutory', 'W2-14a', 'INT-9', 'INT-10',
      'DIV-2a', 'DIV-2b', 'DIV-2c', 'DIV-2d', 'DIV-3/basis', 'DIV-9', 'DIV-10', 'DIV-13', 'B-10', 'B-13', 'B-15', 'B-16', 'B-17',
      'B-18', 'B-20c', 'B-22',
    ]);
  });
  it('a row whose cell is R alone is refused by its own rule or by the rule it names', () => {
    for (const [id, cell] of rows.filter(([, c]) => /^R\b/.test(c) && !/[CKI]\b/.test(c))) {
      const own = SCOPE_RULES.filter((rule) => rule.row === id);
      const named = own.flatMap((rule) => (rule.class === null ? [...(rule.notActedOn.match(/[A-Z][A-Z0-9]*(?:-[A-Za-z0-9]+)+(?:\/[a-z0-9]+)?/g) ?? [])] : []));
      const refusing = [...own, ...named.map((n) => ruleById.get(n))].filter((rule) => rule?.class === 'refuse');
      // W2-C, a corrected form, is refused at intake (T-INT-08), not by the guard.
      if (id === 'W2-C') { expect(own[0].notActedOn).toMatch(/^Intake only/); continue; }
      expect(refusing.length, `${id} (${cell})`).toBeGreaterThan(0);
    }
  });
  it('a rule that does not act says why, and a rule it names as covering it acts', () => {
    for (const rule of SCOPE_RULES.filter((r) => r.class === null)) {
      expect(rule.notActedOn, rule.id).toMatch(/^(Covered by |Covered: |Covered, |Informational: nothing to detect\.|Not in TaxInput|Intake only)/);
      const covering = rule.notActedOn.startsWith('Covered by ') ? rule.notActedOn.slice('Covered by '.length).split('.')[0].split(', ') : [];
      for (const id of covering) expect([rule.id, id, ruleById.get(id)?.class ?? null]).not.toEqual([rule.id, id, null]);
      if (rule.notActedOn.startsWith('Informational')) expect(rule.verifierClass, rule.id).toMatch(/^I\b/);
      if (/^Covered: |^Covered, /.test(rule.notActedOn)) expect(rule.verifierClass, rule.id).toMatch(/^covered\b/);
    }
  });
  it('every rule cites its source, and every acting rule has what and why for the user', () => {
    for (const rule of SCOPE_RULES) expect(rule.source.length, rule.id).toBeGreaterThan(0);
    for (const rule of acting) expect([rule.what.length > 0, rule.why.length > 0], rule.id).toEqual([true, true]);
  });
});

describe('the rules against the other tables', () => {
  it('every closure input whose fixed value rests on the guard (refused, conservative, unclassified) is guarded by an acting rule of a class that makes it true', () => {
    const guardedBy = new Map();
    for (const rule of acting) for (const path of rule.guards ?? []) guardedBy.set(path, [...(guardedBy.get(path) ?? []), rule.class]);
    const paths = new Set(closureRows.map((row) => row.path));
    for (const rule of SCOPE_RULES) for (const path of rule.guards ?? []) expect([rule.id, paths.has(path)]).toEqual([rule.id, true]);
    const resting = closureRows.filter((row) => ['refused', 'conservative', 'unclassified'].includes(row.basis));
    expect(resting.length).toBe(23 + 22 + 9);
    for (const row of resting) {
      const classes = guardedBy.get(row.path) ?? [];
      const enough = row.basis === 'refused' ? ['refuse'] : ['refuse', 'conservative'];
      expect([row.path, classes.some((c) => enough.includes(c))]).toEqual([row.path, true]);
    }
  });
  it('every screening answer is read by exactly one acting rule, and every rule reads an answer the contract has', () => {
    const readers = new Map(SCREENING_KEYS.map((key) => [key, []]));
    for (const rule of acting) {
      const key = rule.detect.screening;
      if (key === undefined) continue;
      expect([rule.id, readers.has(key)]).toEqual([rule.id, true]);
      readers.get(key).push(rule.id);
    }
    for (const [key, ids] of readers) expect([key, ids.length]).toEqual([key, 1]);
  });
  it('each screening answer\'s description in the contract names its rule\'s row', () => {
    const properties = schema.$defs.Screening.properties;
    for (const rule of acting.filter((r) => r.detect.screening !== undefined)) {
      expect([rule.id, properties[rule.detect.screening].description.includes(rule.row ?? rule.id)]).toEqual([rule.id, true]);
    }
  });
  it('W2-12-other knows exactly the 2026 box 12 codes of the contract', () => {
    expect(ruleById.get('W2-12-other').detect.codes2026).toEqual([...W2_BOX12_CODES_2026]);
  });
  it('every threshold appears in THRESHOLDS_2026.md, the verifier\'s rows or its answers to the guard\'s questions, as written there', () => {
    const sources = text('docs/RESEARCH/THRESHOLDS_2026.md') + text('docs/RESEARCH/SCOPE_2026_CHECKED.md') + text('docs/RESEARCH/TIPS_OVERTIME_2026.md');
    const dollars = (n) => n.toLocaleString('en-US');
    const written = [];
    for (const rule of acting) {
      for (const [key, value] of Object.entries(rule.detect)) {
        const values = typeof value === 'number' ? [value] : (value && typeof value === 'object' && !Array.isArray(value) ? Object.values(value) : []);
        for (const v of values) {
          if (/dollars$/i.test(key) || key === 'above' && rule.detect.w2Code?.[0] === 'G') written.push([rule.id, key, dollars(/above/.test(key) ? v / 100 : v)]);
          else if (key === 'maximumCents') written.push([rule.id, key, dollars(v / 100)]);
          else if (key === 'basisPoints') written.push([rule.id, key, `${v / 100}%`]);
        }
      }
    }
    expect(written.length).toBeGreaterThan(15);
    for (const [id, key, shown] of written) expect([id, key, shown, sources.includes(shown)]).toEqual([id, key, shown, true]);
  });
  it('finding codes follow the contract\'s pattern and are unique', () => {
    const pattern = new RegExp(schema.$defs.Finding.properties.code.pattern);
    const all = SCOPE_RULES.map((rule) => findingCode(rule.id));
    for (const c of all) expect(c).toMatch(pattern);
    expect(new Set(all).size).toBe(all.length);
    expect(findingCode('W2-12-D/catchup')).toBe('W2-12-D-CATCHUP');
  });
});

describe('each acting rule on a household with only its item', () => {
  it('every acting rule but the standing ones has a trigger, and the quiet household triggers nothing', () => {
    expect(triggers.every(([, t]) => t?.fires !== undefined && t.quiet !== undefined)).toBe(true);
    expect(found(household())).toEqual([]);
    for (const [rule, { fires, quiet }] of triggers) {
      expect([rule.id, validateTaxInput(fires), validateTaxInput(quiet)]).toEqual([rule.id, [], []]);
    }
  });
  it.each(triggers.map(([rule, t]) => [rule.id, rule, t]))('%s fires on its item, alone, and not at its boundary', (_, rule, { fires, quiet, also = [] }) => {
    const code = findingCode(rule.id);
    const findings = found(fires);
    expect(codes(findings).sort()).toEqual([code, ...also.map(findingCode)].sort());
    const finding = findings.find((f) => f.code === code);
    expect(finding).toMatchObject({ class: rule.class, what: rule.what, why: rule.why });
    const { refusals } = scopeGuard(fires);
    expect(codes(refusals).includes(code)).toBe(rule.class === 'refuse');
    expect(codes(found(quiet)).includes(code)).toBe(false);
  });
  it.each(triggers.filter(([rule]) => rule.class === 'refuse').map(([rule, t]) => [rule.id, t]))('%s: refused, no amount, the engine never used (AGENTS.md Never 8)', (_, { fires }) => {
    const output = computeReturn(untouchable, fires, info);
    expect(validateEngineOutput(output)).toEqual([]);
    expect([output.status, 'amounts' in output, output.assumedZero]).toEqual(['refused', false, []]);
    expect(traceReturn(untouchable, noDictionary, fires, 'totalTax')).toEqual({ status: 'refused', refusals: output.refusals });
  });
  it('each finding\'s where is a path into the household it was found in', () => {
    const resolve = (input, pointer) => pointer.split('/').slice(1).reduce((node, key) => (node === undefined ? undefined : node[key]), input);
    for (const [rule, { fires }] of triggers) {
      for (const finding of found(fires)) {
        expect([rule.id, finding.where, finding.where === '/' || resolve(fires, finding.where) !== undefined]).toEqual([rule.id, finding.where, true]);
      }
    }
  });
});

describe('the computed checks at their edges', () => {
  const h17 = (input) => codes(scopeGuard(input).notices).filter((c) => c.startsWith('H-17'));
  it('H-17: the credit may apply (C) below the completed phase-out and with investment income at most 12,200; otherwise the statement (I)', () => {
    // AGI is rounded (D-97): 62,973.49 is 62,973, below the phase-out; 62,973.50 is 62,974, not below.
    expect(h17(household({ w2s: [w2('w-1', 'primary', 6_297_349)] }))).toEqual(['H-17-POSSIBLE']);
    expect(h17(household({ w2s: [w2('w-1', 'primary', 6_297_350)] }))).toEqual(['H-17-NOT']);
    expect(h17(household({ w2s: [w2('w-1', 'primary', 6_297_400)] }))).toEqual(['H-17-NOT']);
    expect(h17(joint([w2('w-1', 'primary', 7_024_349)]))).toEqual(['H-17-POSSIBLE']);
    expect(h17(joint([w2('w-1', 'primary', 7_024_400)]))).toEqual(['H-17-NOT']);
    const low = (boxes) => household({ w2s: [w2('w-1', 'primary', 1_000_000)], f1099Int: [interest(boxes)] });
    expect(h17(low({ box1Interest: 1_220_000 }))).toEqual(['H-17-POSSIBLE']);
    expect(h17(low({ box1Interest: 1_210_000, box8TaxExemptInterest: 10_001 }))).toEqual(['H-17-NOT']);
    expect(ruleById.get('H-17/possible').class).toBe('conservative');
  });
  it('H-20 and H-21 are stated for every household', () => {
    for (const input of [household(), joint([w2('w-1', 'spouse', 0)])]) {
      expect(codes(scopeGuard(input).notices).filter((c) => c === 'H-20' || c === 'H-21')).toEqual(['H-20', 'H-21']);
    }
  });
  it('H-01: the ceiling follows the filing status; head of household is 200,000; married filing jointly 250,000 on AGI', () => {
    const agi = (status, interestCents, spouse) => codes(scopeGuard(household({
      filingStatus: status, ...(spouse ? { spouse: filer() } : {}), w2s: [w2('w-1', 'primary', 19_000_000)], f1099Int: [interest({ box1Interest: interestCents })],
    })).refusals);
    expect(agi('headOfHousehold', 1_000_050)).toEqual(['H-01-AGI']);
    expect(agi('marriedFilingJointly', 1_000_050, true)).toEqual([]);
    expect(agi('marriedFilingJointly', 6_000_050, true)).toEqual(['H-01-AGI']);
    expect(agi('marriedFilingJointly', 6_000_049, true)).toEqual([]);
  });
  it('H-01 box 5: per person, so a joint couple under 200,000 each but above 250,000 together is refused once, as a couple', () => {
    const findings = scopeGuard(joint([w2('w-1', 'primary', 13_000_001), w2('w-2', 'spouse', 12_000_000)])).refusals;
    expect(findings.map((f) => [f.code, f.where])).toEqual([['H-01-BOX5JOINT', '/w2s']]);
    const one = scopeGuard(joint([w2('w-1', 'spouse', 19_000_000, { box5MedicareWages: 20_000_001, box6MedicareWithheld: 290_000 })])).refusals;
    expect(one.map((f) => [f.code, f.where])).toEqual([['H-01-BOX5', '/spouse']]);
  });
  it('H-01 box 5 joint: only for a joint return; a single filer over 250,000 is refused per person', () => {
    const single = household({ w2s: [w2('w-1', 'primary', 19_000_000, { box5MedicareWages: 25_000_001, box6MedicareWithheld: 290_000 })] });
    expect(scopeGuard(single).refusals.map((f) => [f.code, f.where])).toEqual([['H-01-BOX5', '/primary']]);
  });
  it('a filing status without its own amount takes the smallest, the strictest (D-44 refuses those statuses anyway)', () => {
    const agi = (status) => household({ filingStatus: status, w2s: [w2('w-1', 'primary', 19_000_000)], f1099Int: [interest({ box1Interest: 3_000_000 })] });
    for (const status of ['marriedFilingSeparately', 'qualifiedSurvivingSpouse']) {
      expect(matches(ruleById.get('H-01/agi'), agi(status))).toEqual(['/']);
    }
  });
  it('W2-4: box 4 is 6.2% of boxes 3 and 7, less the uncollected tax of code A (D-115)', () => {
    const w4 = (changes) => matches(ruleById.get('W2-4'), household({ w2s: [w2('w-1', 'primary', 7_500_000, { box3SsWages: 7_000_000, box7SsTips: 500_000, ...changes })] }));
    expect(w4({ box4SsWithheld: 465_000 })).toEqual([]);
    expect(w4({ box4SsWithheld: 434_000 })).toEqual(['/w2s/0/box4SsWithheld']);
    expect(w4({ box4SsWithheld: 455_000, box12: [{ code: 'A', amount: 10_000 }] })).toEqual([]);
    expect(w4({ box4SsWithheld: 455_000 })).toEqual(['/w2s/0/box4SsWithheld']);
  });
  it('W2-4: box 4 too low by more than 1.00 is found as well as too high', () => {
    const low = (box4) => matches(ruleById.get('W2-4'), household({ w2s: [w2('w-1', 'primary', 7_000_000, { box4SsWithheld: box4 })] }));
    expect(low(433_899)).toEqual(['/w2s/0/box4SsWithheld']);
    expect(low(433_900)).toEqual([]);
  });
  it('H-05: not for a joint return, and only with the answer yes', () => {
    const unearned = [interest({ box1Interest: 270_001 })];
    expect(codes(found(household({ f1099Int: unearned })))).toEqual([]);
    expect(codes(found(joint([w2('w-1', 'primary', 7_000_000)], { screening: answers(['youngFilerOrStudent']), f1099Int: unearned })))).toEqual([]);
    expect(codes(found(household({ screening: answers(['youngFilerOrStudent']), f1099Div: [dividends({ box1aOrdinary: 270_001 })] })))).toEqual(['H-05']);
  });
  it('W2-12-D: the deferrals of one person on all of their W-2s; 65 or older adds the catch-up to 32,500', () => {
    const two = (owner) => household({ w2s: [w2('w-1', owner, 3_000_000, { box12: [{ code: 'D', amount: 1_500_000 }] }), w2('w-2', owner, 3_000_000, { box12: [{ code: 'S', amount: 950_001 }] })] });
    expect(scopeGuard(two('primary')).refusals.map((f) => [f.code, f.where])).toEqual([['W2-12-D', '/primary']]);
    // AGI 100,000: above the saver's credit limit for a joint return (H-19c codes).
    const split = joint([w2('w-1', 'primary', 5_000_000, { box12: [{ code: 'D', amount: 1_500_000 }] }), w2('w-2', 'spouse', 5_000_000, { box12: [{ code: 'S', amount: 1_500_000 }] })]);
    expect(codes(found(split))).toEqual([]);
    const senior = household({ primary: filer({ age65OrOlder: true, seniorDeductionEligible: true }), w2s: code('D', 3_250_001) });
    expect(codes(found(senior))).toEqual(['W2-12-D']);
  });
  it('W2-12-D simple: code S has its own limit, 17,000 (21,000 at 65 or over), and still counts toward the 24,500 (D-115)', () => {
    const senior = { primary: filer({ age65OrOlder: true, seniorDeductionEligible: true }) };
    const s = (amount, extra = {}) => codes(found(household({ w2s: code('S', amount), ...extra })));
    expect(s(1_700_001)).toEqual(['W2-12-D-SIMPLE']);
    expect(s(2_100_000, senior)).toEqual(['W2-12-D-SIMPLECATCHUP']);
    expect(s(2_100_001, senior)).toEqual(['W2-12-D-SIMPLE']);
    const both = household({ w2s: [w2('w-1', 'primary', 7_000_000, { box12: [{ code: 'S', amount: 1_500_000 }, { code: 'D', amount: 1_000_000 }] })] });
    expect(codes(found(both))).toEqual(['W2-12-D']);
  });
  it('H-19c codes: any of the retirement codes, with AGI at most the limit for the filing status', () => {
    const saver = (status, wages, extra = {}) => codes(found(household({ filingStatus: status, w2s: [w2('w-1', 'primary', wages, { box12: [{ code: 'EE', amount: 10_000 }] })], ...extra })));
    expect(saver('headOfHousehold', 6_037_500)).toEqual(['H-19C-CODES']);
    expect(saver('headOfHousehold', 6_037_600)).toEqual([]);
    expect(saver('marriedFilingJointly', 8_050_000, { spouse: filer() })).toEqual(['H-19C-CODES']);
    expect(saver('marriedFilingJointly', 8_050_100, { spouse: filer() })).toEqual([]);
  });
  it('the rate checks are exact where a product of numbers is not (amounts the contract accepts, near 2^53)', () => {
    // Box 4 × 10,000 − box 3 × 620 is exactly 1,000,000 (the tolerance, so no finding); computed
    // with numbers it comes to 1,000,448. Found by search; the boxes are safe integers.
    const box3 = 9_007_199_254_740_000;
    const box4 = 558_446_353_793_980;
    expect(Math.abs(box4 * 10_000 - box3 * 620)).toBeGreaterThan(1_000_000);
    expect(BigInt(box4) * 10_000n - BigInt(box3) * 620n).toBe(1_000_000n);
    const input = household({ w2s: [w2('w-1', 'primary', box3, { box3SsWages: box3, box4SsWithheld: box4 })] });
    expect(validateTaxInput(input)).toEqual([]);
    expect(matches(ruleById.get('W2-4'), input)).toEqual([]);
    input.w2s[0].box4SsWithheld += 1;
    expect(matches(ruleById.get('W2-4'), input)).toEqual(['/w2s/0/box4SsWithheld']);
  });
});

describe('the guard\'s AGI', () => {
  const handDir = new URL('../../../tests/fixtures/hand/', import.meta.url);
  const fixtures = readdirSync(handDir).filter((n) => /^H\d+\.json$/.test(n)).sort()
    .map((n) => JSON.parse(readFileSync(new URL(n, handDir), 'utf8')));
  it('equals the verifier\'s AGI on every hand fixture not tagged scopePending (the engine is held to the same amounts in compute.test.mjs)', () => {
    const inScope = fixtures.filter((f) => !f.tags.includes('scopePending'));
    expect(inScope.length).toBe(59);
    for (const f of inScope) expect([f.fixtureId, guardAgiCents(withNoScreening(f.input))]).toEqual([f.fixtureId, f.expected.agi]);
  });
});

describe('a notice reaches the output, and the engine still computes', () => {
  let engine;
  beforeAll(() => { engine = loadEngine(readDictionary()); });
  it('a class C item gives status ok with its notice, the amounts unchanged by it', () => {
    const plain = household();
    const itemize = household({ screening: answers(['wantsToItemize']) });
    const a = computeReturn(engine, plain, info);
    const b = computeReturn(engine, itemize, info);
    expect(validateEngineOutput(b)).toEqual([]);
    expect([b.status, codes(b.notices).filter((c) => !STANDING.has(c))]).toEqual(['ok', ['H-16']]);
    expect(b.amounts).toEqual(a.amounts);
  });
});

describe('a malformed rules file stops the module (checkRules)', () => {
  const ok = ruleById.get('H-06');
  it.each([
    ['a duplicate id', [ok, ok], /H-06: is a duplicate id/],
    ['an unknown class', [{ ...ok, class: 'maybe' }], /unknown class maybe/],
    ['no what', [{ ...ok, what: '' }], /needs what and why/],
    ['no detect', [{ ...ok, detect: undefined }], /has no detect/],
    ['two detections', [{ ...ok, detect: { screening: 'selfEmployment', always: true } }], /must detect one thing, not screening, always/],
    ['a box without its amount', [{ ...ok, detect: { w2: 'box8AllocatedTips' } }], /needs above/],
    ['an unknown check', [{ ...ok, detect: { computed: 'guess' } }], /unknown check guess/],
    ['a rule that does not act but detects', [{ ...ok, class: null, notActedOn: 'x' }], /acts on nothing/],
  ])('%s', (_, rules, message) => {
    expect(() => checkRules(rules)).toThrow(ScopeRulesError);
    expect(() => checkRules(rules)).toThrow(message);
  });
  it('a check with a malformed parameter stops when it runs', () => {
    const rule = { ...ruleById.get('W2-4'), detect: { computed: 'socialSecurityTaxNotRate', basisPoints: 6.2, toleranceCents: 100 } };
    expect(() => matches(rule, household())).toThrow(/W2-4: has no whole number basisPoints/);
    const fractional = { ...ruleById.get('H-01/agi'), detect: { computed: 'agiAbove', dollars: { single: 200000.5 } } };
    expect(() => matches(fractional, household())).toThrow(/H-01\/agi: has a threshold that is not whole dollars: 200000.5/);
  });
});

describe('an input without its screening answers', () => {
  it('stops the guard with the answer named: callers validate first, and report it missing (D-107)', () => {
    const input = household();
    delete input.screening.selfEmployment;
    expect(() => scopeGuard(input)).toThrow(ScopeGuardError);
    expect(() => scopeGuard(input)).toThrow('SCOPE_GUARD: /screening/selfEmployment is not answered (H-06)');
  });
});
