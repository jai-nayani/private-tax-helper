// Integer cents to the engine's decimal strings, by string operations only (D-58).

export class MoneyError extends Error {
  readonly code = 'BAD_MONEY';
  readonly field: string;
  constructor(field: string, value: unknown) {
    super(`BAD_MONEY: ${field} must be a whole, non-negative, safe number of cents, not ${String(value)}`);
    this.name = 'MoneyError';
    this.field = field;
  }
}

/** 123456 -> "1234.56"; 5 -> "0.05". Throws a MoneyError naming the field otherwise. */
export function centsToDecimal(cents: number, field: string): string {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new MoneyError(field, cents);
  const digits = String(cents).padStart(3, '0');
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

/** Sum of integer cents; the result must itself be a safe integer. */
export function sumCents(values: readonly number[], field: string): number {
  let total = 0;
  for (const value of values) {
    if (!Number.isSafeInteger(value) || value < 0) throw new MoneyError(field, value);
    total += value;
    if (!Number.isSafeInteger(total)) throw new MoneyError(field, total);
  }
  return total;
}
