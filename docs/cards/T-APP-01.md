# T-APP-01: app shell, routing, landing, add documents

Issued and implemented 2026-11-18 by Claude, who is both architect and implementer (D-91), so it gets the D-91 safeguards: own branch, rerun from a clean checkout with the network blocked, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, and a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-APP-01  App shell, routing, landing and add-documents screen

Goal: The first screens of the web app (BLUEPRINT 12, screens 1 and 3), on the stack D-54
fixed (React, strict TypeScript, Vite, no component library, no external fonts, scripts or
CDNs). Later cards add their screens to this shell. The product name comes from one constant,
"Private Tax Helper (working name)" (D-78).

Read first: BLUEPRINT 1, 2, 4, 11 and 12; D-22, D-54, D-64, D-74, D-78, D-108 (the CSP);
SCOPE.md sections 2 and 3 (what the landing may claim); AGENTS.md Never 1, 10, 11.

Design:
1. packages/app, a Vite project. Runtime dependencies: react and react-dom only, exact
   versions, released at least two weeks before. No router, state or UI library: the shell is
   small and every dependency is code that sees the user's data.
   - No @vitejs/plugin-react: Vite's own esbuild compiles TSX (automatic runtime). The cost is
     no fast refresh in development.
   - src/product.ts holds PRODUCT_NAME. The page title in index.html is filled from it at
     build time, so the literal appears in no other file of the app.
   - csp.mjs holds the app's Content-Security-Policy, the one D-108 measured (default-src,
     script-src, worker-src, connect-src, img-src and style-src 'self'; object-src, base-uri,
     form-action and frame-ancestors 'none'). `vite preview` serves the build with it, and the
     T-ENG-11 benchmark server imports it instead of keeping its own copy. Headers on the real
     host are T-PRV-01.
2. Routing by the URL hash (#/, #/documents ...), so any static host serves one file and the
   back button works. No route carries user data. An unknown hash shows "page not found" with
   a link to the start. On each route change the document title becomes "<screen> - <product>"
   and focus moves to the screen's heading, so a screen-reader user hears the new screen.
   Routes of screens later cards build show a plain "not built yet" screen and are listed in
   one place, so they can be found before release.
3. State lives in memory only (React context and a reducer). Nothing is written to
   localStorage, sessionStorage, IndexedDB, cookies or the Cache API, and nothing is fetched:
   closing the tab erases everything. ("Remember on this device" and the service worker are
   later cards, with their own decisions.)
4. Landing (screen 1): the product name; the promise in plain words (BLUEPRINT 1); the privacy
   claim of D-64 ("this app sends nothing", with the advice to use a private window because
   browser extensions are outside the app's control); what v1 covers and which returns it
   cannot check, taken from SCOPE.md sections 2 and 3 and D-44, D-45, D-46, worded as the
   headline scope only (the detailed rows wait on T-SCOPE-01); that it does not file and is
   not tax advice; D-64's IRS wording ("built on public-domain code published by the IRS; not
   reviewed or endorsed by the IRS"); a Start button. The coverage text lives in one module so
   T-SCOPE-08 and T-APP-09 can change it in one place. The "airplane mode" instruction
   (BLUEPRINT 11.2) waits for the service worker (T-PRV-02), because until then the engine
   is fetched when first needed and the instruction would be false.
5. Add documents (screen 3): choose files; each chosen file is listed with its name and size
   and can be removed. A PDF is listed as "not read yet" (reading is T-INT-03 and T-INT-04).
   Any other file is listed, never dropped, with the reason it cannot be read and the advice to
   type the boxes in instead (photos and scans are not read in v1: D-55, T-RT-02). "Type it
   in" offers W-2, 1099-INT and 1099-DIV, which lead to "not built yet" screens until T-INT-02.
   File contents are not read in this card.
6. Plain CSS in one file, system fonts, light and dark from prefers-color-scheme, usable at
   320 px wide and with the keyboard alone; a skip link; landmarks; visible focus.

Tests (offline, deterministic), in pnpm test:
- the route table: every hash maps to the right screen; unknown hashes give "not found"; no
  route takes a parameter;
- the app in a DOM (happy-dom): the landing shows the name, the D-64 sentences, the coverage
  text and Start; Start leads to the documents screen; the title and focus follow each route
  change; the back button returns; an unknown hash shows "not found";
- add documents: PDFs listed as not read; a photo listed with its reason, not dropped; remove
  removes only that file; the list survives moving between screens; storage stays empty;
- the app's source: no network call (fetch, XMLHttpRequest, WebSocket, EventSource,
  sendBeacon), no storage (localStorage, sessionStorage, indexedDB, cookies, caches), no
  dangerouslySetInnerHTML, eval or Function constructor, no URL of another origin; the
  product-name literal only in src/product.ts;
- the build: index.html has the product name as its title, no inline script or style, no
  style attribute, and loads only same-origin files that exist; two builds are byte-identical;
- the CSP: only 'self' and 'none', no 'unsafe-*'; the preview server and the benchmark server
  use this one string.
A browser check (Chrome, Safari) of the built app under the CSP, with no CSP violation in the
console, is recorded in the report; it is not automated here (T-PRV-04 is).

Done when: the tests pass from a clean checkout with the network blocked, and the built app
loads in Chrome and Safari under the CSP with no violation.

Do not: add a router, state, UI or test library beyond react, react-dom, their type packages
and a DOM for the tests; read file contents; store anything; load anything from another
origin; claim coverage SCOPE.md and the decisions do not give; suggest IRS backing.
```
