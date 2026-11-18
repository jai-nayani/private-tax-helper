// T-APP-01: the app's state, in memory only. Nothing here is written to localStorage,
// sessionStorage, IndexedDB, cookies or the Cache API, and nothing is sent anywhere: closing the
// tab erases it. The files the user chooses are kept as File objects; their contents are not
// read until the parsers (T-INT-03, T-INT-04) do it, on this device.
import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react';

/** "pdf": a PDF the parsers will read. "unsupported": any other file, listed with its reason. */
export type DocumentKind = 'pdf' | 'unsupported';

export interface ChosenDocument {
  readonly id: number;
  readonly file: File;
  readonly kind: DocumentKind;
}

export interface AppState {
  readonly documents: readonly ChosenDocument[];
  readonly nextId: number;
}

export type Action = { readonly type: 'add'; readonly files: readonly File[] } | { readonly type: 'remove'; readonly id: number };

export const INITIAL_STATE: AppState = { documents: [], nextId: 1 };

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
      return { documents: [...state.documents, ...added], nextId: state.nextId + added.length };
    }
    case 'remove':
      return { ...state, documents: state.documents.filter((document) => document.id !== action.id) };
  }
}

const StateContext = createContext<AppState | null>(null);
const DispatchContext = createContext<Dispatch<Action> | null>(null);

export function AppStateProvider({ children }: { readonly children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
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
