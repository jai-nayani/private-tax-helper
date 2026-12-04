// T-APP-01: the app's state, in memory only. Nothing here is written to localStorage,
// sessionStorage, IndexedDB, cookies or the Cache API, and nothing is sent anywhere: closing the
// tab erases it. The files the user chooses in a browser are kept as File objects; their contents
// are not read until the parsers (T-INT-03, T-INT-04) do it, on this device.
// T-MOB-03: in the iPhone app the page never holds a file. Native code adds, reads and keeps the
// documents, and the page holds only the summary of each (nativeDocuments), as the app told it.
import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react';
import { findBridge, type DocumentSummary } from './native.ts';

/** "pdf": a PDF the parsers will read. "unsupported": any other file, listed with its reason. */
export type DocumentKind = 'pdf' | 'unsupported';

export interface ChosenDocument {
  readonly id: number;
  readonly file: File;
  readonly kind: DocumentKind;
}

/**
 * Where the page is running. "browser": no bridge, files are chosen in the page. "checking": the
 * app's bridge is there and has not answered hello yet. "app": inside the iPhone app, documents
 * come from native code. "bridgeFailed": the bridge is there but is not one this page can use.
 */
export type Mode = 'browser' | 'checking' | 'app' | 'bridgeFailed';

export interface AppState {
  readonly documents: readonly ChosenDocument[];
  readonly nextId: number;
  readonly mode: Mode;
  /** The documents the app has added, as it summarized them (T-MOB-03). */
  readonly nativeDocuments: readonly DocumentSummary[];
}

export type Action =
  | { readonly type: 'add'; readonly files: readonly File[] }
  | { readonly type: 'remove'; readonly id: number }
  | { readonly type: 'setMode'; readonly mode: Mode }
  | { readonly type: 'addNative'; readonly documents: readonly DocumentSummary[] }
  | { readonly type: 'removeNative'; readonly id: string };

export const INITIAL_STATE: AppState = { documents: [], nextId: 1, mode: 'browser', nativeDocuments: [] };

/** The first bridge version that has the document messages (T-MOB-03). */
const FIRST_BRIDGE_WITH_DOCUMENTS = 2;

/**
 * Whether a file can be read in v1. Only PDFs are (tier 1, BLUEPRINT 8.1); photos and scans are
 * not (D-55, T-RT-02). The browser's type is a hint from the file name; T-INT-08 checks the
 * contents.
 */
export function kindOf(file: File): DocumentKind {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name) ? 'pdf' : 'unsupported';
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'add': {
      const added = action.files.map((file, index) => ({ id: state.nextId + index, file, kind: kindOf(file) }));
      return { ...state, documents: [...state.documents, ...added], nextId: state.nextId + added.length };
    }
    case 'remove':
      return { ...state, documents: state.documents.filter((document) => document.id !== action.id) };
    case 'setMode':
      return { ...state, mode: action.mode };
    case 'addNative':
      return { ...state, nativeDocuments: [...state.nativeDocuments, ...action.documents] };
    case 'removeNative':
      return { ...state, nativeDocuments: state.nativeDocuments.filter((document) => document.id !== action.id) };
  }
}

/** Looked up when the provider mounts, not when this file loads: the bridge is the app's to install. */
function startingState(initial: AppState): AppState {
  return findBridge() === null ? initial : { ...initial, mode: 'checking' };
}

const StateContext = createContext<AppState | null>(null);
const DispatchContext = createContext<Dispatch<Action> | null>(null);

export function AppStateProvider({ children }: { readonly children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE, startingState);

  // Once, on mount: ask the app who it is. An answer that is not the iPhone app with the document
  // messages, and an answer that does not come, both leave the page unable to use the bridge.
  useEffect(() => {
    const bridge = findBridge();
    if (bridge === null) return undefined;
    let listening = true;
    bridge.hello().then(
      (reply) => {
        if (listening) dispatch({ type: 'setMode', mode: reply.platform === 'ios' && reply.bridge >= FIRST_BRIDGE_WITH_DOCUMENTS ? 'app' : 'bridgeFailed' });
      },
      () => {
        if (listening) dispatch({ type: 'setMode', mode: 'bridgeFailed' });
      },
    );
    return () => {
      listening = false;
    };
  }, []);

  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>{children}</DispatchContext.Provider>
    </StateContext.Provider>
  );
}

export function useAppState(): AppState {
  const state = useContext(StateContext);
  if (state === null) throw new Error('useAppState outside AppStateProvider');
  return state;
}

export function useAppDispatch(): Dispatch<Action> {
  const dispatch = useContext(DispatchContext);
  if (dispatch === null) throw new Error('useAppDispatch outside AppStateProvider');
  return dispatch;
}
