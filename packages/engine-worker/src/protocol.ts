// T-ENG-11 (D-108): the messages between the page and the engine Worker. Plain data only, so
// every message survives structuredClone. The page sends requests with an id; the Worker
// answers each id once, and posts ready or failed once, when the engine has loaded or could not.
import type { Amounts, EngineInfo, EngineOutput, Finding, TraceNode, ValidationError } from '../../contracts/src/index.ts';

export type ComputeRequest = { id: number; kind: 'compute'; input: unknown };
export type TraceRequest = { id: number; kind: 'trace'; input: unknown; field: keyof Amounts; depth?: number };
export type WorkerRequest = ComputeRequest | TraceRequest;

/** A trace, the guard's refusals (no trace for a refused input), or the fields still missing. */
export type TraceAnswer =
  | { status: 'ok'; trace: TraceNode }
  | { status: 'refused'; refusals: Finding[] }
  | { status: 'incomplete'; missing: string[] };

export interface WorkerFailure {
  code: string;
  message: string;
  /** The contract's errors, for BAD_TAX_INPUT. */
  errors?: ValidationError[];
}

/** Milliseconds, from the Worker's own clock. importMs runs from the Worker's start to the host's. */
export interface LoadTimings {
  importMs: number;
  metaMs: number;
  dictionaryMs: number;
  engineMs: number;
}

/** `ms` is the time the Worker spent on that request. */
export type WorkerReply =
  | { kind: 'ready'; engine: EngineInfo; timings: LoadTimings }
  | { kind: 'failed'; error: WorkerFailure }
  | { kind: 'compute'; id: number; output: EngineOutput; ms: number }
  | { kind: 'trace'; id: number; result: TraceAnswer; ms: number }
  | { kind: 'error'; id: number | null; error: WorkerFailure; ms: number };
