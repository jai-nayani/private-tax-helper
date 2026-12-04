# ios (T-MOB-02, T-MOB-03, T-MOB-04, T-MOB-09)

The iPhone app (D-117, D-120). A native shell around one web view, which runs the existing screens
(`packages/app`) and the engine Worker (`packages/engine-worker`) unchanged. Everything runs on
the device, and the app has no network code. iOS 26 or later, iPhone only. Not reviewed or
endorsed by the IRS.

```bash
corepack pnpm ios:web            # assemble the web files into ios/web (Release-safe)
corepack pnpm ios:web:benchmark  # the same, plus the T-ENG-11 benchmark (Debug builds only)
corepack pnpm ios:build          # ios:web, then build for a Simulator (ios/build), then the binary check
corepack pnpm ios:test           # ios:web:benchmark, then the Swift and UI tests on a Simulator (the snapshot test alone, last), then the binary check and the snapshot check
corepack pnpm ios:text-report    # T-MOB-03: ios:web, then only the document-set test, which writes docs/reports/T-MOB-03-text.md; then the binary check
node ios/scripts/check-binary.mjs path/to/PrivateTaxHelper.app   # the binary check on any built app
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
  the scheme above, and it refuses to navigate to any other address. It loads nothing until the
  network block is in place.
- `App/NetworkBlock.swift` (T-MOB-04): a WebKit content rule list that blocks every http, https,
  ws and wss address, whatever the page's CSP says.
- `App/PrivacyInfo.xcprivacy` (T-MOB-04): Apple's privacy manifest. No tracking, no tracking
  domains, no data collected, no required-reason API.
- `App/Bridge.swift`: `window.webkit.messageHandlers.native.postMessage({ type, ... })`, answered
  with a promise. Only the app's own page may send, every message is checked, and an unknown type
  is refused. Version 2 (T-MOB-03). Types: `hello` (answers `{ platform: "ios", bridge: 2 }`),
  `scanDocument`, `pickDocuments`, `documentText { id, page }`, `removeDocument { id }`, and in
  Debug builds `benchmarkResult`. A message may carry no field beyond the ones named; an id is
  `d` and a number from 1, a page a whole number from 1 to 10000. An error reaches the page as
  the rejection's message: a `BRIDGE_...` code for a bad message, a `DOCUMENT_...` code
  (`DOCUMENT_BUSY`, `_CANCELLED`, `_SCAN_UNAVAILABLE`, `_SCAN_FAILED`, `_NO_WINDOW`,
  `_NOT_FOUND`, `_PAGE_NOT_FOUND`, `_REFUSED`) for a document message.
- `App/Documents/` (T-MOB-03, D-120 b): adding a document and reading it. Everything is in memory;
  nothing is written to disk, logged or sent, and `tests/source.test.mjs` fails on a log call, a
  file write, `asCopy: true` or the Photos library in this folder.
  - `Capture.swift`: Apple's document scanner (VisionKit) and the Files picker, each shown over
    the app and answering once. The picker opens a file where it is (`asCopy: false`), so iOS
    makes no copy. A Simulator has no camera: the scanner answers `DOCUMENT_SCAN_UNAVAILABLE`.
  - `DocumentReader.swift`: a file or a scan into pages of words with positions. A file over 50 MB
    or a PDF over 50 pages is refused, and so is a PDF with a password, a file that is neither a
    PDF nor a picture, and one that cannot be opened. A refused file is still listed, with the
    reason (`Refusal`). A picture is shrunk to 4096 pixels on its longest side, turned upright.
  - `PDFTextReader.swift`: a PDF page with a text layer is read from it through PDFKit, each word
    placed with `selection(for:)` on its range in `page.string` (`characterBounds(at:)` does not
    line up with that string). A page with fewer than 20 non-space characters is drawn at 200 dpi
    and read from the picture. Positions are in PDF points from the bottom-left of the page as
    displayed: the crop box, turned by the page's rotation (`PageGeometry.swift`).
  - `VisionTextReader.swift`: a picture into words with Vision's `RecognizeTextRequest`
    (accurate, no language correction, minimum text height 0.005: the default of 1/32 missed small
    print). Positions are in pixels from the bottom-left of the picture.
  - `SSNMask.swift`: a number shaped like a Social Security number is masked to `XXX-XX-` and its
    last four digits, inside a word and across the words of a line, before a page is returned.
  - `DocumentStore.swift`: the documents, in memory, with ids `d1`, `d2`, ... that are never
    reused. `Documents.swift` is what the bridge calls; one scan or pick runs at a time.
    `BridgeJSON.swift` makes the replies: a summary of each document (pages, unit, source,
    number of words, or the refusal), and a page's text with each word's `bbox`
    `[x, y, width, height]`, rounded to 2 decimals.
- `App/PrivacyCover.swift` (T-MOB-03): while the app is not active, a window above every other
  one, modals included, shows a plain cover. The cover of T-MOB-09 is over the root view only, so
  without this window the camera or the Files picker would be in the picture iOS saves for the
  app switcher.
- The camera's permission text (`INFOPLIST_KEY_NSCameraUsageDescription`, in the project file):
  "The camera scans your tax documents. The pictures stay on this iPhone and are gone when you
  close the app."
- `App/PrivateTaxHelperApp.swift`: the app. The web view is made in the window's task, which then
  sets up the network block and opens the page: a web view made when the app started crashed on
  the first touch. If the block cannot be set up, the app shows that it cannot start.
  T-MOB-09: while the app is not in the foreground, an opaque cover of the system background,
  and nothing else, is over every state of the app, so the picture iOS saves of the screen for
  the app switcher shows nothing the user entered. The web view is never removed, reloaded or
  recreated, so the user comes back to the same screen with what they had entered.
- `scripts/check-binary.mjs` (T-MOB-04): fails when the built app's executables link a networking
  framework, import a networking call or URLSession, open URLs, hold a web address, or when its
  Info.plist loosens or uses the network. It reads the executables at the top of the app and under
  `Frameworks/`, not the test bundle in `PlugIns/`. Run it on the archive before any upload.
- `scripts/check-snapshot.mjs` (T-MOB-09): after a test run, iOS has written the picture it took
  of the app's screen for the app switcher into the app's own folder. This lists the `.ktx`
  under `Library/SplashBoard/Snapshots/sceneID:*/` (and `downscaled/`) of the app's data
  container written after the run, decodes each with `sips` into a temporary folder, and fails
  unless each image is one solid colour within a tolerance of 2. It fails, rather than passes,
  when it finds no snapshot, so it cannot go green on having looked at nothing. iOS deletes a
  scene's snapshot when the app is launched again, so `xcode.mjs` runs the snapshot UI test on its
  own, after every other test, and the check looks only at what that run left. It runs with
  `ios:test` only; `ios:build` does not run it, because it takes no snapshots.
- The build phase "Check the web files" stops the build when `ios/web` is missing, or when a
  Release build would ship the benchmark (D-108).

The project file is written by hand (no generator; nothing is downloaded). The app and test
targets use folders that Xcode keeps in sync, so a new Swift file needs no project change. Swift 6,
warnings as errors.

## Tests

- In `pnpm test`: `tests/assemble-web.test.mjs` (the assembly), `tests/xcode.test.mjs` (the
  Simulator choice), `tests/check-binary.test.mjs` (the binary check on sample tool output, both
  ways), `tests/check-snapshot.test.mjs` (the snapshot check's reading and selection, on BMP
  images built in the test) and `tests/source.test.mjs` (no network code in the Swift of `App/`;
  T-MOB-03: and no log call, file write, `asCopy: true` or Photos library in `App/Documents/`).
- `corepack pnpm ios:test`, outside `pnpm test` because it needs Xcode:
  - `AppTests/` (Swift Testing): the manifest checks, the file server, the bridge, the web view's
    settings, the bundled files against their hashes, and the benchmark inside the app's web view.
    Every amount of the verifier's fixtures in scope must equal the verifier's value and Node's;
    the CSP must stop code from a string and a request to an http origin; a refused input gets no
    amounts; a changed dictionary is refused.
    `NetworkBlockTests`: a page whose CSP allows everything tries an image as it loads, a fetch, an
    image, a WebSocket and a fetch from a Worker, all to a listener on 127.0.0.1 in the test
    bundle; with the block the listener hears nothing, and without it the same page is heard.
    Rules that do not compile leave the web view empty. `PrivacyManifestTests`: the manifest as
    bundled.
    T-MOB-03: `PageGeometryTests` (rotation worked by hand), `SSNMaskTests`, `DocumentReaderTests`
    (the refusals, a PDF's words against PDFKit's own transform for its rotation and crop box, a
    PDF that is only a picture, pictures and their orientation and size, an SSN in a text layer),
    `DocumentStoreTests`, `BridgeJSONTests`, the document messages in `BridgeMessageTests`, and
    `PrivacyCoverTests`.
    `DocumentSetTests` reads every document of `tests/documents/dev` (T-INT-07) and looks up each
    printed box, from the manifest's ground truth, in the words read at its place. A PDF must be
    read exactly (edges within 1.5 points); on photos and scans, amounts at least 97% overall and
    90% for each kind, names at least 85%; codes and checkboxes on pictures are reported, not
    gated; no word may be a whole SSN. With `corepack pnpm ios:text-report` it writes
    `docs/reports/T-MOB-03-text.md`.
  - `AppUITests/`: the app launches, takes a tap and moves to the next screen. `CaptureTests`:
    "Scan with the camera" opens Apple's scanner (the Xcode 27 Simulator supports it but gives it
    no picture), and the test answers the camera question, closes it and finds nothing added;
    "Choose from Files" opens Apple's picker, which closes without adding anything.
    `SnapshotTests`: it moves to the documents screen, opens the Files picker, the Home button
    takes the app to the background behind the cover, `activate` brings the same screen back in
    the foreground with the picker still open, and closing it and a tap on the page reach the
    page, so the cover is gone (T-MOB-09, T-MOB-03). The picture the Simulator wrote of the screen
    is what `check-snapshot.mjs` then checks, after these tests.

## "Sends nothing": the owner's check on an iPhone (T-MOB-04)

The Simulator has no App Privacy Report, so this check needs a real iPhone with a build of the
app on it (T-MOB-05 or T-MOB-07).

1. On the iPhone, open Settings, tap Privacy & Security, then App Privacy Report, and turn it on.
2. Use the app from start to finish with synthetic documents: every screen, a result, an
   explanation once the model is in.
3. Open App Privacy Report again. Under App Network Activity, the app should list no domain (it
   may not appear at all). Record the date, the build and what the report showed in
   `docs/reports/T-MOB-04/`.

The bundle identifier `com.example.privatetaxhelper` and the display name are placeholders until the
owner decides the name (D-78). Signing for a device needs the owner's Apple Developer membership
(T-MOB-05, T-MOB-07).
