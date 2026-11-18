// Our own validator for the JSON Schema keywords contracts.schema.json uses (T-INT-01). It has
// no dependency and never compiles code, so it runs under the app's Content-Security-Policy
// (D-22). checkSchema refuses any keyword it does not implement, so a schema can never carry a
// constraint that is silently ignored.
import schemaJson from '../schemas/contracts.schema.json' with { type: 'json' };
import type { EngineOutput, TaxInput } from './types.ts';

export interface ValidationError {
  /** JSON Pointer to the offending value, for example "/w2s/0/box14b". "" is the root. */
  path: string;
  message: string;
  /**
   * Present, and true, only when a required field is absent: the input is not finished there,
   * rather than wrong (T-ENG-09, D-107). checkTaxInput reads this, never the message.
   */
  missing?: true;
}

type SchemaObject = { readonly [keyword: string]: unknown };
type Schema = SchemaObject | boolean;

const ANNOTATIONS = ['$schema', 'title', 'description', '$comment'];
const KEYWORDS = new Set([
  ...ANNOTATIONS, '$defs', '$ref', 'type', 'properties', 'required', 'additionalProperties', 'items',
  'minItems', 'maxItems', 'enum', 'const', 'minimum', 'maximum', 'pattern', 'minLength', 'maxLength',
  'allOf', 'if', 'then', 'else', 'not',
]);
const TYPES = new Set(['object', 'array', 'string', 'integer', 'number', 'boolean']);

