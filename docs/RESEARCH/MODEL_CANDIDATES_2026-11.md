# Small open models for the explain feature: candidates as of 2026-11-17

Written by the architect for T-RT-01 on 2026-11-17, after the owner asked for a wide search: any family, the smallest model that does the job well, and a size cap that may rise to 1.5 or 2 GB if needed (D-86, D-88). The end goal is an app most people can use on their phones, as a store app built after v1 (D-89).

Sizes come from the Hugging Face file listings (API with file sizes) and the WebLLM model list, fetched on 2026-11-17 **[SOURCED]**. Scores come from model cards and from Artificial Analysis and Vectara, as cited. **Nothing here was run.** Whether a model explains our traces correctly is what T-RT-01 measures. Where this file and `MODEL_RUNTIME.md` differ, this file is newer.

## 1. What the job needs, in plain words

- The model never calculates. It turns about ten labelled numbers into a few plain sentences (D-71, D-81). The guard throws away any output that contains a number not in the trace, a percentage, advice wording or too many words, and the app shows the template text instead.
- So we do not need a "smart" model. We need one that **follows the instruction, copies numbers exactly, and adds nothing**, and that runs in a browser tab. The selection rule (D-86) is the smallest total download that meets every D-82 criterion.
- Published scores are only a rough filter. Most are the makers' own and they disagree. For example, Gemma 3 1B scores 80.2 on the instruction-following test IFEval in Google's card and 63.25 in Liquid AI's card. Our own 30-trace test decides.

## 2. Phones

- Browsers that can run these models: Chrome on Android, and Safari on iPhone from iOS 26 (Safari 26 enabled WebGPU) **[SOURCED, secondary]**.
- iPhone Safari limits are tight and not documented by Apple. Reports say a tab is killed at about 1.5 GB of memory on an iPhone 12 Pro and about 3 GB on an iPhone 15 Pro, and that WebGPU memory counts toward a per-page limit of about 2 GB **[SOURCED, low confidence: GitHub issues and blogs]**. A model's memory in use is larger than its download: WebLLM lists Gemma 3 1B (602 MB download) at 711 MB of GPU memory and Qwen3.5-2B (1.08 GB download) at 2,245 MB.
- Conclusion: in a phone browser, only the **1 GB tier is likely to work on most phones**. Models of 1.5 to 2 GB are likely to work on laptops and recent phones only.
- **The owner chose a store app for phones, built later (D-89).** A native app runs the same model families faster and with less memory than a browser tab. Artificial Analysis measured LFM2.5-2.6B on an iPhone 17 Pro with llama.cpp: 8.0 s for a full answer, 2.3 GB of memory. So the phone-browser run in T-RT-01 is optional, and the store app will set its own size limit (T-MOB-01).
- Every main candidate already has native phone builds, so the model chosen for the web app can carry over (listings checked 2026-11-17; nothing downloaded or tested):

| Model | llama.cpp (GGUF) | LiteRT-LM | MLC | Apple MLX |
|---|---|---|---|---|
| LFM2.5-350M | LiquidAI/LFM2.5-350M-GGUF | litert-community/LFM2.5-350M | mlc-ai | LiquidAI (4- to 8-bit) |
| Qwen3.5-0.8B | unsloth/Qwen3.5-0.8B-GGUF (community) | litert-community/Qwen3.5-0.8B | mlc-ai | not checked |
| LFM2.5-1.2B-Instruct | LiquidAI/LFM2.5-1.2B-Instruct-GGUF | litert-community/LFM2.5-1.2B-Instruct | mlc-ai | LiquidAI (4- to 8-bit) |
| Gemma 3 1B IT | google/gemma-3-1b-it-qat-q4_0-gguf | litert-community/Gemma3-1B-IT | mlc-ai | not checked |
| LFM3-1.7B | LiquidAI/LFM3-1.7B-GGUF | litert-community/LFM3-1.7B-LiteRT | none at 4-bit | LiquidAI (4- to 8-bit) |

## 3. Shortlist by size tier

Download is the smallest browser build in bytes (decimal MB/GB), counting the files fetched for text only. "IF" is the instruction-following score, with who measured it.

### Tier 1: at most 1 GB (test first; the only tier likely to suit most phones)

