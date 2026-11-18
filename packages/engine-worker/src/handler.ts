// T-ENG-11 (D-108): one request in, one reply out, with no I/O, so it runs the same in the
// Worker and in Node tests. A compute takes the steps engine-cli takes (D-104, D-107): the
// contract decides valid, incomplete or invalid; an unfinished input gets its missing fields
// without the guard or the engine; a finished one goes through computeReturn, guard first.
import { assertEngineOutput, checkTaxInput, ContractError, validateTraceNode } from '../../contracts/src/index.ts';
import type { EngineInfo, EngineOutput, TaxInput, ValidationError } from '../../contracts/src/index.ts';
import {
  AdapterError, AMOUNT_FACTS, computeReturn, EngineError, FactError, incompleteReturn, MoneyError, scopeGuard, traceReturn, TraceError,
} from '../../engine/src/index.ts';
import type { DictionaryGraph, Engine, Guard } from '../../engine/src/index.ts';
import type { TraceAnswer, WorkerFailure, WorkerReply, WorkerRequest } from './protocol.ts';

export interface HandlerContext {
  engine: Engine;
  /** The trace's reader of the dictionary; built on first use. */
  traceDictionary: () => DictionaryGraph;
  info: EngineInfo;
}

export interface HandlerOptions {
  /** Only the benchmark and tests pass one; the shipped Worker always uses the engine's scope guard. */
  guard?: Guard;
  now?: () => number;
}

class RequestError extends Error {
  readonly code = 'BAD_REQUEST';
  constructor(message: string) {
    super(`BAD_REQUEST: ${message}`);
    this.name = 'RequestError';
  }
}

class InputError extends Error {
  readonly code = 'BAD_TAX_INPUT';
  readonly errors: ValidationError[];
  constructor(errors: ValidationError[]) {
    super(`BAD_TAX_INPUT: ${errors.map((e) => `${e.path || '(root)'} ${e.message}`).join('; ')}`);
    this.name = 'InputError';
    this.errors = errors;
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isField = (value: unknown): value is keyof typeof AMOUNT_FACTS =>
  typeof value === 'string' && Object.hasOwn(AMOUNT_FACTS, value);
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

/** The id of a request, when it has a usable one, so even a malformed request is answered by id. */
export const idOf = (data: unknown): number | null => (isObject(data) && isCount(data['id']) ? data['id'] : null);

function parseRequest(data: unknown): WorkerRequest {
  if (!isObject(data)) throw new RequestError('a request is an object');
  const { id, kind } = data;
  if (!isCount(id)) throw new RequestError('id must be a whole number, 0 or more');
  if (!('input' in data)) throw new RequestError('input is required');
  const allowed = kind === 'compute' ? ['id', 'kind', 'input'] : kind === 'trace' ? ['id', 'kind', 'input', 'field', 'depth'] : null;
  if (allowed === null) throw new RequestError('kind must be "compute" or "trace"');
  const unknown = Object.keys(data).find((key) => !allowed.includes(key));
  if (unknown !== undefined) throw new RequestError(`${unknown} is not a known field of a ${kind} request`);
  if (kind === 'compute') return { id, kind: 'compute', input: data['input'] };
  const { field, depth } = data;
  if (!isField(field)) throw new RequestError('field must name one of the 24 amounts');
  if (depth !== undefined && !isCount(depth)) throw new RequestError('depth must be a whole number, 0 or more');
  return depth === undefined ? { id, kind: 'trace', input: data['input'], field } : { id, kind: 'trace', input: data['input'], field, depth };
}

/** The input, finished; or the fields still missing. Anything wrong in what is present is bad input. */
function checked(input: unknown): { input: TaxInput } | { missing: string[] } {
  const check = checkTaxInput(input);
  if (check.status === 'invalid') throw new InputError(check.errors);
  return check.status === 'incomplete' ? { missing: check.missing } : { input: check.input };
}

function compute(context: HandlerContext, input: unknown, guard: Guard): EngineOutput {
  const answer = checked(input);
  const output = 'missing' in answer
    ? incompleteReturn(answer.missing, context.info)
    : computeReturn(context.engine, answer.input, context.info, guard);
  assertEngineOutput(output);
  return output;
}

function trace(context: HandlerContext, request: Extract<WorkerRequest, { kind: 'trace' }>, guard: Guard): TraceAnswer {
  const answer = checked(request.input);
  if ('missing' in answer) return { status: 'incomplete', missing: answer.missing };
  // A refused input is answered before the trace reader is built or the engine is used.
  const { refusals } = guard(answer.input);
  if (refusals.length > 0) return { status: 'refused', refusals: [...refusals] };
  const options = request.depth === undefined ? {} : { depth: request.depth };
  const result = traceReturn(context.engine, context.traceDictionary(), answer.input, request.field, options, guard);
  if (result.status === 'ok') {
    const errors = validateTraceNode(result.trace);
    if (errors.length > 0) throw new ContractError('INVALID_ENGINE_OUTPUT', errors);
  }
  return result;
}

/** The failure a known error stands for, or null for anything else (a defect the caller rethrows). */
export function failureOf(error: unknown): WorkerFailure | null {
  if (error instanceof InputError) return { code: error.code, message: error.message, errors: error.errors };
  if (error instanceof ContractError) return { code: error.code, message: error.message, errors: error.errors };
  const known = error instanceof RequestError || error instanceof EngineError || error instanceof AdapterError
    || error instanceof MoneyError || error instanceof FactError || error instanceof TraceError;
  return known ? { code: error.code, message: error.message } : null;
}

/**
 * The reply to one request. A known failure (bad request, bad input, an engine or contract
 * error) is an error reply with its code; any other error is thrown, never turned into a reply.
 */
export function handle(context: HandlerContext, data: unknown, options: HandlerOptions = {}): WorkerReply {
  const now = options.now ?? (() => 0);
  const guard = options.guard ?? scopeGuard;
  const start = now();
  try {
    const request = parseRequest(data);
    if (request.kind === 'compute') return { kind: 'compute', id: request.id, output: compute(context, request.input, guard), ms: now() - start };
    return { kind: 'trace', id: request.id, result: trace(context, request, guard), ms: now() - start };
  } catch (error: unknown) {
    const failure = failureOf(error);
    if (failure === null) throw error;
    return { kind: 'error', id: idOf(data), error: failure, ms: now() - start };
  }
}