export class SchemaError extends Error {
  readonly code = 'BAD_SCHEMA';
  readonly at: string;
  constructor(at: string, message: string) {
    super(`${at}: ${message}`);
    this.name = 'SchemaError';
    this.at = at;
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isPrimitive = (value: unknown): boolean =>
  value === null || ['string', 'number', 'boolean'].includes(typeof value);
const pointer = (path: string, key: string | number): string =>
  `${path}/${String(key).replaceAll('~', '~0').replaceAll('/', '~1')}`;

/** Check every subschema: known keywords only, resolvable $ref, valid patterns. */
export function checkSchema(root: SchemaObject): void {
  const defs = root['$defs'];
  if (!isObject(defs)) throw new SchemaError('#', '$defs is required');
  const visit = (node: unknown, at: string, isRoot: boolean): void => {
    if (typeof node === 'boolean') return;
    if (!isObject(node)) throw new SchemaError(at, 'a schema must be an object or a boolean');
    for (const [keyword, value] of Object.entries(node)) {
      if (!KEYWORDS.has(keyword)) throw new SchemaError(at, `unsupported keyword "${keyword}"`);
      if (keyword === '$defs' && !isRoot) throw new SchemaError(at, '$defs only at the root');
      if (keyword === '$ref') {
        const match = typeof value === 'string' ? /^#\/\$defs\/([A-Za-z0-9]+)$/.exec(value) : null;
        if (!match || !isObject(defs[match[1] as string])) throw new SchemaError(at, `unresolvable $ref ${String(value)}`);
      }
      if (keyword === 'type' && !(typeof value === 'string' && TYPES.has(value))) throw new SchemaError(at, `unsupported type ${String(value)}`);
      if (keyword === 'pattern') {
        if (typeof value !== 'string') throw new SchemaError(at, 'pattern must be text');
        new RegExp(value, 'u');
      }
      if (keyword === 'enum' && !(Array.isArray(value) && value.length > 0 && value.every(isPrimitive))) throw new SchemaError(at, 'enum must list plain values');
      if (keyword === 'const' && !isPrimitive(value)) throw new SchemaError(at, 'const must be a plain value');
      if (keyword === 'required' && !(Array.isArray(value) && value.every((k) => typeof k === 'string'))) throw new SchemaError(at, 'required must list names');
      if (['minimum', 'maximum', 'minItems', 'maxItems', 'minLength', 'maxLength'].includes(keyword) && typeof value !== 'number') {
        throw new SchemaError(at, `${keyword} must be a number`);
      }
    }
    if (('then' in node || 'else' in node) && !('if' in node)) throw new SchemaError(at, 'then or else without if');
    if (isObject(node['$defs'])) for (const [name, sub] of Object.entries(node['$defs'])) visit(sub, `${at}/$defs/${name}`, false);
    if (isObject(node['properties'])) for (const [name, sub] of Object.entries(node['properties'])) visit(sub, `${at}/properties/${name}`, false);
    else if ('properties' in node) throw new SchemaError(at, 'properties must be an object');
    for (const keyword of ['additionalProperties', 'items', 'if', 'then', 'else', 'not']) {
      if (keyword in node) visit(node[keyword], `${at}/${keyword}`, false);
    }
    if ('allOf' in node) {
      const all = node['allOf'];
      if (!Array.isArray(all) || all.length === 0) throw new SchemaError(at, 'allOf must be a non-empty list');
      all.forEach((sub, i) => visit(sub, `${at}/allOf/${i}`, false));
    }
  };
  visit(root, '#', true);
}

function typeMatches(type: string, value: unknown): boolean {
  switch (type) {
    case 'object': return isObject(value);
    case 'array': return Array.isArray(value);
    case 'string': return typeof value === 'string';
    case 'integer': return typeof value === 'number' && Number.isInteger(value);
    case 'number': return typeof value === 'number' && Number.isFinite(value);
    case 'boolean': return typeof value === 'boolean';
    default: return false;
  }
}

const show = (value: unknown): string => JSON.stringify(value) ?? String(value);

/** Validate a value against one definition of a checked schema, collecting every error. */
export function validateAgainst(root: SchemaObject, definition: string, value: unknown): ValidationError[] {
  const defs = root['$defs'] as Record<string, Schema>;
  const resolve = (ref: string): Schema => defs[ref.slice('#/$defs/'.length)] as Schema;
  const errors: ValidationError[] = [];

  const check = (schema: Schema, data: unknown, path: string, out: ValidationError[]): void => {
    if (schema === true) return;
    if (schema === false) { out.push({ path, message: 'is not allowed' }); return; }
    if (typeof schema['$ref'] === 'string') check(resolve(schema['$ref']), data, path, out);
    const type = schema['type'];
    if (typeof type === 'string' && !typeMatches(type, data)) {
      out.push({ path, message: `must be ${type === 'integer' ? 'a whole number' : `a${type === 'object' || type === 'array' ? 'n' : ''} ${type}`}` });
      return;
    }
    if (Array.isArray(schema['enum']) && !schema['enum'].includes(data)) out.push({ path, message: `must be one of ${schema['enum'].map(show).join(', ')}` });
    if ('const' in schema && data !== schema['const']) out.push({ path, message: `must be ${show(schema['const'])}` });
    if (typeof data === 'number') {
      if (typeof schema['minimum'] === 'number' && data < schema['minimum']) out.push({ path, message: `must be at least ${schema['minimum']}` });
      if (typeof schema['maximum'] === 'number' && data > schema['maximum']) out.push({ path, message: `must be at most ${schema['maximum']}` });
    }
    if (typeof data === 'string') {
      const length = [...data].length;
      if (typeof schema['minLength'] === 'number' && length < schema['minLength']) out.push({ path, message: `must have at least ${schema['minLength']} characters` });
      if (typeof schema['maxLength'] === 'number' && length > schema['maxLength']) out.push({ path, message: `must have at most ${schema['maxLength']} characters` });
      if (typeof schema['pattern'] === 'string' && !new RegExp(schema['pattern'], 'u').test(data)) out.push({ path, message: `must match ${schema['pattern']}` });
    }
    if (Array.isArray(data)) {
      if (typeof schema['minItems'] === 'number' && data.length < schema['minItems']) out.push({ path, message: `must have at least ${schema['minItems']} item(s)` });
      if (typeof schema['maxItems'] === 'number' && data.length > schema['maxItems']) out.push({ path, message: `must have at most ${schema['maxItems']} item(s)` });
      const items = schema['items'];
      if (items !== undefined) data.forEach((item, i) => check(items as Schema, item, pointer(path, i), out));
    }
    if (isObject(data)) {
      const properties = isObject(schema['properties']) ? schema['properties'] : {};
      if (Array.isArray(schema['required'])) {
        for (const key of schema['required'] as string[]) if (!(key in data)) out.push({ path: pointer(path, key), message: 'is required', missing: true });
      }
      for (const [key, sub] of Object.entries(properties)) if (key in data) check(sub as Schema, data[key], pointer(path, key), out);
      const additional = schema['additionalProperties'];
      if (additional !== undefined) {
        for (const key of Object.keys(data)) {
          if (key in properties) continue;
          if (additional === false) out.push({ path: pointer(path, key), message: 'is not a known field' });
          else check(additional as Schema, data[key], pointer(path, key), out);
        }
      }
    }
    if (Array.isArray(schema['allOf'])) for (const sub of schema['allOf']) check(sub as Schema, data, path, out);
    if ('if' in schema) {
      const trial: ValidationError[] = [];
      check(schema['if'] as Schema, data, path, trial);
      const branch = trial.length === 0 ? schema['then'] : schema['else'];
      if (branch !== undefined) check(branch as Schema, data, path, out);
    }
    if ('not' in schema) {
      const trial: ValidationError[] = [];
      const not = schema['not'] as Schema;
      check(not, data, path, trial);
      if (trial.length === 0) {
        const fields = typeof not === 'object' && Array.isArray(not['required']) ? (not['required'] as string[]) : null;
        if (fields) for (const key of fields) out.push({ path: pointer(path, key), message: 'must be absent here' });
        else out.push({ path, message: 'matches a form that is not allowed here' });
      }
    }
  };

  if (!isObject(defs[definition])) throw new SchemaError('#', `no definition ${definition}`);
  check(defs[definition] as Schema, value, '', errors);
  return errors;
}

export const schema: SchemaObject = schemaJson;
checkSchema(schema);

/**
 * The two rules the schema cannot state, on whatever is present. Document ids are unique, and a
 * 1099-DIV's box 1b is not more than its box 1a (box 1b "shows the portion of the amount in
 * box 1a" eligible for reduced rates: Form 1099-DIV, Rev. January 2024, recipient instructions).
 * Run only once every value present has its schema type; a document whose id or boxes are still
 * absent is skipped, since those are reported as missing (T-ENG-09).
 */
function crossChecks(value: unknown): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!isObject(value)) return errors;
  const seen = new Map<string, string>();
  for (const list of ['w2s', 'f1099Int', 'f1099Div'] as const) {
    const docs = value[list];
    if (!Array.isArray(docs)) continue;
    docs.forEach((doc: unknown, i) => {
      if (!isObject(doc) || typeof doc['id'] !== 'string') return;
      const path = `/${list}/${i}/id`;
      const earlier = seen.get(doc['id']);
      if (earlier) errors.push({ path, message: `repeats the id at ${earlier}` });
      else seen.set(doc['id'], path);
    });
  }
  const dividends = value['f1099Div'];
  if (Array.isArray(dividends)) {
    dividends.forEach((doc: unknown, i) => {
      if (!isObject(doc)) return;
      const [box1a, box1b] = [doc['box1aOrdinary'], doc['box1bQualified']];
      if (typeof box1a === 'number' && typeof box1b === 'number' && box1b > box1a) {
        errors.push({ path: `/f1099Div/${i}/box1bQualified`, message: 'must not be more than box 1a' });
      }
    });
  }
  return errors;
}

