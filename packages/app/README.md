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
- `src/state.tsx`: the app's state, in memory only.
- `src/App.tsx`: the shell. It has a skip link, the header and the footer. On a route change it sets the page title and moves focus to the screen's heading.
- `src/screens/`: the landing page and the add-documents screen. The landing page's words are in `src/copy/landing.ts`.
- `src/styles.css`: one stylesheet, with system fonts and light and dark themes.

Tests are in `tests/`, in `pnpm test`:
- the route table;
- the shell and screens in happy-dom;
- a scan of the source for network calls, storage, HTML from strings, eval and file reading;
- the build, made twice in a child process: the two copies are byte-identical, with no inline script or style;
- the CSP.

A later card that needs something the scan forbids changes the scan and records why in `docs/DECISIONS.md`. Two examples: the service worker (T-PRV-02) and the PDF parsers (T-INT-03).
