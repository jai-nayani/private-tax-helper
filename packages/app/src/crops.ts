// T-INT-06 (D-132 a): the address of a picture of part of a page, which the iPhone app answers from
// memory (ios/App/Documents/PageCrop.swift). It holds a document id, a page number and places on
// the page, never a value or a name.
import type { Region } from './reading.ts';

/** Four numbers as the app takes them: none below zero, at most two decimals. */
function numbers(region: Region): string {
  return region.map((n) => Math.max(0, n).toFixed(2).replace(/\.?0+$/, '')).join(',');
}

export function cropUrl(documentId: string, page: number, crop: Region, mark: Region | null): string {
  const address = `/page-crop?document=${documentId}&page=${page}&crop=${numbers(crop)}`;
  return mark === null ? address : `${address}&mark=${numbers(mark)}`;
}
