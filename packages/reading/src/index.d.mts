// T-MOB-06: the types of index.mjs, so the app's TypeScript checks what it calls. Kept by hand
// beside it; packages/reading/tests checks that both name the same functions and constants.

export type ReadForm = 'W-2' | '1099-INT' | '1099-DIV';

/** [x, y, width, height], origin at the bottom-left corner of the page. */
export type Region = [number, number, number, number];

export interface ReadWord {
  readonly text: string;
  readonly box: readonly [number, number, number, number];
}

export interface ReadBox {
  readonly key: string;
  readonly field: string;
  readonly caption: string;
  readonly pairs?: boolean;
}

export interface GuardedAmount {
  readonly proposed: string | null;
  readonly kept: string | null;
  readonly reason: string | null;
}

export interface GuardedPair {
  readonly proposed: { readonly code: string; readonly amount: string } | null;
  readonly kept: { readonly code: string; readonly amount: string } | null;
  readonly reason: string | null;
}

export interface GuardedPairs {
  readonly pairs: readonly GuardedPair[];
  readonly reason: string | null;
}

export type Guarded = GuardedAmount | GuardedPairs;

export const READ_BOXES: Readonly<Record<ReadForm, readonly ReadBox[]>>;
export const PROMPT_VERSION: string;
export const READ_SYSTEM: string;
export const READ_MAX_TOKENS: number;
export const TEXT_LAYOUT: string;
export function readUserTemplate(form: ReadForm): string;
export function cleanAmount(text: string): string;
export function toCents(amount: string): bigint;
export function parseReading(text: string): Readonly<Record<string, unknown>> | null;
export function readGuard(
  form: ReadForm,
  reading: Readonly<Record<string, unknown>> | null,
  words: readonly ReadWord[],
  options?: { readonly position?: boolean },
): Readonly<Record<string, Guarded>>;
export function keptRegions(form: ReadForm, key: string, amount: string, words: readonly ReadWord[]): Region[];
export function pairRegions(code: string, amount: string, words: readonly ReadWord[]): Region[];
