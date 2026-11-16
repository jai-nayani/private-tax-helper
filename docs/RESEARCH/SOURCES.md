# Sources

Every outside source used in the conversation, with what it was used for. Accessed 2026-11-16. Web pages were read through a search tool that returns excerpts, so a page may say more than was seen.

## Code repositories (cloned and read)

| Source | Used for |
|---|---|
| https://github.com/IRS-Public/tax-withholding-estimator | 2026 rules, prebuilt engine, IRS test scenarios |
| https://github.com/IRS-Public/fact-graph | Engine source and rule-format spec |
| https://github.com/IRS-Public/direct-file | 2024 return-level rules, scenarios, design docs |
| https://github.com/ustaxes/ustaxes | Closest existing product; ideas only (AGPL) |
| https://github.com/filedcom/opentax | AI-built engine; outside checker only (AGPL) |
| https://github.com/IRS-Public | List of the organisation's nine public repos |

## IRS pages

| Source | Used for |
|---|---|
| https://www.irs.gov/e-file-providers/tax-year-2026-form-1040-series-and-extensions-modernized-e-file-mef-assurance-testing-system-ats-information | Tax year 2026 ATS scenario list and dates |
| https://www.irs.gov/pub/irs-efile/1040-mef-ats-scenario-6-09222026.pdf | Draft 2026 Form 1040 line ids (machine-read) |
| https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill | 2026 standard deduction and other adjusted amounts |
| https://www.irs.gov/pub/irs-drop/rp-25-32.pdf | Rev. Proc. 2025-32, the primary source for 2026 amounts (linked from the newsroom page; not opened) |
| https://www.irs.gov/draft-tax-forms and https://www.irs.gov/downloads/irs-dft | Draft 2026 forms list (Form 1040 dated 2026-09-17, Schedule 1-A dated 2026-09-04, Schedule 3-A dated 2026-08-20, Schedule 8812 instructions dated 2026-08-21) |
| Notice 2025-69 | Cited inside the IRS rule descriptions for tips and overtime eligibility; not opened |

## 2026 tax changes (secondary sources)

| Source | Used for |
|---|---|
| https://www.journalofaccountancy.com/news/2025/oct/annual-inflation-adjustments-announced-for-tax-year-2026/ | Standard deduction amounts; Rev. Proc. reference |
| https://www.thetaxadviser.com/news/2025/oct/annual-inflation-adjustments-announced-for-tax-year-2026/ | Same |
| https://payroll.org/news-resources/news/news-detail/2026/01/12/irs-releases-2026-form-w-2-with-changes-due-to-obbba | 2026 Form W-2: box 12 codes TA, TP, TT; box 14 split |
| https://tax.thomsonreuters.com/blog/does-your-tax-software-recognize-new-w-2-box-codes-for-2027/ | TP and TT feed Schedule 1-A; box 14b occupation codes |
| https://schneiderdowns.com/our-thoughts-on/2026-form-w-2-changes-what-employers-and-employees-need-to-know/ | Meaning of TP, TT, TA |
| https://www.accountingtoday.com/news/irs-drafts-new-w-2-with-boxes-for-tips-and-overtime | Draft W-2 instructions pointing to Schedule 1-A |
| https://news.bloomberglaw.com/environment-and-energy/employers-must-confront-tax-changes-on-tips-overtime-and-meals | Qualified overtime is the FLSA premium portion |

## Evidence that language models should not do the arithmetic

| Source | Used for |
|---|---|
| https://arxiv.org/abs/2507.16126 (TaxCalcBench, Column Tax, July 2025) | Frontier models completed under a third of test returns correctly even when given all inputs; errors in tax tables, arithmetic and eligibility |
| https://github.com/column-tax/tax-calc-bench | The benchmark's code and data (MIT) |

## Second-opinion calculator

| Source | Used for |
|---|---|
| https://pypi.org/project/policyengine-us/ | Open-source US tax and benefit model; version 2.138.1 was installed and run |

## On-device models and browsers

| Source | Used for |
|---|---|
| https://android-developers.googleblog.com/2026/04/AI-Core-Developer-Preview.html | Gemma 4 E2B and E4B announced 2026-04-02; multimodal |
| https://androidauthority.com/google-gemma-4-12b-multimodal-ai-model-3674379 | Gemma 4 family sizes; 12B for laptops (June 2026) |
| https://developers.google.com/edge/mediapipe/solutions/genai/llm_inference/web_js | MediaPipe LLM Inference for web is maintenance-only; multimodal support for Gemma 3n; Gemma 4 web builds listed |
| https://ai.google.dev/edge/litert-lm/js | LiteRT-LM Web API is an early preview, text in and text out |
| https://ai.google.dev/edge/litert-lm/overview | Gemma 4 E2B size 2.58 GB |
| https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm | Web model files and sizes; vision and audio encoders load on demand |
| https://developers.googleblog.com/en/blazing-fast-on-device-genai-with-litert-lm/ | LiteRT-LM performance claims; browser support via WebGPU |
| https://pyimagesearch.com/2026/07/27/running-gemma-4-in-the-browser-with-transformers-js-and-webgpu/ | Gemma 4 with image input in the browser through Transformers.js |
| https://huggingface.co/spaces/shreyask/Gemma-4-WebGPU | Demo using `onnx-community/gemma-4-E2B-it-ONNX` |
| https://github.com/sacredvoid/onyx (read through a mirror) | ONNX sizes (about 3.2 GB E2B, 5 GB E4B) and speeds |
| https://dev.to/system_rationale/running-ai-in-the-browser-with-gemma-4-no-api-no-server-3en2 | Overview of browser approaches |
| https://openapps.pro/apps/gemma-gem | The "500 MB to 1.5 GB" figure quoted early in the conversation; now considered too low |
| https://webllm.mlc.ai/ | WebLLM overview |
| https://web.dev/blog/webgpu-supported-major-browsers | WebGPU support by browser and OS |
| https://enterno.io/en/s/research-webgpu-adoption-browsers-2026 | About 84% global coverage; Firefox details |

## Not used but worth knowing

- NBER TAXSIM and the Policy Simulation Library's Tax-Calculator are other open tax calculators that could serve as additional second opinions. Not checked for 2026 support.
- IRS VITA/TCE volunteer training materials contain worked practice returns with answers. Not checked for 2026.
