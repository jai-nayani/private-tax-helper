// T-APP-01: the app's screens, one per URL hash (#/, #/documents ...). A hash route needs no
// server rewrite, so any static host serves the one page, and the back button works. No route
// takes a parameter: nothing the user typed or chose ever goes into the URL.

export type ScreenId =
  | 'landing' | 'questions' | 'notCovered' | 'documents' | 'check' | 'typeW2' | 'type1099Int' | 'type1099Div' | 'aboutYou' | 'dependents' | 'estimate';

export interface Route {
  readonly id: ScreenId;
  readonly hash: string;
  /** The screen's name, used in the page title. */
  readonly title: string;
  /** The card that builds the screen, while it shows "not built yet". */
  readonly builtBy?: string;
}

export interface NotFound {
  readonly id: 'notFound';
  readonly title: string;
}

export const ROUTES: readonly Route[] = [
  { id: 'landing', hash: '#/', title: 'Start' },
  { id: 'questions', hash: '#/questions', title: 'A few questions first' },
  { id: 'notCovered', hash: '#/not-covered', title: 'Not covered' },
  { id: 'documents', hash: '#/documents', title: 'Add your documents' },
  { id: 'check', hash: '#/documents/check', title: 'Check the boxes' },
  { id: 'typeW2', hash: '#/documents/type/w2', title: 'Type in a Form W-2', builtBy: 'T-INT-02' },
  { id: 'type1099Int', hash: '#/documents/type/1099-int', title: 'Type in a Form 1099-INT', builtBy: 'T-INT-02' },
  { id: 'type1099Div', hash: '#/documents/type/1099-div', title: 'Type in a Form 1099-DIV', builtBy: 'T-INT-02' },
  { id: 'aboutYou', hash: '#/about-you', title: 'About you' },
  { id: 'dependents', hash: '#/dependents', title: 'Children and other dependents' },
  { id: 'estimate', hash: '#/estimate', title: 'Your estimate' },
];

export const NOT_FOUND: NotFound = { id: 'notFound', title: 'Page not found' };

/** The route for a location hash. An empty hash is the start; a trailing slash is ignored. */
export function routeFor(hash: string): Route | NotFound {
  const full = hash === '' || hash === '#' ? '#/' : hash;
  // One trailing slash after a name ("#/documents/"), never one that leaves "#/" ("#//").
  const path = full.length > 2 && /[^/]\/$/.test(full) ? full.slice(0, -1) : full;
  return ROUTES.find((route) => route.hash === path) ?? NOT_FOUND;
}

/** The hash of a screen, for links. */
export function hashOf(id: ScreenId): string {
  const route = ROUTES.find((candidate) => candidate.id === id);
  if (route === undefined) throw new Error(`no route for screen ${id}`);
  return route.hash;
}
