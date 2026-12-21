// T-INT-06: the screen's boxes are the contract's: every one, in its order, and no other.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { READ_BOXES } from '../../reading/src/index.mjs';
import { boxName, CONTRACT, FORM_FIELDS, FORMS, OTHER_FIELDS } from '../src/forms.ts';

const { $defs: defs } = JSON.parse(readFileSync(new URL('../../contracts/schemas/contracts.schema.json', import.meta.url), 'utf8'));
const isMoney = (property) => property.$ref === '#/$defs/Cents';

describe.each(FORMS)('the fields of %s', (form) => {
  const definition = defs[CONTRACT[form].definition];
  const entries = Object.entries(definition.properties);

  it('are every amount of the contract, in its order', () => {
    expect(FORM_FIELDS[form].map((field) => field.field)).toEqual(entries.filter(([, property]) => isMoney(property)).map(([name]) => name));
  });

  it('are with the other fields every property there is', () => {
    expect([...OTHER_FIELDS[form]].sort()).toEqual(entries.filter(([, property]) => !isMoney(property)).map(([name]) => name).sort());
  });

  it('require what the contract requires', () => {
    expect(FORM_FIELDS[form].filter((field) => field.required).map((field) => field.field))
      .toEqual(definition.required.filter((name) => isMoney(definition.properties[name])));
  });

  it('name each box as the contract describes it', () => {
    for (const field of FORM_FIELDS[form]) {
      const [box, words] = field.label.split(/: (.*)/);
      expect(definition.properties[field.field].description.toLowerCase().startsWith(`${box}, ${words}`.toLowerCase())).toBe(true);
      expect(boxName(field)).toBe(box.toLowerCase());
    }
  });

  it('say which boxes the model is asked for', () => {
    expect(FORM_FIELDS[form].filter((field) => field.readKey !== null).map((field) => [field.field, field.readKey]).sort())
      .toEqual(READ_BOXES[form].filter((box) => box.pairs !== true).map((box) => [box.field, box.key]).sort());
  });
});
