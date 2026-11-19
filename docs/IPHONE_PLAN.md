# The iPhone plan (T-MOB-01)

**Status: proposed 2026-11-19, waiting for the owner's approval.** Written by the architect after the owner's decision that v1 is an iPhone app with the model inside it (D-117, D-118). Nothing here is decided until the owner approves it. Then the architect records the decisions in `DECISIONS.md` and issues the cards in section 10.

Facts are marked **[SOURCED]** (a page fetched on 2026-11-19, listed at the end) or **[ASSUMED]** (to be measured or checked). Nothing here was built or run. Model sizes were read from the Hugging Face file listings on 2026-11-19.

## 1. In one minute

- **The app is a native iPhone app**, built with Apple's tools.
- **Screens and engine are reused.** The screens and the tax engine built so far run inside it unchanged, in a web view: Safari's engine, embedded in the app, showing only the app's own files.
- **New native parts.** The camera, Apple's on-device text recognition and the language model are native parts of the app.
- **One small model does both jobs.** It reads the documents and explains the result. It ships inside the app, and nothing is downloaded from anyone else.
- **First candidate: Qwen3.5-0.8B.** It reads images, its licence is Apache 2.0, and it is about 712 MB with its image part. The test on a real iPhone decides.
- **The model never computes an amount** (D-10). Every value it reads must appear in the document's own text, and the user confirms each one before the engine sees it.
- **The app works on a phone that cannot run the model.** The user types the values and gets the written-out explanations.
- **"Sends nothing" can be checked by the user.** iOS's built-in App Privacy Report lists every internet domain each app contacted; ours should list none.
- **This adds about 3½ to 4½ weeks of work** [ASSUMED]. Section 11 gives the two options for the trial date. The owner chooses.

## 2. From a document to an estimate

What the user does: take a photo of a W-2 or 1099, scan it, or pick a PDF; check the values the app read; answer the screening questions; see the estimate and the reason.

What the app does, step by step:

1. **Capture.** The user uses Apple's document scanner, which straightens and crops the page, or picks a PDF or photo from Files.
2. **Text.**
   - A PDF with a text layer is read exactly with Apple's PDF framework, words with their positions.
   - A photo or scan goes through Apple's text recognition (the Vision framework's `RecognizeDocumentsRequest`, iOS 26 and later). It runs on the phone and returns the text, its positions, and tables made of cells **[SOURCED]**.
   - Neither is a language model; both are part of iOS.
