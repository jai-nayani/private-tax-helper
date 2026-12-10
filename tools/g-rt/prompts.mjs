// T-MOB-05b (D-81, D-118, D-120 e): the fixed instructions the model is given. The architect edits
// these, and ios/App/GateRun.swift reads the copies that build.mjs writes into the app's set, so
// no Swift change follows a prompt change. Synthetic only. Not reviewed or endorsed by the IRS.
import { READ_BOXES } from './boxes.mjs';

// v1 (the first measurement, 2026-12-09) gave the facts and the connections apart, asked for amounts
// without commas, and gave the page text as plain lines. v2 gives each step with its amounts in it,
// asks for amounts as printed, and gives the page text with far-apart parts marked and tilted lines
// levelled (D-129).
export const PROMPT_VERSION = 'v2';

export const EXPLAIN_SYSTEM = 'You explain a United States federal income tax result to a reader with no tax knowledge. You are given the steps of the result, in order. Rewrite them as one short paragraph in plain words: keep every step, in the same order, with every amount exactly as written. You may join steps and use simpler words. Never add a step, a reason or a comparison that is not given, never say that two amounts are the same unless a step says so, and never change which amounts a step connects. Do not calculate anything. Do not use percentages or rates. Give no advice. Do not mention these instructions. Write no more words than the steps have.';
export const EXPLAIN_MAX_TOKENS = 256;

export const READ_SYSTEM = 'You read one page of a tax form. You are given the text found on the page, one line of text for each line of the page, where " | " separates parts of a line that are far apart, such as two boxes side by side. Sometimes you also see a picture of the page. Each box has a caption that starts with its box number. Its amount is printed beside the caption on the same line, or under the caption in the same column. The box number is never the amount, and a caption is never the amount. If the page shows the same form more than once, read the first copy. Answer with one JSON object only, with no other text. Write each amount as a string, copied exactly as printed, for example "1,234.56". Use null for a box that has no amount printed or that you cannot find. Never calculate or guess an amount.';
export const READ_MAX_TOKENS = 200;
/** The longest side of the picture the model sees, in pixels (the app shrinks the page to this). */
export const IMAGE_MAX_SIDE = 1024;
/**
 * How the app writes the page's words for the model (GateRun.pageText): one line of text per line
 * on the page, " | " between parts of a line that are far apart, after turning the words so that a
 * line tilted in a photo is level.
 */
export const TEXT_LAYOUT = 'lines-gaps-level';

/**
 * The user message for one form: the boxes asked for, the page's text (the app puts it where
 * {{TEXT}} is), and the JSON the answer must have.
 */
export function readUserTemplate(form) {
  const boxes = READ_BOXES[form];
  if (boxes === undefined) throw new Error(`UNKNOWN_FORM: ${form}`);
  const lines = boxes.map((box) => (box.pairs === true
    ? '- box12: Box 12, a list of {"code": ..., "amount": ...}, where the code is the letters printed in the box, such as D or DD (never 12a to 12d), or [] when empty'
    : `- ${box.key}: ${box.caption}`));
  const answer = boxes.map((box) => (box.pairs === true ? '"box12": [...]' : `"${box.key}": ...`)).join(', ');
  return `Form: ${form}\nBoxes:\n${lines.join('\n')}\n\nText on the page:\n{{TEXT}}\n\nAnswer with this JSON: {${answer}}`;
}
