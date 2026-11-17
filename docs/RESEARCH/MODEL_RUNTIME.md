# On-device model runtime: what is true as of 2026-11-16

> **Updated 2026-11-16.** The owner decided (`DECISIONS.md` D-70 to D-76): v1 may include only an explain-only text model of at most 1 GB, behind a two-day runtime test; photo reading comes after v1. Section 5 below is replaced by `docs/cards/T-RT-01.md`. The rest of this file is still the best available research.
>
> **Updated 2026-11-17.** Candidate models and their browser download sizes were re-checked in `MODEL_CANDIDATES_2026-11.md`. Where the two files differ, that file is newer.

Nothing here was run. Everything is **[SOURCED]** from the pages in `SOURCES.md` unless marked **[ASSUMED]**. This area changes monthly: re-check before committing.

## 1. The headline correction

Earlier in the conversation the owner was told the model would be "a one-time download of roughly 0.5 to 1.5 GB". That figure came from one browser-extension listing and is **too low for Gemma 4 with image input**. Better figures:

| Artifact | Size | Source |
|---|---|---|
| `gemma-4-E2B-it-web.litertlm` (Google's web build) | 2.01 GB | Hugging Face file listing |
| `gemma-4-E2B-it-web.task` | 2 GB | same |
| Gemma 4 E2B (non-web LiteRT-LM build) | 2.58 GB | Google AI Edge overview |
| Gemma 4 E2B ONNX, 4-bit, all encoders (Transformers.js) | about 3.2 GB | community project README |
| Gemma 4 E4B ONNX, 4-bit | about 5 GB | same |
| One community listing | "about 500 MB" (E2B), "about 1.5 GB" (E4B) | conflicts with the above; treat as wrong until measured |

Plan on **2 GB or more** for a model that can read an image. On a phone that is a serious ask.

## 2. Runtime options

| Option | Status | Image input in browser | Notes |
|---|---|---|---|
| **MediaPipe LLM Inference API** (`@mediapipe/tasks-genai`) | **Maintenance-only.** Google recommends moving web projects to LiteRT-LM. | Yes for Gemma 3n; Gemma 4 E2B/E4B web builds are listed on the community page | Simple API. Risky to start a new project on a frozen API. |
| **LiteRT-LM Web API** | Early preview | **No. Text in, text out only** | Google's stated future. Loads `gemma-4-E2B-it-web.litertlm` / E4B. Fine for explanation rewording, not for reading documents. |
| **Transformers.js v4 + ONNX Runtime Web** | Active | **Yes** (tutorials and demos show image and audio input with `onnx-community/gemma-4-E2B-it-ONNX`) | Largest download. One project reports 5 to 20 tokens/s on an M3 Pro for E2B; one fine-tuned variant reports a roughly nine-minute first compile. Runs in a Web Worker; caches weights in the browser. |
| **WebLLM (MLC)** | Active (0.2.83 released 2026-04-24 per one write-up) | Not established for Gemma 4 | OpenAI-style API, structured JSON output. Check model list. |
| **Browser built-in AI** (Chrome Prompt API and similar) | **[ASSUMED]** exists on some desktop Chrome versions | Unknown | Would mean zero download where available. Investigate; do not depend on it. |
| **Classic OCR** (for example Tesseract compiled to WebAssembly) | **[ASSUMED]** mature | n/a | Megabytes, not gigabytes. Gives words with positions; box mapping is our code. |

## 3. WebGPU availability

- Chrome and Edge since version 113 on desktop; Android since Chrome 121.
- Safari 26 on macOS, iOS, iPadOS and visionOS.
- Firefox 141 on Windows; Apple-silicon macOS from 145 (one source says 147 for all macOS on Apple silicon). Linux and Android still in progress.
- One 2026 measurement puts full support at about 84% of global page views.
- Always feature-detect `navigator.gpu` and fall back.

An earlier source in this conversation said Safari and Firefox support was "limited or absent". That is out of date for Safari 26.

## 4. Recommendation for the architect

**Make the model optional.** The app must be complete and correct with no model at all:

| Tier | What | Download | When |
|---|---|---|---|
| 0 | Typed entry, guided box by box | none | Always available |
| 1 | PDF text-layer parsing with plain code | none (pdf.js only) | Most employer and bank PDFs downloaded from a portal |
| 2 | Classic OCR for scans and photos, plus position-based box mapping | megabytes | When Tier 1 finds no text layer |
| 3 | Vision-language model (Gemma 4 E2B via Transformers.js) | 2 GB+ | Opt-in "enhanced reading" on capable devices |
| E0 | Explanation from templates driven by the engine trace | none | Always |
| E1 | Explanation reworded by a small text model | hundreds of MB to 2 GB | Opt-in |

Reasons:
1. The calculation never needed a model. The spike computes a return in tens of milliseconds with under 1 MB of engine and rules.
2. A 2 GB download before first use will lose most phone users.
3. Text-layer PDFs can be parsed exactly; a model can only do worse on them.
4. The owner said he would accept much smaller models. Tier E1 can use a small text-only model.

This changes the pitch from "a small AI reads your documents" to "nothing leaves your device, and AI is an optional helper". **That is a product decision for the owner** (OPEN_QUESTIONS O-3).

## 5. Spike plan for whoever picks this up (one day)

1. In Chrome on a mid-range laptop and on a recent iPhone and Android phone: load Gemma 4 E2B with Transformers.js; record download size, time to first token, tokens per second, peak memory, and whether the tab survives.
2. Feed 10 synthetic W-2 images; ask for strict JSON of boxes 1 to 6 and box 12; score box-level accuracy.
3. Repeat step 2 with classic OCR plus anchor matching.
4. Repeat for a text-layer PDF with pdf.js only.
5. Decide tiers from the numbers. Gate: Tier 3 ships on by default only if it beats Tier 2 by a clear margin on photos and loads on phones.

## 6. Where the weights are hosted matters for the privacy claim

- Loading weights from Hugging Face means the user's browser contacts a third party (their IP and the model file request are visible to it; **no tax data is sent**).
- A strict Content-Security-Policy that allows only our own origin requires self-hosting the weights (2 GB of static files and the bandwidth bill).
- Either is defensible. It must be stated plainly in the app. Decision O-4.

## 7. Unknowns to resolve

- Real memory ceiling per tab on iOS Safari for a 2 GB model. **[ASSUMED]** to be a problem.
- Whether browser storage quotas and eviction will silently delete cached weights.
- Whether Gemma's licence terms allow redistribution from our own host and what notices are required. **Not checked.**
- Structured-output reliability of a 2B-class model on dense forms.
