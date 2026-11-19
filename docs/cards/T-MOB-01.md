# T-MOB-01: The iPhone architecture

Issued 2026-11-19 by the architect, after the owner's decision that v1 is an iPhone app with the model inside it (D-117, D-118 c). The architect writes the plan; the owner approves it or changes it. The plan is `docs/IPHONE_PLAN.md`.

```text
TASK CARD
ID and title: T-MOB-01  The iPhone architecture (moved into v1 by D-117)

Goal: A written plan, approved by the owner, for building v1 as an iPhone app in which a
language model shipped with the app reads the user's W-2s and 1099s (the user confirms every
value) and explains the estimate, while the IRS rules engine computes every amount.

Read first: AGENTS.md; D-01, D-10, D-22, D-42, D-62, D-64, D-70 to D-90, D-117, D-118;
RESEARCH/MODEL_CANDIDATES_2026-11.md; RESEARCH/MODEL_RUNTIME.md; docs/PERFORMANCE.md (T-ENG-11);
cards/T-RT-01.md.

The plan must answer (D-118 c and d):
1. How the engine runs in the app.
2. The model runtime, and why.
3. The model candidates (they must read images or recognised text and write text), with sizes.
4. How the weights ship, and how big the app gets.
5. Which iPhones are supported, and what happens on a phone that cannot run the model.
6. How "sends nothing" is enforced, tested and shown to the user on an iPhone.
7. The App Store and TestFlight rules that apply.
8. What gate G-RT measures on the iPhone, replacing D-82's browser criteria.
9. What happens to each existing card, and the new cards.
10. A schedule estimate, with the choices for the owner (D-42).

Sources: current pages, fetched and cited with dates. Mark each claim [SOURCED] or [ASSUMED].
Nothing is decided until the owner approves; then the architect records the decisions.

Done when: the owner approves the plan, or the parts the owner changes are rewritten and
approved.

Do not: start building the app; download or run a model (that is the G-RT card, on the owner's
iPhone); open any real tax document (D-80).
```
