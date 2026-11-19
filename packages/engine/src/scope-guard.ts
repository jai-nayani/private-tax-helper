// The scope guard (BLUEPRINT 6.7, T-ENG-07, D-112). It runs before the engine and decides what
// may be computed: class R items are refusals, and with any refusal no amount is produced
// (AGENTS.md Never 8); class C items are notices that make the result a bound (D-62); class K
// items are checks against the form; class I items are standing statements. The rules are data,
// scope-rules.json, one per row of the verifier's docs/RESEARCH/SCOPE_2026_CHECKED.md. This file
// only evaluates them. The guard computes no tax amount: AGI is the one sum it forms, the way the
// engine forms it, to compare with the D-60 ceiling.
import type { F1099Div, F1099Int, Filer, Finding, TaxInput, W2 } from '../../contracts/src/types.ts';
import { roundToWholeDollar, sumCents } from './money.ts';
import rulesFile from '../scope-rules.json' with { type: 'json' };

export interface GuardResult {
  refusals: Finding[];
  notices: Finding[];
}

export type Guard = (input: TaxInput) => GuardResult;

export type RuleClass = Finding['class'];

type Dollars = number | { readonly default?: number; readonly [status: string]: number | undefined };

export interface Detect {
  readonly screening?: string;
  readonly w2?: string;
  readonly int?: string;
  readonly div?: string;
  readonly above?: number;
  readonly w2Code?: readonly string[];
  readonly w2Box13?: string;
  readonly filingStatus?: readonly string[];
  readonly always?: true;
  readonly computed?: string;
  readonly [parameter: string]: unknown;
}

export interface ScopeRule {
  readonly id: string;
  readonly row?: string;
  readonly verifierClass?: string;
  readonly class: RuleClass | null;
  readonly detect?: Detect;
  readonly notActedOn?: string;
  readonly what?: string;
  readonly why?: string;
  readonly guards?: readonly string[];
  readonly source: string;
}

/** A malformed rule in scope-rules.json; the module stops at load. */
export class ScopeRulesError extends Error {
  readonly code = 'SCOPE_RULES';
  readonly field: string;
  constructor(field: string, message: string) {
    super(`SCOPE_RULES: scope-rules.json ${field}: ${message}`);
    this.name = 'ScopeRulesError';
    this.field = field;
  }
}

/** An input the guard cannot read: a screening answer missing. Callers validate first (D-107). */
export class ScopeGuardError extends Error {
  readonly code = 'SCOPE_GUARD';
  readonly field: string;
  constructor(field: string, message: string) {
    super(`SCOPE_GUARD: ${field} ${message}`);
    this.name = 'ScopeGuardError';
    this.field = field;
  }
}

type Owner = 'primary' | 'spouse';
const cents = (dollars: number): number => dollars * 100;
const joint = (input: TaxInput): boolean => input.filingStatus === 'marriedFilingJointly';
const owners = (input: TaxInput): readonly Owner[] => (joint(input) ? ['primary', 'spouse'] : ['primary']);
const filer = (input: TaxInput, owner: Owner): Filer | undefined => (owner === 'primary' ? input.primary : input.spouse);
const w2sOf = (input: TaxInput, owner: Owner): { w2: W2; index: number }[] =>
  input.w2s.map((w2, index) => ({ w2, index })).filter(({ w2 }) => w2.owner === owner);
const sum = (values: readonly number[], where: string): number => sumCents(values, where);
const line = (values: readonly number[], where: string): number => roundToWholeDollar(sumCents(values, where), where);
/** Cents times a rate in basis points, as a BigInt: such products can pass 2^53, so the rate checks compare them exactly. */
const rateProduct = (cents: number, basisPoints: number): bigint => BigInt(cents) * BigInt(basisPoints);
const TEN_THOUSAND = 10_000n;
const intBox = (forms: readonly F1099Int[], read: (f: F1099Int) => number | undefined): number[] => forms.map((f) => read(f) ?? 0);
const divBox = (forms: readonly F1099Div[], read: (f: F1099Div) => number | undefined): number[] => forms.map((f) => read(f) ?? 0);

