// T-MOB-05b (D-120 e): the answer of the reading model, parsed and guarded. An amount is kept only
// when it is an amount (FORMAT) and it is printed on the page as the model's words (NOT_IN_TEXT).
// W-2 box 12 is a list of code and amount pairs: a code must be one of the 2026 box 12 codes and be
// printed on the page (CODE, CODE_NOT_IN_TEXT). A box the model leaves empty proposes nothing.
//
// This is the reading guard of D-120 (e) without its position check: a value must also sit where
// its box is on the form. That check is T-MOB-06's, so the rates this scorer gives are before it.
//
// Money is never a float: an amount is kept as its digits, compared as exact decimals, and turned
// into cents with BigInt (AGENTS.md Never 9). The model's numbers are read from their source text.
// Synthetic only. Not reviewed or endorsed by the IRS.
import { W2_BOX12_CODES_2026 } from '../../packages/contracts/src/index.ts';
import { READ_BOXES } from './boxes.mjs';

export { READ_BOXES };

const AMOUNT = /^\d{1,10}(\.\d{1,2})?$/;
const NOTHING = Object.freeze({ proposed: null, kept: null, reason: null });
const NOT_JSON = Object.freeze({ proposed: null, kept: null, reason: 'NOT_JSON' });

/** An amount without "$", commas or spaces. */
export function cleanAmount(text) {
  return text.replace(/[$,\s]/g, '');
}

/** The exact decimal in its canonical form: no leading zeros, no zeros after the point. */
export function canonical(decimal) {
  const [whole, fraction = ''] = decimal.split('.');
  const digits = whole.replace(/^0+(?=\d)/, '');
  const trimmed = fraction.replace(/0+$/, '');
  return trimmed === '' ? digits : `${digits}.${trimmed}`;
}

/** The cents of an amount that has passed AMOUNT: digit strings and BigInt only. */
export function toCents(amount) {
  if (!AMOUNT.test(amount)) throw new Error(`NOT_AN_AMOUNT: ${amount}`);
  const [whole, fraction = ''] = amount.split('.');
  return BigInt(whole) * 100n + BigInt(`${fraction}00`.slice(0, 2));
}

/** Two words are on one line when their vertical centres differ by less than half the smaller height (as ReadingOrder.sameLine). */
export function sameLine(a, b) {
  const centre = (box) => box[1] + box[3] / 2;
  return Math.abs(centre(a.box) - centre(b.box)) < Math.min(a.box[3], b.box[3]) / 2;
}

/** The parsed answer, or null when there is no JSON object in the text. Numbers keep their source text. */
export function parseReading(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end < start) return null;
  let value;
  try {
    value = JSON.parse(text.slice(start, end + 1), (_key, parsed, context) => (typeof parsed === 'number' ? context.source : parsed));
  } catch (error) {
    // Text that is not JSON is an answer the scorer counts as NOT_JSON; any other error is a fault here.
    if (error instanceof SyntaxError) return null;
    throw error;
  }
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value : null;
}

/** Whether `amount` (cleaned) is printed on the page: one word, or two or three neighbours on one line, joined and cleaned. */
function printedAs(amount, words) {
  const target = canonical(amount);
  for (let start = 0; start < words.length; start += 1) {
    let joined = '';
    for (let end = start; end < Math.min(words.length, start + 3); end += 1) {
      if (end > start && !sameLine(words[end - 1], words[end])) break;
      joined += cleanAmount(words[end].text);
      if (joined !== '' && canonical(joined) === target) return true;
    }
  }
  return false;
}

/** Whether the word `code` (upper case) is printed on the page. */
const printedAsWord = (code, words) => words.some((word) => word.text.trim().toUpperCase() === code);

/** One amount, guarded: { proposed, kept, reason }. `proposed` is the cleaned amount, or the raw text when it is not an amount. */
function amountBox(value, words) {
  if (value === undefined || value === null) return NOTHING;
  const raw = typeof value === 'string' ? value : JSON.stringify(value);
  if (raw.trim() === '') return NOTHING;
  const cleaned = cleanAmount(raw);
  if (!AMOUNT.test(cleaned)) return { proposed: raw, kept: null, reason: 'FORMAT' };
  if (!printedAs(cleaned, words)) return { proposed: cleaned, kept: null, reason: 'NOT_IN_TEXT' };
  return { proposed: cleaned, kept: cleaned, reason: null };
}

/** One W-2 box 12 pair: { proposed: { code, amount } | null, kept: { code, amount } | null, reason }. */
function pairGuard(entry, words) {
  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return { proposed: null, kept: null, reason: 'FORMAT' };
  const code = String(entry.code ?? '').trim().toUpperCase();
  const amount = amountBox(entry.amount, words);
  if (amount.proposed === null) return NOTHING;
  const proposed = { code, amount: amount.proposed };
  if (!W2_BOX12_CODES_2026.includes(code)) return { proposed, kept: null, reason: 'CODE' };
  if (!printedAsWord(code, words)) return { proposed, kept: null, reason: 'CODE_NOT_IN_TEXT' };
  if (amount.reason !== null) return { proposed, kept: null, reason: amount.reason };
  return { proposed, kept: { code, amount: amount.kept }, reason: null };
}

/** W-2 box 12: { pairs: [pairGuard ...], reason } where reason is set when the list itself is wrong. */
function pairsBox(reading, words) {
  if (reading === null) return { pairs: [], reason: 'NOT_JSON' };
  const value = reading.box12;
  if (value === undefined || value === null) return { pairs: [], reason: null };
  if (!Array.isArray(value)) return { pairs: [], reason: 'FORMAT' };
  return { pairs: value.map((entry) => pairGuard(entry, words)), reason: null };
}

/**
 * Every box asked for on `form`, guarded. `reading` is parseReading's result (null when there is
 * none) and `words` the page's words in reading order, each { text, box: [x, y, w, h] }.
 * Returns { [key]: { proposed, kept, reason } } for each amount box and { pairs, reason } for box 12.
 */
export function readGuard(form, reading, words) {
  const boxes = READ_BOXES[form];
  if (boxes === undefined) throw new Error(`UNKNOWN_FORM: ${form}`);
  const result = {};
  for (const box of boxes) {
    if (box.pairs === true) result[box.key] = reading === null ? { pairs: [], reason: 'NOT_JSON' } : pairsBox(reading, words);
    else result[box.key] = reading === null ? NOT_JSON : amountBox(reading[box.key], words);
  }
  return result;
}
