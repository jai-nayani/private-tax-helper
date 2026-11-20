# T-MOB-04: "Sends nothing" on the iPhone

Issued and implemented 2026-11-20 by Claude, who is both architect and implementer (D-91), from `IPHONE_PLAN.md` section 7 and D-120 (h). It replaces T-PRV-01, T-PRV-02 and T-PRV-04. It gets the D-91 safeguards: own branch, a clean run, self-review against `docs/PROMPTS/04_REVIEW_CHECKLIST.md`, a report in the AGENTS.md format.

```text
TASK CARD
ID and title: T-MOB-04  "Sends nothing" on the iPhone, enforced, tested and checkable

Goal: Nothing the user gives the app can leave the iPhone, by more than one lock, each tested;
and the user can check it with iOS's own App Privacy Report.

Read first: AGENTS.md (Never 1, 14); IPHONE_PLAN.md section 7; D-01, D-22, D-64, D-120 (h),
D-122; ios/README.md.

Design:
1. Content rules: the web view gets a compiled WebKit content rule list that blocks every load
   of an http, https, ws or wss address, whatever the page's CSP says. The app's page is not
   loaded until the list is in place; if it cannot be compiled, nothing is loaded.
2. The build check: after the iOS build, ios/scripts/check-binary.mjs reads the app's linked
   libraries (otool -L), imported symbols (nm -u) and text, and fails on any networking framework
   or API (sockets, name lookup, URLSession and NSURLConnection, the Network framework, CFNetwork
   streams, reachability, and the APIs that open another app with a URL), on a web address, and
   on Info.plist keys that loosen or use the network. It reads the executables at the top of the
   app and under Frameworks/, not the test bundle in PlugIns/.
3. The privacy manifest (PrivacyInfo.xcprivacy): no tracking, no tracking domains, no data
   collected, no required-reason APIs.
4. The screens' privacy words (D-120 h): "sends nothing" stays; the browser tab and private
   window give way to the app and to the App Privacy Report.
5. The owner checks the App Privacy Report on a real iPhone (the Simulator has none).

Tests:
- Swift: a page served with a permissive CSP loads an image as it opens, then fetches, loads an
  image, opens a WebSocket and fetches from a Worker, all to a listener on this device. With the
  rules, the listener receives nothing. A copy of the test without the rules must see the
  listener reached, so the test can tell.
- Swift: rules that do not compile leave the web view empty; the bundled manifest says what (3)
  says.
- Node, in pnpm test: the binary check on sample outputs, both ways; the source scan of ios/App.
- The planted faults: the rules removed, the WebSocket rule dropped, the page loaded before the
  rules, a URLSession call and a call opening a web address added, a tracking flag set.

Done when: the tests pass from a clean checkout; a planted network request fails a test; the
owner has seen the App Privacy Report list no domain for the app after a full run on an iPhone.

Do not: weaken the CSP, Xcode's script sandbox or any test; add any network code, even for a
test of the app itself (the listener lives in the test bundle only).
```
