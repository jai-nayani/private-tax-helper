// T-MOB-05b (D-81): the guard on an explanation. A model's text is kept only when it passes every
// check, in this order: it is not empty; it has at most 150 words; it has no percentage; it has no
// spelled-out number above ten; it gives no advice; every number in it is a number of the facts or
// of a label. Otherwise the text is discarded and the template text is shown (D-81). Synthetic only.
// Not reviewed or endorsed by the IRS.
import { canonical } from './read-guard.mjs';

const MAX_WORDS = 150;
const NUMBER_WORDS = new Set([
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
  'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
  'hundred', 'thousand', 'million', 'billion', 'trillion', 'dozen',
]);
const ADVICE = [/\byou should\b/i, /\byou must\b/i, /\bwe recommend\b/i, /\bi recommend\b/i, /\badvice\b/i];
/** A number as written: an optional "$", digits with optional commas, and optional decimals. */
const NUMBER = /\$?\d+(?:,\d{3})*(?:\.\d+)?/g;
/** Names that hold digits and are not numbers of the result. */
const FORM_NAMES = /\bW-2\b|\b1099-INT\b|\b1099-DIV\b|\bForm 1040\b/gi;

/** The numbers the text may use: every fact that is a number, and every number written in a label. */
function allowedNumbers(sheet) {
  const allowed = new Set();
  for (const fact of sheet.facts) {
    if (/^\d/.test(fact.value)) allowed.add(canonical(fact.value.replace(/[$,]/g, '')));
    for (const found of fact.label.match(NUMBER) ?? []) allowed.add(canonical(found.replace(/[$,]/g, '')));
  }
  return allowed;
}

/**
 * The guard. Returns { ok: true } or { ok: false, reason } with the reason: EMPTY, TOO_LONG, PERCENT,
 * NUMBER_WORD, ADVICE, or NUMBER_NOT_IN_FACTS followed by the number (for the report).
 */
export function explainGuard(text, sheet) {
  if (text.trim() === '') return { ok: false, reason: 'EMPTY' };
  if (text.trim().split(/\s+/).length > MAX_WORDS) return { ok: false, reason: 'TOO_LONG' };
  if (/%|\bpercent\b/i.test(text)) return { ok: false, reason: 'PERCENT' };
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  if (words.some((word) => NUMBER_WORDS.has(word))) return { ok: false, reason: 'NUMBER_WORD' };
  if (ADVICE.some((pattern) => pattern.test(text))) return { ok: false, reason: 'ADVICE' };
  const allowed = allowedNumbers(sheet);
  const stripped = text.replace(FORM_NAMES, ' ');
  for (const found of stripped.match(NUMBER) ?? []) {
    if (!allowed.has(canonical(found.replace(/[$,]/g, '')))) return { ok: false, reason: `NUMBER_NOT_IN_FACTS: ${found}` };
  }
  return { ok: true };
}