3. **Reading.** The bundled model gets the recognised text with positions, and, if the image option wins the test, the page image too. It returns each box it found (for example "box 2: 4,012.55") and which recognised words it took the value from.
4. **Reading guard** (a new guard, like D-81's for explanations). A proposed value is thrown away when:
   - its digits are not in the recognised text;
   - its source words are not where that box sits on the form;
   - its format is wrong for the box.

   The box is then left empty for the user to type. Like D-81, this guard keeps the model from inventing a number.
5. **Confirm.** Each value is shown next to a crop of the place it came from, and the user confirms or corrects it (T-INT-06).
   - The box 13 checkboxes and anything the guard emptied are asked directly. A checkbox is not text, so the app never trusts a reading of it.
   - The cross-checks run here (T-INT-05). An example is box 4 being about 6.2% of box 3.
6. **Scope guard, then engine.** Unchanged: refused inputs get no amount (AGENTS.md Never 8), and every amount comes from the engine.
7. **Explain.** The model gets only the trace and writes the reason in plain words. D-81's guard applies, and the template text is one tap away (D-118 a).

**Why text recognition comes before the model:**
- It reports exact positions, which the confirm screen needs for its crops.
- It gives the reading guard something to check every value against.
- It also makes the model's job easier: matching labelled text to boxes rather than reading pixels.

## 3. What runs where

| Part | Runs in | Reused | New work |
|---|---|---|---|
| Screens | The React screens (T-APP-01 onward), in a web view inside the app | yes | A small bridge between the screens and the native parts |
| Engine, scope guard, trace | The engine Worker (T-ENG-11), in the same web view | yes | — |
| Camera and file picking | Apple's document scanner and Files picker (native) | — | yes |
| Text recognition | Apple's Vision and PDF frameworks (native, part of iOS) | — | yes |
| Model runtime | llama.cpp, compiled into the app, on the iPhone's GPU (Metal) | — | yes |
| Model files | Inside the app (section 6) | — | yes |

**Why a web view for the screens and the engine:**
- **Reuse.** The engine Worker already runs in Safari 26, which uses the same engine as an app's web view. It loaded in about 0.4 s and computed a return in about 10 ms on the laptop (`PERFORMANCE.md`).
- **Speed.** JavaScript run directly inside an app (JavaScriptCore) gets no JIT compiler, which developers report as 7 to 15 times slower. The web view runs in its own process with the JIT **[SOURCED, developer reports]**.
- **Android.** The next app can reuse the same screens and engine in Android's web view.
- **To measure in T-MOB-02.** The engine's speed inside the app's web view. A WebKit bug report describes JavaScript running without the JIT on some pages in iOS 27 **[SOURCED, unconfirmed bug report]**.

**Why the model is not in the web view:**
- A developer report says WebKit's web-content process on an iPhone 17 Pro is killed at about 2 GB, with no way for the app to raise that limit **[SOURCED, bug report]**.
- A native runtime gets the app's own, larger memory and the GPU.

**Why llama.cpp:**
- Every llama.cpp release publishes a ready-made iPhone build, with Metal and its image library included **[SOURCED]**.
- It runs on Android too, so both apps share one runtime and one model format (GGUF).
- Every candidate in section 4 has a GGUF build. Its licence is MIT.
- We build it without its download feature, so the runtime has no network code.

**Alternatives:**

| Runtime | When it would be used |
|---|---|
| Apple MLX | Second choice. Apple-only, with mature image-model support in Swift **[SOURCED]**. Used if llama.cpp misses the speed targets. |
| Google's LiteRT-LM | Has a Swift API **[SOURCED]**, but its builds are mainly Gemma, which is too large here. Not chosen. |
| Core ML | Each model must be converted by us. Not chosen. |
| Apple's own on-device model (Foundation Models) | Gains image input in iOS 27 **[SOURCED]**. **Not used**: it does not ship with our app, it runs only on iPhones with Apple Intelligence (15 Pro and later) **[SOURCED]**, and Apple chooses and changes the model. It needs the owner's consent (D-118 c). |

## 4. Model candidates

The selection rule stays as in D-86: the smallest total size that passes every test in section 9. Licences go through the lawyer before any trial user gets the app (D-76). Bundling a model in an app distributes it, so this check now matters more.

| Model | Licence | Reads images | Size on the phone (4-bit weights, plus the image part) | Notes |
|---|---|---|---|---|
| **Qwen3.5-0.8B** | Apache 2.0 | yes | 507 MB + 205 MB = **712 MB** | **Test first.** The smallest that reads images, and the simplest licence. One model for both jobs. The GGUF build is a community conversion (unsloth); check it, or convert it ourselves. |
| LFM2.5-1.2B-Instruct | LFM Open License | no (text only) | **696 MB** | The best instruction-following score under 1 GB (`MODEL_CANDIDATES_2026-11.md`). For the text-only option. |
| LFM2.5-VL-1.6B | LFM Open License | yes | 696 MB + 583 MB = **1.28 GB** | Second tier. Liquid AI shows it extracting invoices **[SOURCED]**. |
| Qwen3.5-2B | Apache 2.0 | yes | 1.21 GB + 668 MB = **1.88 GB** | Third tier, only if nothing smaller passes. |
| Gemma 4 E2B | Apache 2.0 | yes | 2.84 GB + 557 MB = **3.40 GB** | Too large for most iPhones; for reference only. |
| PaddleOCR-VL-1.6 (0.9B) | Apache 2.0 | yes | 1.92 GB (unquantised) | The leading small model for reading document layout **[SOURCED, self-reported]**. It turns a page into text and tables but does not fill in boxes. A backup only if Apple's text recognition reads photos badly. |

Two options, decided by the test:
- **Option A:** text recognition, then a text-only model. Smaller.
- **Option B:** text recognition, then a model that also sees the image. Better on blurred or folded photos.

Qwen3.5-0.8B can run either way, so the first measurement tells us whether the image helps enough to keep it.

## 5. Which iPhones

- **iOS 26 or later** is required: Apple's text recognition API needs it **[SOURCED]**. iOS 26 and 27 run on the iPhone 11 and later, and the second-generation SE and later **[SOURCED]**.
- **Memory (RAM):** iPhone 13, 4 GB; 13 Pro, 14 and 15, 6 GB; 15 Pro, 16 and 17, 8 GB; 17 Pro, 12 GB **[SOURCED; Apple does not publish RAM, these come from Xcode's files]**.
- **An app gets only part of that.**
  - One developer measured a cap of about 6 GB per app even on a 12 GB iPhone.
  - Apple's "increased memory limit" entitlement helps only a little and not reliably in App Store builds **[SOURCED, developer forums]**.
- **The plan:**
  - The app installs on every iPhone that runs iOS 26.
  - At start it checks the memory actually available (`os_proc_available_memory`). If the model does not fit, the model features switch off and the user types the values and reads the template explanations (D-118 b).
  - With a model under 1 GB, we expect the model to work on 6 GB iPhones (iPhone 13 Pro and later, 14 and later) **[ASSUMED; G-RT measures it]**.

## 6. How the model ships

- **Recommended for the trial: inside the app package.**
  - The App Store allows 4 GB uncompressed **[SOURCED]**. The app would be about 0.75 to 1.3 GB.
  - It downloads with the app from the App Store. No third party is contacted, and the request carries nothing about the user.
- **Before public launch, possibly: Apple-hosted asset packs** (iOS 26 and later). Apple stores the model next to the app, and it can be updated without a new app build. The membership includes 200 GB **[SOURCED]**. The privacy position is the same, because the files still come only from Apple.
- This replaces the model-host download (D-75, D-83) and the download screen (T-APP-12).

## 7. "Sends nothing" on an iPhone

This replaces the browser measures of D-22 and T-PRV-01 to T-PRV-04.

1. **No network code in the app.** No use of Apple's networking APIs; llama.cpp built without downloads; no analytics, advertising or crash-reporting libraries.
2. **The web view shows only the app's own files**, through a private address scheme.
   - A content-blocking rule list refuses every `http` and `https` request.
   - The CSP of D-22 stays on the web part as a second lock.
3. **The user can check it.** iOS's App Privacy Report (Settings › Privacy & Security) lists the domains each app contacted in the past 7 days **[SOURCED]**. Ours should list none.
   - The app's privacy text points there. That replaces D-64's advice to use a private window, which was about browser extensions.
4. **Tests.** An end-to-end test on the Simulator fails on any network connection during a full run, from capture to explanation. A build check fails if the app gains a networking API (T-MOB-04).
5. **App Store paperwork.**
   - The App Privacy label: "Data Not Collected".
   - Apple's privacy manifest file.
   - A privacy policy web page. The App Store asks for its address even when nothing is collected **[SOURCED, secondary]**, so one simple page needs hosting under the product's name (D-78).

## 8. App Store and TestFlight

- **The owner needs an Apple Developer Program membership.** It is paid yearly; US$99 at the time of writing **[ASSUMED; check at sign-up]**. It is needed for TestFlight and for running the app on the owner's iPhone for more than a few days. Only the owner can sign up, with the owner's Apple Account.
- **The private trial goes through TestFlight.**
  - Testers outside the owner's team need a short Beta App Review, usually under a day **[SOURCED, secondary]**.
  - Testers may not be paid **[SOURCED, secondary]**.
- **Review risks.**
  - "Minimum functionality" (an app that is only a website): answered by native capture, on-device reading and working offline.
  - Privacy: answered by section 7.
  - The product name must be decided before submission (D-78).
  - The disclaimers of D-64 stay.

## 9. Gate G-RT on the iPhone (replaces D-82's browser criteria)

**Where it is measured:** on real iPhones. The Simulator runs on the Mac and says nothing about a phone's speed or memory. Ideally that means the owner's iPhone and one 6 GB iPhone.

**What it is measured on:**
- About 50 synthetic W-2, 1099-INT and 1099-DIV documents, as photos at angles, scans and PDFs. They are generated, obviously fake, and carry their correct values (T-INT-07).
- The 30 synthetic traces of T-RT-01.
- Never a real document (D-80).

**Proposed criteria.** Like D-82, they may change only after the first measurement, with the reason recorded:

1. **Size.** Model files at most 1 GB first. Up to 1.5 GB, then 2 GB, only if nothing smaller passes (as D-88).
2. **Survives.** No crash or kill through 30 documents and 30 explanations, on each phone tested.
3. **Reads.** After the reading guard, at least 95% of boxes filled correctly and at most 1% filled wrongly; the rest left empty for the user.
4. **Speed.** One document read in at most 20 s. An explanation's first words in at most 5 s, and the whole of it in at most 15 s **[ASSUMED targets]**.
5. **Explains.** D-82 criteria 4 and 5 unchanged: the guard accepts at least 27 of 30, and the architect finds no explanation that misdescribes the calculation.

**If nothing passes:** the app ships without the model (typed entry and templates, D-118 b), or with reading only or explaining only, if one of them passes alone. The owner is told before anything is cut.

## 10. The cards

**Unchanged:**
- The engine, verifier and scope cards (T-ENG, T-VER, T-SCOPE).
- Typed entry (T-INT-02), the cross-checks (T-INT-05), the confirm screen (T-INT-06, now with the text-recognition crops), the synthetic documents (T-INT-07, now with photos), and the screens T-APP-02 to T-APP-11.

**Changed:**

| Card | Change |
|---|---|
| T-ENG-11 | Measure the engine again inside the app's web view, on iPhones. |
| T-INT-03, T-INT-04 | The PDF text-layer parsers are on hold. They are cut if the model reading passes G-RT, and kept as the no-model path for PDFs if it does not. |
| T-INT-08 | The document-type check uses the recognised text first. |
| T-EXP-04, T-EXP-05 | The explain feature runs natively, with the same guard. |
| T-PRV-03 | "What left this device" becomes the App Privacy Report pointer, plus our own statement. |
| T-LCH-05 | Hosting is now only the privacy-policy page and the App Store listing. |

**Replaced:** T-RT-01 (by T-MOB-05), T-RT-02 (by T-MOB-06), T-APP-12, T-PRV-01, T-PRV-02 and T-PRV-04 (by T-MOB-04), T-LCH-08.

**New cards** (issued after approval; estimated work in days **[ASSUMED]**):

| Card | What | Days | Needs |
|---|---|---|---|
| T-MOB-02 | The Xcode project. The web view with the engine Worker and the screens, served from the app. The native bridge. The engine measured in the app. | 3 to 4 | Xcode |
| T-MOB-03 | Capture (scanner, Files) and text recognition (Vision, PDF), with positions. | 3 to 4 | T-MOB-02 |
| T-MOB-04 | "Sends nothing" on the iPhone: no network code, content rules, privacy manifest, the no-network tests. | 2 | T-MOB-02 |
| T-MOB-05 (gate G-RT) | llama.cpp in the app, the candidates of section 4, and the measurements of section 9. | 4 to 5 | The owner's iPhone, signed with the membership |
| T-MOB-06 | Reading: the model's box proposals, the reading guard, the confirm-screen crops. | 4 to 5 | T-MOB-03, T-MOB-05 |
| T-MOB-07 | TestFlight build and submission. | 1 to 2, plus Apple's review | The membership |

## 11. Schedule

D-42 sets code complete in mid-December and the private trial in late January or early February 2027. The engine and verification track is unchanged: G2 at the end of November. The iPhone cards add about 17 to 22 working days, about 3½ to 4½ weeks **[ASSUMED]**, on top of the screens already planned.

The two choices for the owner:

- **(a) Keep the scope, move the trial about three weeks: code complete in early January, trial in late February** (still well before the April filing deadline). **Recommended.** January already holds the re-checks against the final 2027 forms and the real-document gate (G4), which are never cut. Squeezing the app work into January would put those at risk.
- **(b) Keep the late-January trial and narrow v1.** The model reads W-2s only, with 1099s typed at first. "Compare with my return" is cut (already first on the cut list, D-77), and so are the PDF parsers.

## 12. What the owner needs to decide or do

1. **Approve this plan,** or say which parts to change.
2. **Choose the schedule:** (a) or (b) in section 11.
3. **Sign up for the Apple Developer Program** when T-MOB-05 is near. Only the owner can do this.
4. **Say which iPhone or iPhones** can be used for measuring: the model and, if known, its memory. A 6 GB model is the most useful second phone.
5. **Finish the Xcode install** (under way). It lets T-MOB-02 start and lets the Simulator run.
6. **Confirm that Apple's built-in on-device model is not used** (section 3).

## Sources (fetched 2026-11-19)

**Apple:**
- App Store Connect Help, maximum build file sizes: https://developer.apple.com/help/app-store-connect/reference/maximum-build-file-sizes/
- App Store Connect Help, Apple-hosted asset packs: https://developer.apple.com/help/app-store-connect/manage-asset-packs/overview-of-apple-hosted-asset-packs
- Vision, `RecognizeDocumentsRequest`: https://developer.apple.com/documentation/vision/recognizedocumentsrequest
- Vision, recognising tables in a document: https://developer.apple.com/documentation/vision/recognize-tables-within-a-document
- WWDC25 session 272 (document reading in Vision): https://developer.apple.com/videos/play/wwdc2025/272/
- WWDC26 session 102 (Foundation Models image input): https://developer.apple.com/videos/play/wwdc2026/102/
- Apple Support, "About App Privacy Report": https://support.apple.com/en-us/102188
- The increased memory limit entitlement: https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.kernel.increased-memory-limit

**Developer reports:**
- iPhone memory cap: https://developer.apple.com/forums/thread/834805
- The entitlement in App Store builds: https://developer.apple.com/forums/thread/770868
- WebKit's web-content memory limit: https://bugs.webkit.org/show_bug.cgi?id=274637
- JavaScriptCore without the JIT: https://lucid.co/techblog/2019/01/03/javascriptcore-10-months-later and https://developer.apple.com/forums/thread/728165

**Devices:**
- iOS 27 devices: https://www.macrumors.com/2026/09/14/ios-27-compatible-iphones/
- iPhone RAM: https://iosref.com/ram-processor and https://www.macrumors.com/2024/09/09/all-iphone-16-models-have-8gb-ram/
- Apple Intelligence devices: https://www.tomsguide.com/phones/iphones/your-phone-may-run-ios-27-but-only-these-devices-run-everything-siri-ai-can-do

**Runtimes:**
- llama.cpp on iPhone (Liquid AI's guide): https://docs.liquid.ai/deployment/on-device/llama-cpp/multimodal and https://docs.liquid.ai/deployment/on-device/llama-cpp/mobile
- MLX Swift LM: https://swiftpackageregistry.com/ml-explore/mlx-swift-examples
- LiteRT-LM: https://ai.google.dev/edge/litert-lm/overview

**Models:**
- File listings: `https://huggingface.co/api/models/<repo>?blobs=true` for unsloth/Qwen3.5-0.8B-GGUF, LiquidAI/LFM2.5-1.2B-Instruct-GGUF, LiquidAI/LFM2.5-VL-1.6B-GGUF, unsloth/Qwen3.5-2B-GGUF, ggml-org/gemma-4-E2B-it-GGUF and PaddlePaddle/PaddleOCR-VL-1.6
- Qwen3.5 model card: https://huggingface.co/Qwen/Qwen3.5-0.8B
- LFM2.5-VL-1.6B model card: https://huggingface.co/LiquidAI/LFM2.5-VL-1.6B
- PaddleOCR-VL-1.6 report: https://arxiv.org/pdf/2606.03264

**TestFlight and review (secondary):** https://theapplaunchpad.com/blog/app-store-review-guidelines
