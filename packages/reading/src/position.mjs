// T-MOB-05g (D-130 n, D-120 e): the position check of the reading guard. A value the model
// proposes counts for a box only when its words sit where that box is on the form: under the
// box's printed caption, inside that caption's column, or on the caption's line to its right; a
// W-2 box 12 amount sits right after its code. A value that sits under another box's caption, or
// nowhere that has one, is not kept. This is what separates Box 10 from Box 11 when one of them is
// blank and the page text has one amount under the pair of captions.
//
// The words are first turned and put in reading order as the app does before the model reads the
// page (GateRun.levelled and ReadingOrder.sorted), so a tilted photo is checked on level lines.
// Where the page shows no caption for the box (a garbled photo, a layout without it) there is
// nothing to check against and the value is not refused here. A page whose captions stand one
// under the other (a list or a statement) is not checked either: there an amount sits on its
// caption's line, and in a folded or tilted photo that line can be a whole row off (D-130 p); nor is a box 12
// pair there, the code and the amount of a list standing a page's width apart (D-130 s). Every distance is in the units of
// the page, scaled by the height of the caption's words; no money is parsed or compared as a
// number (AGENTS.md Never 9).
// Synthetic only. Not reviewed or endorsed by the IRS.
import { READ_BOXES } from './boxes.mjs';
import { canonical, cleanAmount, sameLine } from './amounts.mjs';

/** The numbers the check is tuned with (measured on tests/documents/train, D-130 n). */
export const POSITION = Object.freeze({
  line: 1.0, // a value is on its caption's line when their vertical centres differ by less than this many of the smaller height
  row: 2.0, // two captions are on one row when their vertical centres differ by less than this many caption heights
  slack: 0.5, // horizontal slack, in caption heights
  anchor: 3, // the first words of a caption that find it on the page
  fuzzy: 6, // a caption word of n letters (at least 5) may differ from the printed word by up to ceil(n / fuzzy) edits
  list: 3, // a page with at least this many captions whose left edges are within `aligned` caption heights is a list
  aligned: 3, // see `list`: the median height of the page's captions, times this
});

const AMOUNT_LIKE = /^\d{1,10}(\.\d{1,2})?$/;
const BOX_NUMBER = /^\d{1,2}[a-e]?$/;

const centreY = (box) => box[1] + box[3] / 2;
const centreX = (box) => box[0] + box[2] / 2;
const onLine = (a, b) => Math.abs(centreY(a) - centreY(b)) < Math.min(a[3], b[3]) * POSITION.line;

/** The words turned about the origin by the tilt of the page's lines (a port of GateRun.levelled). Fewer than 8 pairs: unchanged. */
export function levelled(words) {
  const slopes = [];
  for (const word of words) {
    let nearest = null;
    const middle = centreX(word.box);
    for (const other of words) {
      if (!(other.box[0] > middle)) continue;
      const height = Math.max(word.box[3], other.box[3]);
      const gap = other.box[0] - (word.box[0] + word.box[2]);
      const rise = centreY(other.box) - centreY(word.box);
      const run = centreX(other.box) - middle;
      if (!(gap >= -height / 2 && gap < 2 * height && Math.abs(rise) < height && run > 0)) continue;
      if (nearest !== null && nearest.gap <= gap) continue;
      nearest = { gap, slope: rise / run };
    }
    if (nearest !== null) slopes.push(nearest.slope);
  }
  if (slopes.length < 8) return words;
  slopes.sort((a, b) => a - b);
  const tilt = Math.atan(slopes[Math.floor(slopes.length / 2)]);
  const [sine, cosine] = [Math.sin(tilt), Math.cos(tilt)];
  return words.map((word) => {
    const [x, y] = [centreX(word.box), centreY(word.box)];
    const width = word.box[2];
    const height = Math.max(word.box[3] - width * Math.abs(sine), word.box[3] * 0.3);
    const [cx, cy] = [x * cosine + y * sine, -x * sine + y * cosine];
    return { text: word.text, box: [cx - width / 2, cy - height / 2, width, height] };
  });
}

/** The words top to bottom, then left to right, lines being words on one line (a port of ReadingOrder.sorted; y grows upward). */
export function inReadingOrder(words) {
  const byHeight = [...words].sort((a, b) => centreY(b.box) - centreY(a.box));
  const lines = [];
  for (const word of byHeight) {
    const last = lines[lines.length - 1];
    if (last !== undefined && sameLine(last[last.length - 1], word)) last.push(word);
    else lines.push([word]);
  }
  return lines.flatMap((line) => line.sort((a, b) => a.box[0] - b.box[0]));
}