/**
 * TaxInput: the schema, then the two rules it cannot state. Those also run on a partial input
 * whose only schema errors are absent fields, so an input reported as incomplete has nothing
 * wrong in what is present (T-ENG-09).
 */
export function validateTaxInput(value: unknown): ValidationError[] {
  const errors = validateAgainst(schema, 'TaxInput', value);
  if (errors.every((error) => error.missing === true)) errors.push(...crossChecks(value));
  return errors;
}

export type TaxInputCheck =
  | { status: 'valid'; input: TaxInput }
  | { status: 'incomplete'; missing: string[] }
  | { status: 'invalid'; errors: ValidationError[] };

/**
 * T-ENG-09 (D-107). Valid; incomplete, when the only errors are required fields that are absent
 * (their JSON Pointers, in the order the validator meets them); or invalid, with every error,
 * absent fields included, when anything present is wrong. An unanswered field is absent: null
 * is never a value.
 */
export function checkTaxInput(value: unknown): TaxInputCheck {
  const errors = validateTaxInput(value);
  if (errors.length === 0) return { status: 'valid', input: value as TaxInput };
  if (errors.every((error) => error.missing === true)) return { status: 'incomplete', missing: errors.map((error) => error.path) };
  return { status: 'invalid', errors };
}

export const validateAmounts = (value: unknown): ValidationError[] => validateAgainst(schema, 'Amounts', value);
export const validateEngineOutput = (value: unknown): ValidationError[] => validateAgainst(schema, 'EngineOutput', value);
export const validateTraceNode = (value: unknown): ValidationError[] => validateAgainst(schema, 'TraceNode', value);

export class ContractError extends Error {
  readonly code: 'INVALID_TAX_INPUT' | 'INVALID_ENGINE_OUTPUT';
  readonly errors: ValidationError[];
  constructor(code: 'INVALID_TAX_INPUT' | 'INVALID_ENGINE_OUTPUT', errors: ValidationError[]) {
    super(`${code}: ${errors.map((e) => `${e.path || '(root)'} ${e.message}`).join('; ')}`);
    this.name = 'ContractError';
    this.code = code;
    this.errors = errors;
  }
}

export function assertTaxInput(value: unknown): asserts value is TaxInput {
  const errors = validateTaxInput(value);
  if (errors.length > 0) throw new ContractError('INVALID_TAX_INPUT', errors);
}

export function assertEngineOutput(value: unknown): asserts value is EngineOutput {
  const errors = validateEngineOutput(value);
  if (errors.length > 0) throw new ContractError('INVALID_ENGINE_OUTPUT', errors);
}

