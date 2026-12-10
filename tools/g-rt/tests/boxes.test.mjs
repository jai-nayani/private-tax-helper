// T-MOB-05b: every caption the model is asked about is one the synthetic documents print, as the
// generator writes it (tools/documents/layouts.mjs). Offline. Synthetic only.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { READ_BOXES } from '../boxes.mjs';

// The generator writes a two-line caption as a JavaScript string with a backslash-n; both sides are
// compared with each run of white space as one space.
const source = readFileSync(new URL('../../documents/layouts.mjs', import.meta.url), 'utf8')
  .replace(/\\n/g, ' ')
  .replace(/\s+/g, ' ');

describe('the captions', () => {
  it('are printed by the generator, word for word', () => {
    for (const [form, boxes] of Object.entries(READ_BOXES)) {
      for (const box of boxes) {
        if (box.pairs === true) continue;
        expect(source, `${form} ${box.key}`).toContain(box.caption.replace(/\s+/g, ' '));
      }
    }
  });

  it('give each form its own keys once, with box 12 of the W-2 as the pair list', () => {
    for (const [form, boxes] of Object.entries(READ_BOXES)) {
      const keys = boxes.map((box) => box.key);
      expect(new Set(keys).size, form).toBe(keys.length);
    }
    expect(READ_BOXES['W-2'].find((box) => box.key === 'box12').pairs).toBe(true);
  });
});
