# Property tests (T-ENG-12, BLUEPRINT L4)

Five properties of the return, each checked on 1,000 seeded households, in `pnpm test`. A
property compares the engine with itself, so no expected value is involved (AGENTS.md Never 12).
Synthetic data only.

| File | Property |
|---|---|
| `withholding.test.mjs` | P1: more withholding never lowers the refund or raises the amount owed, and changes no amount before the payments |
| `wages.test.mjs` | P2: more wages (a higher box 1, or another W-2) never lowers wages or total income |
| `zero-tax.test.mjs` | P3: zero taxable income means zero tax and zero total tax (premise held in 997 of the 1,000 low-income households) |
| `refund-owed.test.mjs` | P4: refund and amount owed are never both positive, and refund − amount owed = total payments − total tax |
| `refused.test.mjs` | P5: with any valid input and any guard that refuses, no path gives an amount or a trace, and none uses the engine |

How the households are made, in `generate.mjs`:
- `v1Household(seed, scale)` makes households of the kind v1 accepts, for P1 to P4.
- `anyTaxInput(seed)` makes anything the contract accepts, including what v1 refuses, for P5.
- `refusingGuard(seed)` makes the refusing guards for P5.

Every generated input is checked against the contract. A failure names its seed: rerun with that
seed to get the same household.

Until the scope guard exists (T-ENG-07), P1 to P4 use a guard that refuses nothing, as the other
engine tests do. Decisions are in D-109.
