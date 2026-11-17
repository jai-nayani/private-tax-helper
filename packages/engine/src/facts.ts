import type { FactGraph, FactValue } from '../vendor/irs/factgraph-3.1.0.mjs';

export type FactErrorCode = 'SET_FAILED' | 'GET_FAILED' | 'ADD_FAILED';

export class FactError extends Error {
  public readonly code: FactErrorCode;
  public readonly path: string;

  constructor(
    code: FactErrorCode,
    path: string,
    cause: unknown,
  ) {
    super(`${code}: ${path}`, { cause });
    this.name = 'FactError';
    this.code = code;
    this.path = path;
  }
}

// Money is always a decimal string. Numeric values are reserved for Int facts.
export function setFact(graph: FactGraph, path: string, value: FactValue): void {
  try {
    if (typeof value === 'number' && !Number.isSafeInteger(value)) {
      throw new TypeError('Numeric fact values must be safe integers; pass money as strings');
    }
    const result = graph.set(path, value);
    if ('errorType' in result ? result.errorType !== null : !result._1__O()) {
      throw result;
    }
  } catch (cause: unknown) {
    throw new FactError('SET_FAILED', path, cause);
  }
}

export interface ReadFact {
  hasValue: boolean;
  complete: boolean;
  value: string | null;
}

export function getFact(graph: FactGraph, path: string): ReadFact {
  try {
    const result = graph.get(path);
    return {
      hasValue: result.hasValue,
      complete: result.complete,
      value: result.hasValue ? result.get.toString() : null,
    };
  } catch (cause: unknown) {
    throw new FactError('GET_FAILED', path, cause);
  }
}

export function addItem(graph: FactGraph, collectionPath: string, id: string): void {
  try {
    graph.addToCollection(collectionPath, id);
  } catch (cause: unknown) {
    throw new FactError('ADD_FAILED', collectionPath, cause);
  }
}
