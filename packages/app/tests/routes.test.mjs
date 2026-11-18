// T-APP-01: the route table.
import { describe, expect, it } from 'vitest';
import { hashOf, NOT_FOUND, routeFor, ROUTES } from '../src/routes.ts';

describe('routes', () => {
  it('give each screen one hash, with no parameter in it', () => {
    expect(new Set(ROUTES.map((route) => route.id)).size).toBe(ROUTES.length);
    expect(new Set(ROUTES.map((route) => route.hash)).size).toBe(ROUTES.length);
    for (const route of ROUTES) {
      // Lower-case words and slashes only: no query, no ":param", nothing a user typed.
      expect(route.hash).toMatch(/^#\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$/);
      expect(routeFor(route.hash)).toBe(route);
      expect(hashOf(route.id)).toBe(route.hash);
    }
  });

  it('send an empty hash to the start, and ignore a trailing slash', () => {
    for (const hash of ['', '#', '#/']) expect(routeFor(hash).id).toBe('landing');
    expect(routeFor('#/documents/').id).toBe('documents');
    expect(routeFor('#/documents/type/w2/').id).toBe('typeW2');
  });

  it('give "not found" for anything else', () => {
    for (const hash of ['#/nope', '#/documents?x=1', '#/DOCUMENTS', '#documents', '#//', '#/documents/type', '#/documents/type/w-2', '#/about-you/1']) {
      expect(routeFor(hash)).toBe(NOT_FOUND);
    }
  });

  it('list every screen a later card builds, so none ships unnoticed', () => {
    const notBuilt = Object.fromEntries(ROUTES.filter((route) => route.builtBy !== undefined).map((route) => [route.id, route.builtBy]));
    expect(notBuilt).toEqual({ typeW2: 'T-INT-02', type1099Int: 'T-INT-02', type1099Div: 'T-INT-02', aboutYou: 'T-APP-03' });
  });
});
