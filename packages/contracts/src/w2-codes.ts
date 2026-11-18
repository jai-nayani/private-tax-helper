/**
 * The Form W-2 box 12 codes for 2026, as listed in the "Form W-2 Reference Guide for Box 12
 * Codes", General Instructions for Forms W-2 and W-3 (2026), p.32 (IW2W3-2026 in
 * tests/sources/SOURCES.md). TA, TP and TT are new for 2026. There is no code I, O, U, X or CC.
 * How each code is handled is the scope guard's business (SCOPE.md section 4, T-ENG-07); a code
 * not in this list is refused there, never ignored.
 */
export const W2_BOX12_CODES_2026 = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N', 'P', 'Q', 'R', 'S', 'T', 'V', 'W', 'Y', 'Z',
  'AA', 'BB', 'DD', 'EE', 'FF', 'GG', 'HH', 'II',
  'TA', 'TP', 'TT',
] as const;

export type W2Box12Code2026 = (typeof W2_BOX12_CODES_2026)[number];
