# ios (T-MOB-02)

The iPhone app (D-117, D-120). A native shell around one web view, which runs the existing screens
(`packages/app`) and the engine Worker (`packages/engine-worker`) unchanged. Everything runs on
the device, and the app has no network code. iOS 26 or later, iPhone only. Not reviewed or
endorsed by the IRS.

```bash
corepack pnpm ios:web            # assemble the web files into ios/web (Release-safe)
corepack pnpm ios:web:benchmark  # the same, plus the T-ENG-11 benchmark (Debug builds only)
corepack pnpm ios:build          # ios:web, then build for a Simulator (ios/build)
corepack pnpm ios:test           # ios:web:benchmark, then the Swift and UI tests on a Simulator
```

These need Xcode 27 or later and an iPhone Simulator on iOS 26 or later. `ios/web` and
`ios/build` are generated and not committed. Open `ios/PrivateTaxHelper.xcodeproj` in Xcode to
run the app; launch a Debug build with the argument `-benchmark` to run the benchmark inside the
app, which saves its result in the app's Documents/benchmark folder.

## How it fits together

- `scripts/assemble-web.mjs`: copies the app's build and the Worker's build into `ios/web` in the
  browser's layout, and writes `manifest.json`: every file with its SHA-256, the entry page, the
  benchmark page or null, and the Content-Security-Policy (`packages/app/csp.mjs`).
- `App/WebRoot.swift`: reads and checks the manifest.
- `App/LocalScheme.swift`: the app's own file server at `app://local/`. It serves only files the
  manifest lists, only to GET, each with the CSP, `Cache-Control: no-store` and
  `X-Content-Type-Options: nosniff`.
- `App/AppWebView.swift`: the web view. Its data store is non-persistent, its only file source is
  the scheme above, and it refuses to navigate to any other address.
- `App/Bridge.swift`: `window.webkit.messageHandlers.native.postMessage({ type, ... })`, answered
  with a promise. Only the app's own page may send, every message is checked, and an unknown type
  is refused. Types: `hello`, and in Debug builds `benchmarkResult`.
- `App/PrivateTaxHelperApp.swift`: the app. The web view is made inside the window (in
  `makeCoordinator`): one made when the app started crashed on the first touch.
- The build phase "Check the web files" stops the build when `ios/web` is missing, or when a
  Release build would ship the benchmark (D-108).

The project file is written by hand (no generator; nothing is downloaded). The app and test
targets use folders that Xcode keeps in sync, so a new Swift file needs no project change. Swift 6,
warnings as errors.

## Tests

- In `pnpm test`: `tests/assemble-web.test.mjs` (the assembly) and `tests/xcode.test.mjs` (the
  Simulator choice).
- `corepack pnpm ios:test`, outside `pnpm test` because it needs Xcode:
  - `AppTests/` (Swift Testing): the manifest checks, the file server, the bridge, the web view's
    settings, the bundled files against their hashes, and the benchmark inside the app's web view.
    Every amount of the verifier's fixtures in scope must equal the verifier's value and Node's;
    the CSP must stop code from a string and a request to an http origin; a refused input gets no
    amounts; a changed dictionary is refused.
  - `AppUITests/`: the app launches, takes a tap and moves to the next screen.

The bundle identifier `com.example.privatetaxhelper` and the display name are placeholders until the
owner decides the name (D-78). Signing for a device needs the owner's Apple Developer membership
(T-MOB-05, T-MOB-07).
