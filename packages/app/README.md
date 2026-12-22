# app (T-APP-01)

The web app: React, strict TypeScript and Vite, with no component, router or state library (D-54, D-110). Everything runs on the user's device: inside the iPhone app's web view (`ios/`, D-120), or in a browser tab while developing. It stores nothing and sends nothing; closing the app or the tab erases it (T-MOB-04). Not reviewed or endorsed by the IRS.

```bash
corepack pnpm app:dev       # development server on 127.0.0.1:8413 (no CSP: Vite injects CSS as <style> there)
corepack pnpm app:build     # the static build, in packages/app/dist
corepack pnpm app:preview   # build, then serve it on 127.0.0.1:8412 with the app's CSP
```

- `src/product.ts`: the product name, in one place (D-78). The page title is filled from it at build time.
- `csp.mjs`: the Content-Security-Policy, in one place. `vite preview` and the T-ENG-11 benchmark server both send it. Headers on the real host are T-PRV-01.
- `src/routes.ts`: one screen per URL hash. No route takes a parameter, so nothing the user enters reaches the URL. A screen that a later card builds names that card in `builtBy` and shows "not built yet".
- `src/state.tsx`: the app's state, in memory only. T-MOB-03: it also holds the `mode` of the page (`browser`, `checking`, `app` or `bridgeFailed`) and the summaries of the documents the iPhone app has added. When the page mounts and the app's bridge is there, it asks `hello` once: the iPhone app with bridge version 2 or later gives `app`; any other answer, or none, gives `bridgeFailed`.
- `src/native.ts` (T-MOB-03): the page's side of the bridge to the iPhone app (`ios/App/Bridge.swift`): `findBridge()` is null in a browser, and in the app gives `hello`, `scanDocument`, `pickDocuments`, `documentText` and `removeDocument`. Every reply is checked (`parseSummary`, `parsePageText`): the exact keys, whole numbers in range, names from fixed lists. A reply that is not exactly what the app promises is an error, `BRIDGE_BAD_REPLY`, and nothing from it is kept. A rejected message passes its error on unchanged; the app's errors are codes (`DOCUMENT_BUSY` and the like).
- `src/questions.ts`, `src/refusals.ts` and `src/about.ts` (T-APP-02, T-APP-03, D-134): the screening questions, the refusals the answers alone settle (read from `packages/engine/scope-rules.json`), and "About you". Pure, with no default answer anywhere.
- `src/dependents.ts` (T-APP-04, D-135): the dependents checklist, as the verifier's table (`docs/RESEARCH/DEPENDENTS_2026.md`), and the two counts it gives the engine. `tests/dependents.test.mjs` compares it with that file.
- `src/estimate.ts` (T-APP-06, D-134): from the confirmed forms and answers to the engine's `TaxInput`, or to what is still missing. `src/assumed.ts` puts `EngineOutput.assumedZero` in plain words; a test fails when the engine assumes something it does not name.
- `src/engine.ts`: starts the engine Worker (`packages/engine-worker`) when the first estimate is asked for. The Worker is not part of this build: `ios/scripts/assemble-web.mjs` puts its files beside the page. `app:dev` and `app:preview` do not serve it yet; a browser cannot confirm a form until typed entry (T-INT-02), so no estimate is asked for there.
- `src/App.tsx`: the shell. It has a skip link, the header and the footer. On a route change it sets the page title, opens the new screen at its top and moves focus to its heading.
- `src/screens/`: the landing page and the add-documents screen. The landing page's words are in `src/copy/landing.ts`. T-MOB-03: in a browser the screen lets the user choose PDF files as before; in the iPhone app it has "Scan with the camera" and "Choose from Files", and lists each document the app added with what was found on it (or why it could not be read) and a Remove button. The page never reads a file: the app does, and the page is told what it found. The screen's words for the app are in `src/copy/documents.ts`.
  T-APP-02, T-APP-03, T-APP-04 and T-APP-06 add the questions, "not covered", "About you", the dependents checklist and the estimate; their words are in `src/copy/questions.ts`, `src/copy/about.ts`, `src/copy/dependents.ts` and `src/copy/estimate.ts`, and wait for the owner's approval (T-SCOPE-06).
- `src/styles.css`: one stylesheet, with system fonts and light and dark themes.

Tests are in `tests/`, in `pnpm test`:
- the route table;
- the shell and screens in happy-dom, with a fake of the app's bridge for the iPhone app's version of the add-documents screen (T-MOB-03);
- the bridge client `src/native.ts` against the messages `ios/App/Bridge.swift` accepts and the replies it sends (T-MOB-03);
- the estimate, with the shipped engine and scope guard behind a stand-in for the Worker, against the verifier's hand-worked returns (`tests/fixtures/hand`), and the whole way from Start to an estimate (T-APP-06);
- a scan of the source for network calls, storage, HTML from strings, eval and file reading;
- the build, made twice in a child process: the two copies are byte-identical, with no inline script or style;
- the CSP.

A later card that needs something the scan forbids changes the scan and records why in `docs/DECISIONS.md`. Two examples: the service worker (T-PRV-02) and the PDF parsers (T-INT-03).