/**
 * AGI as the engine forms it for a household the guard can let through: W-2 box 1 with its
 * cents, plus line 2b and line 3b each rounded as a filer who rounds writes them (D-105), the
 * total rounded to whole dollars (D-97). Adjustments are class C items, never computed, so zero.
 * A test holds this equal to the engine's `agi`.
 */
export function guardAgiCents(input: TaxInput): number {
  const wages = sum(input.w2s.map((w) => w.box1Wages), '/w2s');
  const line2b = line([...intBox(input.f1099Int, (f) => f.box1Interest), ...intBox(input.f1099Int, (f) => f.box3TreasuryInterest)], '/f1099Int');
  const line3b = line(divBox(input.f1099Div, (f) => f.box1aOrdinary), '/f1099Div');
  return roundToWholeDollar(wages + line2b + line3b, '/agi');
}

/** Whole dollars from the rules file as cents; anything else stops the guard (no fractional money). */
function wholeDollars(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new ScopeRulesError(where, `has a threshold that is not whole dollars: ${String(value)}`);
  return cents(value);
}

/** A dollar threshold for this filing status: its own entry, else the default, else the smallest. */
function threshold(dollars: unknown, input: TaxInput, where: string): number {
  if (typeof dollars === 'number') return wholeDollars(dollars, where);
  if (typeof dollars !== 'object' || dollars === null) throw new ScopeRulesError(where, 'has no threshold');
  const table = dollars as Exclude<Dollars, number>;
  const all = Object.values(table).map((v) => wholeDollars(v, where));
  if (all.length === 0) throw new ScopeRulesError(where, 'has an empty threshold table');
  const own = table[input.filingStatus] ?? table.default;
  return own === undefined ? Math.min(...all) : wholeDollars(own, where);
}

function answer(input: TaxInput, key: string, where: string): boolean {
  const value: unknown = (input.screening as unknown as Record<string, unknown> | undefined)?.[key];
  if (typeof value !== 'boolean') throw new ScopeGuardError(`/screening/${key}`, `is not answered (${where})`);
  return value;
}

const codesOf = (detect: Detect, where: string): readonly string[] => {
  const codes = detect['codes'] ?? detect['codes2026'];
  if (!Array.isArray(codes) || !codes.every((c) => typeof c === 'string')) throw new ScopeRulesError(where, 'has no code list');
  return codes as string[];
};
const number = (detect: Detect, key: string, where: string): number => {
  const value = detect[key];
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new ScopeRulesError(where, `has no whole number ${key}`);
  return value;
};

function deferrals(input: TaxInput, detect: Detect, where: string): { owner: Owner; total: number; age65: boolean }[] {
  const codes = new Set(codesOf(detect, where));
  return owners(input).map((owner) => ({
    owner,
    total: sum(w2sOf(input, owner).flatMap(({ w2 }) => w2.box12.filter((e) => codes.has(e.code)).map((e) => e.amount)), where),
    age65: filer(input, owner)?.age65OrOlder === true,
  }));
}

function earnedIncomeCreditPossible(input: TaxInput, detect: Detect, where: string): boolean {
  const investment = sum([
    ...intBox(input.f1099Int, (f) => f.box1Interest), ...intBox(input.f1099Int, (f) => f.box3TreasuryInterest),
    ...intBox(input.f1099Int, (f) => f.box8TaxExemptInterest), ...divBox(input.f1099Div, (f) => f.box1aOrdinary),
  ], where);
  const phaseout = threshold(detect['completedPhaseoutDollars'], input, where);
  const earned = sum(input.w2s.map((w) => w.box1Wages), where);
  return investment <= cents(number(detect, 'investmentIncomeDollars', where)) && guardAgiCents(input) < phaseout && earned < phaseout;
}

