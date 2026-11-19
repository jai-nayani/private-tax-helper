# Property tests (T-ENG-12, BLUEPRINT L4)

Five properties of the return, and one of the scope guard, each checked on 1,000 seeded households, in `pnpm test`. A
property compares the engine with itself, so no expected value is involved (AGENTS.md Never 12).
Synthetic data only.

| File | Property |
|---|---|
| `withholding.test.mjs` | P1: more withholding never lowers the refund or raises the amount owed, and changes no amount before the payments |
| `wages.test.mjs` | P2: more wages (a higher box 1, or another W-2) never lowers wages or total income |
| `zero-tax.test.mjs` | P3: zero taxable income means zero tax and zero total tax (premise held in 997 of the 1,000 low-income households) |
| `refund-owed.test.mjs` | P4: refund and amount owed are never both positive, and refund − amount owed = total payments − total tax |
| `refused.test.mjs` | P5: with any valid input and any guard that refuses (and with the shipped guard, T-ENG-07), no path gives an amount or a trace, and none uses the engine |
| `guard-agi.test.mjs` | T-ENG-07: the scope guard's AGI equals the engine's, and on v1 households the guard refuses only for the income ceiling (7 of the 1,000) |

How the households are made, in `generate.mjs`:
- `v1Household(seed, scale)` makes households of the kind v1 accepts, for P1 to P4.
- `anyTaxInput(seed)` makes anything the contract accepts, including what v1 refuses, for P5.
- `refusingGuard(seed)` makes the refusing guards for P5.

Each long property awaits `breathe()` every 25 households, so its worker can answer Vitest, and
`pnpm test` runs this folder last, after every other file (T-SET-04, D-121).

Every generated input is checked against the contract. A failure names its seed: rerun with that
seed to get the same household.

P1 to P4 use a guard that refuses nothing: they are properties of the engine, and a few of their
households are over the income ceiling the scope guard refuses (H-01). P5 and `guard-agi.test.mjs`
use the shipped guard (T-ENG-07, D-112). Decisions are in D-109 and D-112.
