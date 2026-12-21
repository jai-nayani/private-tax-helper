// T-MOB-06 (D-131): one page of a document, read by the model in the app as a given form, and only
// what the reading guard keeps (D-120 e), with the places each kept value is printed. The model
// proposes and nothing more: its text goes to the guard and nowhere else, and no value here is
// confirmed until the user confirms it (T-INT-06). The guard, the prompt and the page text are the
// ones gate G-RT measured (packages/reading). Money stays a string of digits (AGENTS.md Never 9).
import {
  READ_BOXES, READ_MAX_TOKENS, READ_SYSTEM, TEXT_LAYOUT, PROMPT_VERSION, captionView, keptRegions, pairRegions, pairView, parseReading, readGuard, readUserTemplate, toCents,
  valueView, type Guarded, type GuardedAmount, type GuardedPairs, type PageSize, type PlaceView, type ReadForm, type ReadWord, type Region,
} from '../../reading/src/index.mjs';
import type { NativeBridge, PageText, ReadPageReply } from './native.ts';

export type { PlaceView, ReadForm, Region };

/** A value the guard kept, with the places of the page it is printed. */
export interface KeptBox {
  readonly key: string;
  /** The TaxInput field the box holds. */
  readonly field: string;
  /** As the guard kept it, for example "1234.56". */
  readonly amount: string;
  /** Integer cents, as a string of digits. */
  readonly cents: string;
  readonly regions: readonly Region[];
  /** Where to show it: the box's place and the part of the page around it (T-INT-06). */
  readonly view: PlaceView;
}

/** A box for the user to type: nothing was proposed (reason null), or the guard did not keep it. */
export interface LeftBox {
  readonly key: string;
  readonly field: string;
  readonly reason: string | null;
  /** The part of the page that shows the box, to see whether it is blank; null when the page shows no caption for it. */
  readonly crop: Region | null;
}

/** A W-2 box 12 code and amount the guard kept. */
export interface KeptPair {
  readonly code: string;
  readonly amount: string;
  readonly cents: string;
  readonly regions: readonly Region[];
  readonly view: PlaceView;
}

export interface FormReading {
  readonly form: ReadForm;
  readonly page: number;
  readonly source: PageText['source'];
  readonly unit: PageText['unit'];
  readonly kept: readonly KeptBox[];
  readonly left: readonly LeftBox[];
  /** W-2 box 12 pairs kept; empty for the 1099s. */
  readonly pairs: readonly KeptPair[];
  /** W-2 box 12 pairs the model proposed and the guard did not keep. */
  readonly pairsLeft: number;
  /** The box 13 checkboxes are always asked on a W-2 (D-120 e). */
  readonly askBox13: boolean;
  readonly promptVersion: string;
  /** The model stopped before it finished its answer. */
  readonly cutShort: boolean;
}

const isPairs = (entry: Guarded): entry is GuardedPairs => 'pairs' in entry;

/** What the guard keeps of the model's answer. Nothing else from the answer is copied anywhere. */
export function guardReading(form: ReadForm, answer: string, pageText: PageText, stopReason: ReadPageReply['stopReason']): FormReading {
  const words: ReadWord[] = pageText.words.map((word) => ({ text: word.text, box: word.bbox }));
  const result = readGuard(form, parseReading(answer), words);
  const size: PageSize = { width: pageText.width, height: pageText.height };
  const kept: KeptBox[] = [];
  const left: LeftBox[] = [];
  const pairs: KeptPair[] = [];
  let pairsLeft = 0;
  for (const box of READ_BOXES[form]) {
    const entry = result[box.key];
    if (entry === undefined) throw new Error(`the guard gave nothing for ${form} ${box.key}`);
    if (isPairs(entry)) {
      // A list that is not a list is a proposal that could not be kept, too.
      if (entry.reason === 'FORMAT') pairsLeft += 1;
      for (const pair of entry.pairs) {
        if (pair.kept === null) {
          if (pair.reason !== null) pairsLeft += 1;
          continue;
        }
        const { code, amount } = pair.kept;
        const view = shown(pairView(code, amount, words, size), `box 12 code ${code}`);
        pairs.push({ code, amount, cents: toCents(amount).toString(), regions: pairRegions(code, amount, words), view });
      }
      continue;
    }
    addBox(form, box.key, box.field, entry, words, size, kept, left);
  }
  return {
    form,
    page: pageText.page,
    source: pageText.source,
    unit: pageText.unit,
    kept,
    left,
    pairs,
    pairsLeft,
    askBox13: form === 'W-2',
    promptVersion: PROMPT_VERSION,
    cutShort: stopReason === 'max-tokens' || stopReason === 'cancelled',
  };
}

/** A value the guard kept is printed on the page; if it has no place, the code is wrong. */
function shown(view: PlaceView | null, what: string): PlaceView {
  if (view === null) throw new Error(`no place on the page for ${what}`);
  return view;
}

function addBox(form: ReadForm, key: string, field: string, entry: GuardedAmount, words: readonly ReadWord[], size: PageSize, kept: KeptBox[], left: LeftBox[]): void {
  if (entry.kept === null) {
    left.push({ key, field, reason: entry.reason, crop: captionView(form, key, words, size)?.crop ?? null });
    return;
  }
  kept.push({
    key, field, amount: entry.kept, cents: toCents(entry.kept).toString(), regions: keptRegions(form, key, entry.kept, words),
    view: shown(valueView(form, key, entry.kept, words, size), `${form} ${key}`),
  });
}

/** Reads one page of an added document as `form`. The app's errors are passed on as they are. */
export async function readForm(bridge: NativeBridge, id: string, page: number, form: ReadForm): Promise<FormReading> {
  const pageText = await bridge.documentText(id, page);
  const reply = await bridge.readPage({
    id, page, system: READ_SYSTEM, user: readUserTemplate(form), maxTokens: READ_MAX_TOKENS, layout: TEXT_LAYOUT,
  });
  return guardReading(form, reply.text, pageText, reply.stopReason);
}