/** The named checks a rule can ask for. Each returns where it applies (TaxInput paths), or nothing. */
const COMPUTED: Record<string, (input: TaxInput, detect: Detect, where: string) => string[]> = {
  childTaxCreditWithoutValidSsn: (input) => {
    const anyValid = input.primary.hasValidSsn || (joint(input) && input.spouse?.hasValidSsn === true);
    return input.dependents.childTaxCreditChildren > 0 && !anyValid ? ['/dependents/childTaxCreditChildren'] : [];
  },
  agiAbove: (input, detect, where) => (guardAgiCents(input) > threshold(detect['dollars'], input, where) ? ['/'] : []),
  medicareWagesPersonAbove: (input, detect, where) => owners(input)
    .filter((owner) => sum(w2sOf(input, owner).map(({ w2 }) => w2.box5MedicareWages), where) > threshold(detect['dollars'], input, where))
    .map((owner) => `/${owner}`),
  medicareWagesJointAbove: (input, detect, where) =>
    (joint(input) && sum(input.w2s.map((w) => w.box5MedicareWages), where) > threshold(detect['dollars'], input, where) ? ['/w2s'] : []),
  medicareTaxAboveRate: (input, detect, where) => {
    const rate = number(detect, 'basisPoints', where);
    const tolerance = number(detect, 'toleranceCents', where);
    return input.w2s.flatMap((w2, i) => (
      BigInt(w2.box6MedicareWithheld) * TEN_THOUSAND > rateProduct(w2.box5MedicareWages, rate) + BigInt(tolerance) * TEN_THOUSAND ? [`/w2s/${i}/box6MedicareWithheld`] : []));
  },
  childUnearnedIncomeAbove: (input, detect, where) => {
    if (joint(input) || !answer(input, String(detect.screening), where)) return [];
    const unearned = sum([
      ...intBox(input.f1099Int, (f) => f.box1Interest), ...intBox(input.f1099Int, (f) => f.box3TreasuryInterest), ...divBox(input.f1099Div, (f) => f.box1aOrdinary),
    ], where);
    return unearned > threshold(detect['dollars'], input, where) ? [`/screening/${String(detect.screening)}`] : [];
  },
  earnedIncomeCreditPossible: (input, detect, where) => (earnedIncomeCreditPossible(input, detect, where) ? ['/'] : []),
  earnedIncomeCreditNotPossible: (input, detect, where) => (earnedIncomeCreditPossible(input, detect, where) ? [] : ['/']),
  saversCreditPossible: (input, detect, where) => {
    const codes = new Set(codesOf(detect, where));
    const first = input.w2s.flatMap((w2, i) => w2.box12.flatMap((e, j) => (codes.has(e.code) && e.amount > 0 ? [`/w2s/${i}/box12/${j}`] : [])))[0];
    return first !== undefined && guardAgiCents(input) <= threshold(detect['agiDollars'], input, where) ? [first] : [];
  },
  socialSecurityWagesInconsistent: (input, detect, where) => {
    const base = cents(number(detect, 'wageBaseDollars', where));
    return input.w2s.flatMap((w2, i) => (sum([w2.box3SsWages, w2.box7SsTips ?? 0], where) > base || w2.box3SsWages > w2.box5MedicareWages ? [`/w2s/${i}/box3SsWages`] : []));
  },
  socialSecurityTaxNotRate: (input, detect, where) => {
    const rate = number(detect, 'basisPoints', where);
    const tolerance = number(detect, 'toleranceCents', where);
    // Box 4 includes the tax on box 7 tips and leaves out the tax on tips the employer could not
    // collect, shown with code A (IW2W3-2026 pp.19 and 20; D-115).
    return input.w2s.flatMap((w2, i) => {
      const uncollected = sum(w2.box12.filter((e) => e.code === 'A').map((e) => e.amount), where);
      const withheld = sum([w2.box4SsWithheld, uncollected], where);
      const difference = BigInt(withheld) * TEN_THOUSAND - rateProduct(sum([w2.box3SsWages, w2.box7SsTips ?? 0], where), rate);
      return (difference < 0n ? -difference : difference) > BigInt(tolerance) * TEN_THOUSAND ? [`/w2s/${i}/box4SsWithheld`] : [];
    });
  },
  socialSecurityTaxAboveMaximum: (input, detect, where) => {
    const maximum = number(detect, 'maximumCents', where);
    return input.w2s.flatMap((w2, i) => (w2.box4SsWithheld > maximum ? [`/w2s/${i}/box4SsWithheld`] : []));
  },
  socialSecurityTaxExcess: (input, detect, where) => {
    const maximum = number(detect, 'maximumCents', where);
    return owners(input).filter((owner) => {
      const forms = w2sOf(input, owner);
      return forms.length >= 2 && sum(forms.map(({ w2 }) => w2.box4SsWithheld), where) > maximum;
    }).map((owner) => `/${owner}`);
  },
  medicareWagesBelowSocialSecurity: (input, _detect, where) =>
    input.w2s.flatMap((w2, i) => (w2.box5MedicareWages < sum([w2.box3SsWages, w2.box7SsTips ?? 0], where) ? [`/w2s/${i}/box5MedicareWages`] : [])),
  electiveDeferralsAboveLimit: (input, detect, where) => {
    const limit = cents(number(detect, 'limitDollars', where));
    const age65Limit = cents(number(detect, 'age65LimitDollars', where));
    return deferrals(input, detect, where).filter(({ total, age65 }) => total > limit && !(age65 && total <= age65Limit)).map(({ owner }) => `/${owner}`);
  },
  electiveDeferralsCatchUp: (input, detect, where) => {
    const limit = cents(number(detect, 'limitDollars', where));
    const age65Limit = cents(number(detect, 'age65LimitDollars', where));
    return deferrals(input, detect, where).filter(({ total, age65 }) => total > limit && age65 && total <= age65Limit).map(({ owner }) => `/${owner}`);
  },
  stockOptionIncomeAboveWages: (input, _detect, where) => input.w2s.flatMap((w2, i) => {
    const v = sum(w2.box12.filter((e) => e.code === 'V').map((e) => e.amount), where);
    return v > w2.box1Wages ? [`/w2s/${i}/box1Wages`] : [];
  }),
  box12CodeNot2026: (input, detect, where) => {
    const known = new Set(codesOf(detect, where));
    return input.w2s.flatMap((w2, i) => w2.box12.flatMap((e, j) => (known.has(e.code) ? [] : [`/w2s/${i}/box12/${j}`])));
  },
  nondividendBeyondBasis: (input, detect, where) =>
    (input.f1099Div.some((f) => (f.box3Nondividend ?? 0) > 0) && answer(input, String(detect.screening), where) ? [`/screening/${String(detect.screening)}`] : []),
  publicBenefitWithChildren: (input, detect, where) =>
    (input.dependents.childTaxCreditChildren > 0 && answer(input, String(detect.screening), where) ? [`/screening/${String(detect.screening)}`] : []),
};