const pageWords = (words) => inReadingOrder(levelled(words));

const norm = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The caption without its box number, as the first POSITION.anchor normalised words. */
const anchorWords = (caption) => caption.replace(/^\d+[a-z]?\s+/, '').split(/\s+/).map(norm).filter(Boolean).slice(0, POSITION.anchor);

function edits(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
}

const isWord = (printed, wanted) => printed === wanted || (wanted.length >= 5 && edits(printed, wanted) <= Math.ceil(wanted.length / POSITION.fuzzy));

const spanOf = (words) => {
  const x0 = Math.min(...words.map((w) => w.box[0]));
  const x1 = Math.max(...words.map((w) => w.box[0] + w.box[2]));
  const y0 = Math.min(...words.map((w) => w.box[1]));
  const y1 = Math.max(...words.map((w) => w.box[1] + w.box[3]));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
};

/** Where each asked box's caption is printed on the page: [{ key, x, y, w, h }], one per place it is printed. */
export function captionsOf(form, words) {
  const printed = words.map((w) => norm(w.text));
  const found = [];
  for (const box of READ_BOXES[form]) {
    if (box.pairs === true) continue;
    const wanted = anchorWords(box.caption);
    for (let start = 0; start + wanted.length <= words.length; start += 1) {
      if (wanted.every((word, k) => isWord(printed[start + k], word))) found.push({ key: box.key, ...spanOf(words.slice(start, start + wanted.length)) });
    }
  }
  return found;
}

/** Every place `amount` (cleaned) is printed: one word, or two or three neighbours on one line. [{ x, y, w, h }] */
export function amountPlaces(amount, words) {
  const target = canonical(amount);
  const found = [];
  for (let start = 0; start < words.length; start += 1) {
    let joined = '';
    for (let end = start; end < Math.min(words.length, start + 3); end += 1) {
      if (end > start && !sameLine(words[end - 1], words[end])) break;
      joined += cleanAmount(words[end].text);
      if (joined !== '' && canonical(joined) === target) found.push(spanOf(words.slice(start, end + 1)));
    }
  }
  return found;
}

const boxOf = (place) => [place.x, place.y, place.w, place.h];

/** The caption a printed amount belongs to: the caption on its line to its left, else the nearest caption above it in its column; null when there is none. */
function captionOwning(place, captions, words) {
  const [cx, cy] = [place.x + place.w / 2, place.y + place.h / 2];
  let best = null;
  for (const caption of captions) {
    const captionY = caption.y + caption.h / 2;
    const slack = POSITION.slack * caption.h;
    if (place.x >= caption.x + caption.w - slack && onLine(boxOf(caption), boxOf(place))) {
      const clear = !words.some((w) => w.box[0] >= caption.x + caption.w - slack && w.box[0] + w.box[2] <= place.x + slack
        && onLine(w.box, boxOf(place)) && AMOUNT_LIKE.test(cleanAmount(w.text)))
        && !captions.some((other) => other !== caption && other.x >= caption.x + caption.w - slack && other.x < place.x && onLine(boxOf(other), boxOf(place)));
      if (clear) {
        const distance = Math.abs(captionY - cy);
        if (best === null || best.kind !== 'line' || distance < best.distance) best = { caption, kind: 'line', distance };
        continue;
      }
    }
    if (cy < captionY - 0.5 * caption.h) {
      let right = Infinity;
      const sameRow = (centre) => Math.abs(centre - captionY) < caption.h * POSITION.row;
      for (const other of captions) {
        if (other !== caption && sameRow(other.y + other.h / 2) && other.x > caption.x + caption.w * 0.5) right = Math.min(right, other.x - slack);
      }
      for (const w of words) {
        if (BOX_NUMBER.test(w.text.trim()) && sameRow(centreY(w.box)) && w.box[0] > caption.x + caption.w * 0.5) right = Math.min(right, w.box[0] - slack);
      }
      if (cx >= caption.x - slack && cx < right) {
        const distance = captionY - cy;
        if (best === null || (best.kind === 'below' && distance < best.distance)) best = { caption, kind: 'below', distance };
      }
    }
  }
  return best;
}

/** Whether the captions stand one under the other, at one left edge: a list or a statement, not a grid. */
export function isListPage(captions) {
  if (captions.length < POSITION.list) return false;
  const lefts = captions.map((caption) => caption.x);
  const heights = captions.map((caption) => caption.h).sort((a, b) => a - b);
  return Math.max(...lefts) - Math.min(...lefts) < POSITION.aligned * heights[Math.floor(heights.length / 2)];
}