| Model | Maker, licence | Download | IF score | Notes |
|---|---|---|---|---|
| LFM2.5-350M | Liquid AI, LFM Open License v1.0 | 258 MB (ONNX), 204 MB (WebLLM) | IFEval 76.96 (Liquid) | Tiny, with a surprisingly high score from its maker. A long shot, cheap to screen. |
| Gemma 3 270M | Google, Gemma Terms of Use | 298 MB (ONNX) | IFEval 51.2 (Google) | Probably too weak. Cheap to screen. |
| Qwen3.5-0.8B | Alibaba, Apache 2.0 | 489 MB (ONNX, text only), 447 MB (WebLLM) | IFEval 52.1 (Qwen, non-thinking); 59.94 (Liquid) | Simplest licence. The larger Qwen3.5 models guess rather than say "I don't know" (80 to 82% hallucination on Artificial Analysis's knowledge test). The guard catches invented numbers, not invented words. |
| **LFM2.5-1.2B-Instruct** | Liquid AI, LFM Open License v1.0 | 764 MB (ONNX), 663 MB (WebLLM; 1,001 MB GPU memory) | IFEval 86.23, IFBench 47.33 (Liquid) | Highest instruction score under 1 GB. A community build says it runs in iPhone Safari. |
| **Gemma 3 1B IT** | Google, Gemma Terms of Use | 784 MB (ONNX), 602 MB (WebLLM; 711 MB GPU memory) | IFEval 80.2 (Google); 63.25 (Liquid) | The most widely used small model in browsers. If the q4f16 output is garbled, the q4 build (about 880 MB) still fits. |

### Tier 2: at most 1.5 GB (only if no tier-1 model passes)

| Model | Maker, licence | Download | IF score | Notes |
|---|---|---|---|---|
| Qwen3.5-2B | Alibaba, Apache 2.0 | 1.08 GB (WebLLM; 2,245 MB GPU memory), 1.40 GB (ONNX) | IFEval 61.2 (Qwen, non-thinking) | Heavy on GPU memory for its size. |
| **LFM3-1.7B** | Liquid AI, LFM Open License v1.0 | 1.40 GB (ONNX; no 4-bit WebLLM build) | IFEval 96.66, IFBench 73.03, non-hallucination 92.93 (Liquid) | The strongest maker scores of any model here. Released in November 2026; not yet measured independently. |
| MiniCPM5-2B | OpenBMB, Apache 2.0 | 1.43 GB (WebLLM only; 1,586 MB GPU memory) | IFEval 86.7 (OpenBMB) | No ONNX build, so it can only be checked in the browser. |

### Tier 3: at most 2 GB (only if no tier-2 model passes)

| Model | Maker, licence | Download | IF score | Notes |
|---|---|---|---|---|
| **LFM2.5-2.6B** | Liquid AI, LFM Open License v1.0 | 1.55 GB (ONNX) | IFBench 59%, non-hallucination 79% (**Artificial Analysis, independent**) | The best model at or under 3B in Artificial Analysis's iPhone test (August 2026), and the only candidate with strong independent results. |

### Checked and left out

| Model | Why |
|---|---|
| Gemma 4 E2B | Its smallest web build is 2,008,432,640 bytes, just over 2 GB under D-84; its other builds are 2.3 to 3.1 GB. It is Apache 2.0, so it is worth revisiting if a smaller web build appears. |
| Gemma 3n E2B | 2.93 GB |
| MiniCPM5-1B | Apache 2.0, and on Artificial Analysis's speed-quality frontier on the iPhone (average 45, 2.9 s). But it has no ONNX or WebLLM build yet. Worth converting later if tier 1 fails. |
| Granite 4.0 350M and 1B, Granite 4.2 | Lower scores than the picks above, or no web build |
| Llama 3.2 1B | Older; IFEval 52.37 (Liquid); a more restrictive licence |
| Phi-4-mini, Ministral 3 3B | Too large, and the highest hallucination rates on Vectara's summary leaderboard (23.5% and 24.2%, updated 2026-10-22) |
| LFM2.5-230M | Too weak (average 27 in Artificial Analysis's phone test) |
| EmbeddingGemma 2, tev1, d1-omni | They do not write sentences (section 6) |

## 4. Recommendation

- **Most likely winner: LFM2.5-1.2B-Instruct or Gemma 3 1B.** Both are under 800 MB, both have builds for two runtimes, and both are in the tier that can reach phones. Qwen3.5-0.8B wins if it passes, because it is smaller. LFM2.5-350M is a long shot worth a few minutes of automatic screening.
- **If nothing under 1 GB passes:** LFM3-1.7B (1.40 GB), then LFM2.5-2.6B (1.55 GB). In the web app both are probably for laptops only; the later store app could run them on phones.
- **Licence:** Liquid AI's LFM Open License is not a standard open-source licence, and the Gemma Terms of Use carry use restrictions. Both go through T-LCH-07 and a lawyer before trial users (D-76). If the lawyer rejects one, the next model that passed is chosen. Qwen3.5 and MiniCPM5 are Apache 2.0.

## 5. Runtimes

| Runtime | Latest release (date) | Notes |
|---|---|---|
| Transformers.js (ONNX Runtime Web) | 4.3.2 (2026-10-28) | Has builds for every tier-1 model; also runs in Node, which allows an automatic screen without a browser (D-90). First choice. |
| WebLLM | 0.2.89 (2026-11-17, too new to pin under D-87) | Smaller downloads for Gemma 3 1B, Qwen3.5 and LFM2.5. It fetches each model's compiled library (`.wasm`) from `raw.githubusercontent.com` by default; we must serve it ourselves (D-81, D-87). Second choice. |
| LiteRT-LM Web | 0.19.1 (2026-11-05) | JavaScript API in "Early Preview". Official web builds exist only for Gemma 4 (2.0 GB and up). Third choice. |
| MediaPipe LLM Inference | — | Excluded (maintenance only). |

## 6. The four models the owner found on Ollama

| Ollama name | What it is | Verdict |
|---|---|---|
| `embeddinggemma-2:740m` | Turns text into numbers for search (1.3 GB). Writes no sentences. | Not usable for explaining |
| `tev1:0.8b` | Together AI's classifier, fine-tuned from Qwen3.5-0.8B. Returns a choice, not prose. | Not usable; its base model is in tier 1 |
| `lfm3` | LFM3-1.7B. Writes text. | Tier 2 |
| `d1-omni` | Liquid AI's 600M classifier for text, images and audio. Writes no sentences. | Not usable |

Ollama itself is a separate program each user would have to install, so it cannot be the app's runtime (D-85). On the owner's Mac it is fine for trying prompts with synthetic traces; those results do not count toward the gate.

## 7. Later, not now

- EmbeddingGemma 2 could later match a typed question to one of our pre-written help topics (D-71, "later"). It would never answer the question.
- A classifier such as tev1 or d1 could later sort typed questions by topic. It must never decide scope; the scope guard is code (AGENTS.md, Never 8).
- Fine-tuning (D-72) comes only after G2, and only if the chosen model cannot keep to the format.

## Sources (fetched 2026-11-17)

- Hugging Face model API with file sizes, for each repository named: `https://huggingface.co/api/models/<repo>?blobs=true`
- Model cards (scores): Qwen/Qwen3.5-0.8B, LiquidAI/LFM2.5-1.2B-Instruct, LiquidAI/LFM2.5-350M, LiquidAI/LFM3-1.7B, openbmb/MiniCPM5-2B, ibm-granite/granite-4.0-1b, onnx-community/gemma-3-270m-it-ONNX (copy of Google's card), HuggingFaceTB/SmolLM3-3B
- Artificial Analysis, "Intelligence at pocket scale: Benchmarking small models and mobile phones" (2026-08-24): https://artificialanalysis.ai/articles/mobile-phone-intelligence-inference
- Artificial Analysis, "Qwen3.5 small models" (2026-03-05): https://artificialanalysis.ai/articles/qwen3-5-small-models
- Vectara hallucination leaderboard (updated 2026-10-22): https://github.com/vectara/hallucination-leaderboard
- WebLLM model list: https://github.com/mlc-ai/web-llm/blob/main/src/config.ts
- iPhone Safari limits (low confidence): https://github.com/Nehanth/pooled/issues/207 and https://arxiv.org/html/2605.20706v1
- LiteRT-LM Web API: https://developers.google.com/edge/litert-lm/js
- Ollama library pages: embeddinggemma-2, tev1, lfm3, d1-omni
