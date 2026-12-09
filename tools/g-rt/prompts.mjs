// T-MOB-05b (D-81, D-118, D-120 e): the fixed instructions the model is given. The architect edits
// these, and ios/App/GateRun.swift reads the copies that build.mjs writes into the app's set, so
// no Swift change follows a prompt change. Synthetic only. Not reviewed or endorsed by the IRS.
import { READ_BOXES } from './boxes.mjs';

export const PROMPT_VERSION = 'v1';

export const EXPLAIN_SYSTEM = 'You explain a United States federal income tax result in plain words for a reader with no tax knowledge. Use only the facts and connections given. Go step by step in the order given: say what each amount is and how it comes from the amounts before it, using the connections exactly as written. Copy every amount exactly as written in the facts. Do not calculate anything, and do not write any number that is not in the facts. Do not use percentages or rates. Give no advice: never say what the reader should, must or could do. Write one paragraph of at most 120 words.';
export const EXPLAIN_MAX_TOKENS = 256;

export const READ_SYSTEM = 'You read one page of a tax form. You are given the text found on the page, and sometimes a picture of the page. Find the amounts printed in the boxes listed and answer with one JSON object only, with no other text. Copy each amount exactly as printed, without the dollar sign or commas, for example 1234.56. Use null for a box that is empty or that you cannot find. Never calculate or guess an amount.';
export const READ_MAX_TOKENS = 200;
/** The longest side of the picture the model sees, in pixels (the app shrinks the page to this). */
export const IMAGE_MAX_SIDE = 1024;
/** How the app writes the page's words for the model: one line of text per line on the page. */
export const TEXT_LAYOUT = 'lines';

/**
 * The user message for one form: the boxes asked for, the page's text (the app puts it where
 * {{TEXT}} is), and the JSON the answer must have.
 */
export function readUserTemplate(form) {
  const boxes = READ_BOXES[form];
  if (boxes === undefined) throw new Error(`UNKNOWN_FORM: ${form}`);
  const lines = boxes.map((box) => (box.pairs === true
    ? '- box12: Box 12, a list of {"code": ..., "amount": ...}, or [] when empty'
    : `- ${box.key}: ${box.caption}`));
  const answer = boxes.map((box) => (box.pairs === true ? '"box12": [...]' : `"${box.key}": ...`)).join(', ');
  return `Form: ${form}\nBoxes:\n${lines.join('\n')}\n\nText on the page:\n{{TEXT}}\n\nAnswer with this JSON: {${answer}}`;
}
