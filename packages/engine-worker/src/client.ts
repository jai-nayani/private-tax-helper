// T-ENG-11 (D-108): the page side of the engine Worker. One promise per request, matched by id.
// A Worker error (for example a module that fails to load) rejects every pending request.
import type { Amounts, EngineInfo, EngineOutput, ValidationError } from '../../contracts/src/index.ts';
import type { LoadTimings, TraceAnswer, WorkerFailure, WorkerReply, WorkerRequest } from './protocol.ts';

/** A request before the client gives it an id. */
type Unsent = { kind: 'compute'; input: unknown } | { kind: 'trace'; input: unknown; field: keyof Amounts; depth?: number };

/** What the client needs of a Worker; tests pass their own. */
export interface WorkerLike {
  postMessage(message: WorkerRequest): void;
  addEventListener(type: 'message', listener: (event: { data: unknown }) => void): void;
  addEventListener(type: 'error', listener: (event: { message?: string }) => void): void;
}

export class WorkerError extends Error {
  readonly code: string;
  readonly errors: ValidationError[];
  constructor(failure: WorkerFailure) {
    super(failure.message);
    this.name = 'WorkerError';
    this.code = failure.code;
    this.errors = failure.errors ?? [];
  }
}

type Pending = { resolve: (reply: WorkerReply) => void; reject: (error: WorkerError) => void };

export class EngineClient {
  /** Resolves when the engine has loaded; rejects when it could not. */
  readonly ready: Promise<{ engine: EngineInfo; timings: LoadTimings }>;
  #worker: WorkerLike;
  #next = 0;
  #pending = new Map<number, Pending>();
  #settleReady: { resolve: (value: { engine: EngineInfo; timings: LoadTimings }) => void; reject: (error: WorkerError) => void } | null = null;

  constructor(worker: WorkerLike) {
    this.#worker = worker;
    this.ready = new Promise((resolve, reject) => { this.#settleReady = { resolve, reject }; });
    worker.addEventListener('message', (event) => this.#receive(event.data as WorkerReply));
    worker.addEventListener('error', (event) => {
      const error = new WorkerError({ code: 'WORKER_ERROR', message: event.message ?? 'the engine Worker stopped' });
      this.#settleReady?.reject(error);
      this.#settleReady = null;
      for (const pending of this.#pending.values()) pending.reject(error);
      this.#pending.clear();
    });
  }

  compute(input: unknown): Promise<{ output: EngineOutput; ms: number }> {
    return this.#send({ kind: 'compute', input }).then((reply) => {
      if (reply.kind !== 'compute') throw new WorkerError({ code: 'BAD_REPLY', message: `a ${reply.kind} reply to a compute request` });
      return { output: reply.output, ms: reply.ms };
    });
  }

  trace(input: unknown, field: keyof Amounts, depth?: number): Promise<{ result: TraceAnswer; ms: number }> {
    const request = depth === undefined ? { kind: 'trace' as const, input, field } : { kind: 'trace' as const, input, field, depth };
    return this.#send(request).then((reply) => {
      if (reply.kind !== 'trace') throw new WorkerError({ code: 'BAD_REPLY', message: `a ${reply.kind} reply to a trace request` });
      return { result: reply.result, ms: reply.ms };
    });
  }

  #send(request: Unsent): Promise<WorkerReply> {
    const id = this.#next++;
    const message: WorkerRequest = { ...request, id };
    return new Promise((resolve, reject) => {
      this.#pending.set(id, { resolve, reject });
      this.#worker.postMessage(message);
    });
  }

  #receive(reply: WorkerReply): void {
    if (reply.kind === 'ready') {
      this.#settleReady?.resolve({ engine: reply.engine, timings: reply.timings });
      this.#settleReady = null;
      return;
    }
    if (reply.kind === 'failed') {
      this.#settleReady?.reject(new WorkerError(reply.error));
      this.#settleReady = null;
      return;
    }
    const pending = reply.id === null ? undefined : this.#pending.get(reply.id);
    if (pending === undefined) throw new WorkerError({ code: 'BAD_REPLY', message: `a ${reply.kind} reply for no pending request (id ${String(reply.id)})` });
    this.#pending.delete(reply.id as number);
    if (reply.kind === 'error') pending.reject(new WorkerError(reply.error));
    else pending.resolve(reply);
  }
}