const CLASSES: ReadonlySet<string> = new Set(['refuse', 'conservative', 'check', 'informational']);
const SIMPLE_KINDS = ['screening', 'w2', 'int', 'div', 'w2Code', 'w2Box13', 'filingStatus', 'always'] as const;

/** Every rule is well formed, or the module stops at load (as the adapter does with its table). */
export function checkRules(rules: readonly ScopeRule[]): readonly ScopeRule[] {
  const ids = new Set<string>();
  for (const rule of rules) {
    const at = rule.id;
    if (ids.has(at)) throw new ScopeRulesError(at, 'is a duplicate id');
    ids.add(at);
    if (rule.class === null) {
      if (typeof rule.notActedOn !== 'string' || rule.detect !== undefined) throw new ScopeRulesError(at, 'acts on nothing, so it needs notActedOn and no detect');
      continue;
    }
    if (!CLASSES.has(rule.class)) throw new ScopeRulesError(at, `has an unknown class ${String(rule.class)}`);
    if (!rule.what || !rule.why) throw new ScopeRulesError(at, 'needs what and why');
    const detect = rule.detect;
    if (detect === undefined) throw new ScopeRulesError(at, 'has no detect');
    if (detect.computed !== undefined) {
      if (!(detect.computed in COMPUTED)) throw new ScopeRulesError(at, `names an unknown check ${detect.computed}`);
      continue;
    }
    const kinds = SIMPLE_KINDS.filter((kind) => detect[kind] !== undefined);
    if (kinds.length !== 1) throw new ScopeRulesError(at, `must detect one thing, not ${kinds.join(', ') || 'nothing'}`);
    if (['w2', 'int', 'div', 'w2Code'].includes(kinds[0]!) && typeof detect.above !== 'number') throw new ScopeRulesError(at, 'needs above');
  }
  return rules;
}

