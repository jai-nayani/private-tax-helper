// The keys of TaxInput.screening, in the schema's order (T-ENG-07, D-112): the questions the app
// asks before any document is added (T-APP-02), and that the scope guard reads.
import type { Screening } from './types.ts';
import { schema } from './validate.ts';

const definition = (schema as { $defs: { Screening: { properties: Record<string, unknown> } } }).$defs.Screening;

export const SCREENING_KEYS: readonly (keyof Screening)[] = Object.freeze(Object.keys(definition.properties) as (keyof Screening)[]);
