// T-INT-06: money the user types or checks. Integer cents as strings of digits; no floating point
// anywhere (AGENTS.md Never 9).

/** At most ten digits of dollars, plain or in groups of three, with or without two digits of cents. */
const TYPED = /^([0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.([0-9]{2}))?$/;

/** What the user typed, as cents: "$1,234.56" gives "123456". Null for anything else. */
export function typedCents(text: string): string | null {
  const match = TYPED.exec(text.trim().replace(/^\$\s*/, ''));
  if (match === null) return null;
  const [, grouped = '', cents = '00'] = match;
  const dollars = grouped.replaceAll(',', '');
  if (dollars.length > 10) return null;
  return BigInt(dollars + cents).toString();
}

/** Cents as the amount to show: "123456" gives "1,234.56". String work only. */
export function amountText(cents: string): string {
  const padded = cents.padStart(3, '0');
  const dollars = padded.slice(0, -2).replace(/\B(?=(?:[0-9]{3})+$)/g, ',');
  return `${dollars}.${padded.slice(-2)}`;
}

/** A whole-dollar amount of the engine's output, in cents: 123400 gives "$1,234". */
export function dollarsText(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0 || cents % 100 !== 0) throw new Error('an amount of the estimate is not whole dollars');
  return `$${amountText(String(cents)).slice(0, -3)}`;
}
