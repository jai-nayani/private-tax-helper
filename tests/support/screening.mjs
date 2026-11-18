// Screening answers for tests and tools (T-ENG-07, D-112). NO_SCREENING answers "no" to every
// screening question. The verifier's hand fixtures are drawn from a frame in which none of the
// class R or class C situations applies (docs/cards/T-VER-01.md), so withNoScreening(f.input) is
// that household as the app sends it. The fixture files themselves are never changed. Never used
// by the app: the app sends the user's own answers.
import { SCREENING_KEYS } from '../../packages/contracts/src/index.ts';

export const NO_SCREENING = Object.freeze(Object.fromEntries(SCREENING_KEYS.map((key) => [key, false])));

/** The input with every screening answer "no", or with `answers` changed from that. */
export const withNoScreening = (input, answers = {}) => ({ ...input, screening: { ...NO_SCREENING, ...answers } });
