# T-MOB-09: Hide the screen from the app-switcher snapshot

Issued 2026-12-02 by the architect (Claude) for the implementer, the owner's coding model (D-124). It closes the open item of T-MOB-04, D-123 (g). The implementer works on the branch `t-mob-09` from `main`, does not merge, and reports in the AGENTS.md format; the architect reviews it with a clean run and merges it.

```text
TASK CARD
ID and title: T-MOB-09  Hide the screen from the app-switcher snapshot

Goal: When the app leaves the foreground, the picture iOS saves of its screen shows a plain
cover and nothing from the app's screens; when the app comes back, the user is on the same
screen as before, with what they entered.

Why it matters: iOS keeps that picture as a file in the app's own folder, after the app has
closed. With a W-2 or a refund on screen, the user's numbers would stay on the device, and the
landing page would be wrong when it says "the app does not keep them: they are gone once the
app is closed" (D-123 d, g).

Read first:
- AGENTS.md (all of it; the Never list is absolute)
- ios/README.md
- ios/App/PrivateTaxHelperApp.swift (RootView) and ios/App/AppWebView.swift
- ios/AppUITests/TouchTests.swift (the existing UI test; copy its waiting pattern)
- ios/scripts/xcode.mjs and ios/scripts/check-binary.mjs, with ios/tests/check-binary.test.mjs
  (how a check runs after xcodebuild, and how its pure parts are tested in Node)
- docs/DECISIONS.md: D-120 (h), D-122, D-123

Facts you are given (checked by the architect on 2026-12-02, Xcode 27.2, iPhone 17 Simulator,
iOS 26.2):
- After Home, iOS wrote the screen, as it was, to
    <data container>/Library/SplashBoard/Snapshots/sceneID:com.example.privatetaxhelper-<scene>/<uuid>@3x.ktx
  (139 KB) and a smaller copy in downscaled/ beside it. The 2 KB files in
    .../Snapshots/com.example.privatetaxhelper - {DEFAULT GROUP}/
  are launch images, not screen snapshots. Check only the sceneID: folders.
- `xcrun simctl get_app_container <udid> com.example.privatetaxhelper data` prints the data
  container. It changes with every install, so look it up after the tests, not before.
- macOS's own `sips` decodes a snapshot, exit status 0:
    sips -s format bmp <file.ktx> --out <file.bmp>
  gives an uncompressed 24-bit BMP: pixel data at byte offset 54, width 1206, height -2622
  (negative means rows run top to bottom), each row padded to a multiple of 4 bytes, pixels
  stored blue, green, red. `-s format png` also works (8-bit RGB). `sips -g ...` on a .ktx
  crashes; do not use it.
- xcode.mjs already picks the Simulator (pickSimulator) and runs check-binary after xcodebuild.

Build:
1. The cover. In RootView, whenever the scene is not active (.inactive or .background), show
   an opaque view over everything: the system background colour and nothing else (no text, no
   image), hidden from VoiceOver. Remove it when the scene is active again. It covers every
   state of the app: starting, ready and failed.
   The web view stays in the view hierarchy the whole time: never remove, reload or recreate
   it, or the user's answers are lost.
   Try SwiftUI's scenePhase first. If the snapshot check shows the cover does not reach the
   snapshot, cover the window from UIKit's scene notifications instead (willDeactivate covers,
   didActivate uncovers). The check decides, not your expectation. Never add a delay or sleep.
2. A UI test, ios/AppUITests/SnapshotTests.swift: launch; wait for the Start link; tap it; wait
   for "Add your documents"; press Home with XCUIDevice.shared.press(.home); wait until
   app.state is runningBackground or runningBackgroundSuspended; then app.activate() and check
   that "Add your documents" is shown again (the same screen, not the landing page) and that
   the app is runningForeground.
3. The snapshot check, ios/scripts/check-snapshot.mjs, run by ios/scripts/xcode.mjs after the
   test action only (not after build), on the same Simulator xcode.mjs chose, after
   check-binary:
   a. xcode.mjs records the time just before xcodebuild starts and passes it in.
   b. After the tests, list every .ktx under Library/SplashBoard/Snapshots/sceneID:*/,
      including downscaled/, modified after that time.
   c. If there is none, fail with: "no snapshot was taken, so the check could not tell".
   d. Decode each with sips into a temporary folder outside the repository (os.tmpdir()).
   e. Read the pixels in Node, with no new dependency. Fail unless the image is one solid
      colour: every pixel within 2 levels, in each channel, of the most common colour.
   f. Print what was checked: how many snapshots, their pixel sizes, and the colour found. On a
      failure, also print the path of the decoded image, so a person can look at it.
   g. Export the pure parts (reading a BMP, the solid-colour test, choosing files by time) and
      test them in ios/tests/check-snapshot.test.mjs on small images built in the test: one
      solid, one with a single pixel 3 levels off, one with stripes, a padded-row width, and a
      bottom-up BMP (positive height). These run in `corepack pnpm test`, without Xcode.
4. ios/README.md: describe the cover, the UI test and the check, in the file's existing style.

Do not:
- Remove, reload or recreate the web view when the app goes to the background.
- Weaken the check to get green: no wider tolerance, no skipping the downscaled copy, no pass
  when no snapshot was found, no deleting snapshot files before or during the check, no
  checking only part of the image.
- Add a delay or sleep in the app, add a dependency, download a tool, or change Xcode's script
  sandbox or any time limit.
- Edit docs/DECISIONS.md, docs/TASKS.md or this card. Put anything they need in your report.

Acceptance criteria (each shown by running it, with the output in the report):
1. `corepack pnpm ios:test` passes: every Swift test, both UI tests, check-binary and
   check-snapshot.
2. Planted fault A: with the cover removed, `corepack pnpm ios:test` fails in check-snapshot.
   Planted fault B: with the cover at half opacity, it fails in check-snapshot. Restore the
   code after each, and say so.
3. `corepack pnpm test` and `corepack pnpm typecheck` pass.
4. The report gives the paths of one decoded snapshot from a passing run and one from planted
   fault A. They are not committed.
5. Everything is committed on the branch t-mob-09 and nothing else is changed on main.

Out of scope for this card: what the keyboard learns from typing, screenshots the user takes,
the document scanner and the Files picker (T-MOB-03), any change to the screens' words.

If blocked: if the cover cannot be made to reach the snapshot, or a snapshot cannot be decoded
with tools already on this Mac, stop. Report what you tried, the snapshot paths and sizes, and
the exact output. Do not deliver a check that cannot fail.

Size: S
```