/** Whether the amount (cleaned) sits where box `key` of `form` is on the page. True when the page shows no caption for the box, and on a list page. */
export function amountInPlace(form, key, amount, rawWords) {
  const words = pageWords(rawWords);
  const captions = captionsOf(form, words);
  if (!captions.some((caption) => caption.key === key) || isListPage(captions)) return true;
  return amountPlaces(amount, words).some((place) => captionOwning(place, captions, words)?.caption.key === key);
}

/**
 * Whether a W-2 box 12 amount (cleaned) is printed right after its code on one line, with no word between them.
 * True on a list page: there the code and the amount stand in two columns of one row, a page's width apart, and
 * a tilt of the photo puts them a whole line off (D-130 s).
 */
export function pairInPlace(code, amount, rawWords) {
  const words = pageWords(rawWords);
  if (isListPage(captionsOf('W-2', words))) return true;
  const places = amountPlaces(amount, words);
  return words.some((word) => word.text.trim().toUpperCase() === code && places.some((place) => {
    if (place.x < word.box[0] + word.box[2] - POSITION.slack * word.box[3] || !onLine(word.box, boxOf(place))) return false;
    return !words.some((other) => other !== word && other.box[0] >= word.box[0] + word.box[2] - 1
      && other.box[0] + other.box[2] <= place.x + 1 && other.box[0] < place.x && onLine(other.box, boxOf(place)));
  }));
}

// MARK: Where a kept value is printed (T-MOB-06). The checks above say whether a value counts;
// the functions below say where it is, in the page's own coordinates, for the screen to show.

/** The page's words as the check sees them (levelled, in reading order), each still knowing its place in `rawWords`. */
const taggedWords = (rawWords) => inReadingOrder(levelled(rawWords).map((word, index) => ({ ...word, index })));

/** The words that make up each place the amount is printed, found as amountPlaces finds it. */
function placeWords(amount, words) {
  const target = canonical(amount);
  const found = [];
  for (let start = 0; start < words.length; start += 1) {
    let joined = '';
    for (let end = start; end < Math.min(words.length, start + 3); end += 1) {
      if (end > start && !sameLine(words[end - 1], words[end])) break;
      joined += cleanAmount(words[end].text);
      if (joined !== '' && canonical(joined) === target) found.push(words.slice(start, end + 1));
    }
  }
  return found;
}

/**
 * The places the amount is printed among `words`. readGuard looks for a split amount in the order
 * the words came in; when levelling puts them in another order, that order is searched too, so
 * that a value the guard kept always has a place.
 */
function placesOf(amount, words, rawWords) {
  const places = placeWords(amount, words);
  return places.length > 0 ? places : placeWords(amount, rawWords.map((word, index) => ({ ...word, index })));
}

/** The smallest box around the raw boxes of these words. */
const rawBox = (words, rawWords) => boxOf(spanOf(words.map((word) => rawWords[word.index])));

/**
 * Where box `key` of `form` reads the amount (cleaned): one region [x, y, w, h] per place, in the
 * coordinates of `rawWords`, in reading order. The places owned by the box's caption; every place
 * when the page shows no caption for the box, or is a list page. For any value readGuard keeps,
 * the regions are not empty.
 */
export function keptRegions(form, key, amount, rawWords) {
  const words = taggedWords(rawWords);
  const captions = captionsOf(form, words);
  const places = placesOf(amount, words, rawWords);
  const owned = !captions.some((caption) => caption.key === key) || isListPage(captions)
    ? places
    : places.filter((place) => captionOwning(spanOf(place), captions, words)?.caption.key === key);
  return owned.map((place) => rawBox(place, rawWords));
}

/**
 * The same for a W-2 box 12 pair, as pairInPlace decides it: the amount's places printed right
 * after the code word, each region taking in the code word. On a list page, the amount alone.
 */
export function pairRegions(code, amount, rawWords) {
  const words = taggedWords(rawWords);
  const places = placesOf(amount, words, rawWords);
  if (isListPage(captionsOf('W-2', words))) return places.map((place) => rawBox(place, rawWords));
  const regions = [];
  for (const place of places) {
    const span = spanOf(place);
    const codeWord = words.find((word) => word.text.trim().toUpperCase() === code
      && span.x >= word.box[0] + word.box[2] - POSITION.slack * word.box[3] && onLine(word.box, boxOf(span))
      && !words.some((other) => other !== word && other.box[0] >= word.box[0] + word.box[2] - 1
        && other.box[0] + other.box[2] <= span.x + 1 && other.box[0] < span.x && onLine(other.box, boxOf(span))));
    if (codeWord !== undefined) regions.push(rawBox([codeWord, ...place], rawWords));
  }
  return regions;
}

