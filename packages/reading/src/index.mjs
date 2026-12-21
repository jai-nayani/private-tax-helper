// T-MOB-06 (D-131): the reading code the app and the G-RT tools share, so that the app guards the
// model's answer with exactly what G-RT measured. Synthetic only. Not reviewed or endorsed by the
// IRS.
export { READ_BOXES } from './boxes.mjs';
export { PROMPT_VERSION, READ_MAX_TOKENS, READ_SYSTEM, TEXT_LAYOUT, readUserTemplate } from './prompts.mjs';
export { cleanAmount, parseReading, readGuard, toCents } from './read-guard.mjs';
export { captionView, keptRegions, pairRegions, pairView, valueView } from './position.mjs';
