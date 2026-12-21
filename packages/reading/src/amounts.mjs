// T-MOB-05g: the three small helpers the reading guard and its position check share, so neither
// imports the other. read-guard.mjs re-exports them: every earlier import of them still works.
// Synthetic only. Not reviewed or endorsed by the IRS.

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

/** Two words are on one line when their vertical centres differ by less than half the smaller height (as ReadingOrder.sameLine). */
export function sameLine(a, b) {
  const centre = (box) => box[1] + box[3] / 2;
  return Math.abs(centre(a.box) - centre(b.box)) < Math.min(a.box[3], b.box[3]) / 2;
}