// MARK: What the confirm screen shows (T-INT-06, D-132 b): the place of a value and the part of
// the page around it, the box's printed caption with it. All in the page's own coordinates, cut to
// the page; `page` is { width, height }.

/** [x, y, width, height] cut to the page. */
function onPage([x, y, width, height], page) {
  const [left, bottom] = [Math.max(0, x), Math.max(0, y)];
  return [left, bottom, Math.min(page.width, x + width) - left, Math.min(page.height, y + height) - bottom];
}

const widened = ([x, y, width, height], left, bottom, right, top) => [x - left, y - bottom, width + left + right, height + bottom + top];

/** The smallest box around boxes [x, y, w, h]. */
const around = (boxes) => boxOf(spanOf(boxes.map((box) => ({ box }))));

/** The words that print a caption: those whose levelled centre lies inside its span. */
const captionWords = (caption, words) => words.filter((word) => {
  const [x, y] = [centreX(word.box), centreY(word.box)];
  return x >= caption.x && x <= caption.x + caption.w && y >= caption.y && y <= caption.y + caption.h;
});

/**
 * Where to show box `key`'s amount: { region, crop }, or null when the amount is not printed. The
 * region is the place keptRegions gives for the box (on a list page, the one next to the box's
 * caption); the crop holds it with the caption, or a fixed margin around it when there is none.
 */
export function valueView(form, key, amount, rawWords, page) {
  const words = taggedWords(rawWords);
  const captions = captionsOf(form, words);
  const own = captions.filter((caption) => caption.key === key);
  const places = placesOf(amount, words, rawWords);
  if (places.length === 0) return null;
  let place = places[0];
  let caption = null;
  if (own.length > 0 && isListPage(captions)) {
    let best = Infinity;
    for (const each of places) {
      for (const one of own) {
        const distance = Math.abs(centreY(boxOf(spanOf(each))) - (one.y + one.h / 2));
        if (distance < best) [best, place, caption] = [distance, each, one];
      }
    }
  } else if (own.length > 0) {
    for (const each of places) {
      const owner = captionOwning(spanOf(each), captions, words)?.caption;
      if (owner?.key === key) {
        [place, caption] = [each, owner];
        break;
      }
    }
  }
  const region = rawBox(place, rawWords);
  const height = region[3];
  const crop = caption === null
    ? widened(region, 12 * height, 2 * height, 6 * height, 4 * height)
    : widened(around([region, rawBox(captionWords(caption, words), rawWords)]), 2 * height, height, height, height);
  return { region, crop: onPage(crop, page) };
}

/**
 * Where to show a box nothing was kept for: { crop } from the box's caption on, far enough to see
 * whether the box is blank, or null when the page shows no caption for it.
 */
export function captionView(form, key, rawWords, page) {
  const words = taggedWords(rawWords);
  const captions = captionsOf(form, words);
  const caption = captions.find((each) => each.key === key);
  if (caption === undefined) return null;
  const [x, y, width, height] = rawBox(captionWords(caption, words), rawWords);
  const line = caption.h;
  if (isListPage(captions)) return { crop: onPage([x - 2 * line, y - 6 * line, page.width - x + 2 * line, height + 12 * line], page) };
  // The next caption to the right on the same row ends the box.
  const sameRow = captions.filter((other) => other !== caption
    && Math.abs(other.y + other.h / 2 - (caption.y + caption.h / 2)) < 2 * line && other.x > caption.x + caption.w * 0.5);
  const next = sameRow.length === 0 ? page.width : Math.min(...sameRow.map((other) => rawBox(captionWords(other, words), rawWords)[0]));
  const right = Math.max(next, x + width + line);
  return { crop: onPage([x - 2 * line, y - 6 * line, right - x + 2 * line, height + 7 * line], page) };
}

/** Where to show a W-2 box 12 pair: { region, crop }, the row around the pair, or null when it is not there. */
export function pairView(code, amount, rawWords, page) {
  const [region] = pairRegions(code, amount, rawWords);
  if (region === undefined) return null;
  const height = region[3];
  const crop = isListPage(captionsOf('W-2', taggedWords(rawWords)))
    ? [0, region[1] - 3 * height, page.width, height + 6 * height]
    : widened(region, 8 * height, 2 * height, 3 * height, 2 * height);
  return { region, crop: onPage(crop, page) };
}
