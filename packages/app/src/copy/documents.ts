// T-MOB-03: the add-documents screen's words in the iPhone app, in one place, so the plain-language
// review (T-APP-09) changes them here. Native code answers with codes (a refusal, an error); every
// sentence the user reads for one is here. The browser version of the screen keeps its own words in
// screens/Documents.tsx.
import type { RefusalCode } from '../native.ts';

export const APP_INTRO =
  'Scan your 2026 Forms W-2, 1099-INT and 1099-DIV with the camera, or choose PDFs or photos from Files. They stay on this iPhone and are gone when you close the app.';

export const SCAN_BUTTON = 'Scan with the camera';
export const FILES_BUTTON = 'Choose from Files';

/** Why a file could not be read, by the code the app gives. Each says what to do instead. */
export const REFUSAL: Readonly<Record<RefusalCode, string>> = {
  FILE_TOO_LARGE: 'This file is over 50 MB, too large to read. Remove it, and type the boxes in instead.',
  FILE_NOT_SUPPORTED: 'This is not a PDF or a photo, so it cannot be read. Remove it, and type the boxes in instead.',
  FILE_UNREADABLE: 'This file could not be opened. Remove it, and type the boxes in instead.',
  PDF_LOCKED: 'This PDF has a password, so it cannot be read. Remove it, and type the boxes in instead.',
  TOO_MANY_PAGES: 'This document has more than 50 pages, too many to read. Remove it, and type the boxes in instead.',
  NO_PAGES: 'This document has no pages. Remove it.',
};

export const SCAN_UNAVAILABLE = 'The camera scanner is not available on this iPhone. Choose from Files instead.';
export const BUSY = 'A document is still being read. Wait for it to finish.';
export const FAILED = 'The document could not be read. Try again, or type the boxes in.';
export const NOTHING_ADDED = 'No document added.';
export const READING = 'Reading your document...';

export const TEXT_FOUND = 'Text found.';
export const NO_TEXT = 'No text found. Remove it, and type the boxes in instead.';

export function textFoundOn(found: number, pages: number): string {
  return `Text found on ${found} of ${pages} pages.`;
}

export function pagesText(pages: number): string {
  return pages === 1 ? '1 page' : `${pages} pages`;
}