export const SCOPE_RULES: readonly ScopeRule[] = Object.freeze(checkRules((rulesFile as { rules: ScopeRule[] }).rules));

const box = (form: object, name: string): number => {
  const value: unknown = (form as Record<string, unknown>)[name];
  return typeof value === 'number' ? value : 0;
};

/** Where in the input a rule applies: one TaxInput path per match, or none. */
export function matches(rule: ScopeRule, input: TaxInput): string[] {
  const detect = rule.detect;
  if (rule.class === null || detect === undefined) return [];
  const at = rule.id;
  if (detect.computed !== undefined) return COMPUTED[detect.computed]!(input, detect, at);
  if (detect.screening !== undefined) return answer(input, detect.screening, at) ? [`/screening/${detect.screening}`] : [];
  if (detect.always) return ['/'];
  if (detect.filingStatus !== undefined) return detect.filingStatus.includes(input.filingStatus) ? ['/filingStatus'] : [];
  const above = detect.above ?? 0;
  if (detect.w2 !== undefined) {
    const name = detect.w2;
    return input.w2s.flatMap((w2, i) => (box(w2, name) > above ? [`/w2s/${i}/${name}`] : []));
  }
  if (detect.w2Code !== undefined) {
    const codes = new Set(detect.w2Code);
    return input.w2s.flatMap((w2, i) => w2.box12.flatMap((e, j) => (codes.has(e.code) && e.amount > above ? [`/w2s/${i}/box12/${j}`] : [])));
  }
  if (detect.w2Box13 !== undefined) {
    const name = detect.w2Box13;
    return input.w2s.flatMap((w2, i) => ((w2.box13 as unknown as Record<string, boolean>)[name] === true ? [`/w2s/${i}/box13/${name}`] : []));
  }
  if (detect.int !== undefined) {
    const name = detect.int;
    return input.f1099Int.flatMap((f, i) => (box(f, name) > above ? [`/f1099Int/${i}/${name}`] : []));
  }
  if (detect.div !== undefined) {
    const name = detect.div;
    return input.f1099Div.flatMap((f, i) => (box(f, name) > above ? [`/f1099Div/${i}/${name}`] : []));
  }
  throw new ScopeRulesError(at, 'detects nothing');
}

/** A rule's finding code: its id in capitals, with "/" as "-" (the contract's Finding code pattern). */
export const findingCode = (id: string): string => id.toUpperCase().replaceAll('/', '-');

/** The scope guard: every rule, in the file's order; class R gives refusals, the rest notices. */
export const scopeGuard: Guard = (input) => {
  const refusals: Finding[] = [];
  const notices: Finding[] = [];
  for (const rule of SCOPE_RULES) {
    if (rule.class === null) continue;
    for (const where of matches(rule, input)) {
      const finding: Finding = { code: findingCode(rule.id), class: rule.class, where, what: rule.what!, why: rule.why! };
      (rule.class === 'refuse' ? refusals : notices).push(finding);
    }
  }
  return { refusals, notices };
};
