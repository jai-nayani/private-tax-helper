# T-MOB-03: text and positions on the synthetic document set

Made by `corepack pnpm ios:text-report` on a Simulator running iOS 26.2. Each printed box of the 24 PDFs and 22 pictures in `tests/documents/dev` is looked up in the words read at its place.

| Kind | Amounts | Names | Codes | Checkboxes |
| --- | --- | --- | --- | --- |
| pdf | 233/233 | 38/38 | 34/34 | 14/14 |
| scan | 95/95 | 15/15 | 8/13 | 1/8 |
| photo | 102/102 | 15/15 | 9/18 | 1/5 |
| folded-photo | 23/24 | 4/4 | 3/3 | 0/1 |

## Misses

| Document | Field | Printed | Read |
| --- | --- | --- | --- |
| w2-grid-02-photo | box13.retirementPlan | X | X) |
| w2-grid-04-scan | box12.0.code | C | (nothing) |
| w2-four-up-01-scan | box12.0.code | D | (nothing) |
| w2-four-up-01-scan | box12.0.code | D | (nothing) |
| w2-four-up-01-scan | box13.retirementPlan | X | xl |
| w2-four-up-01-scan | box13.retirementPlan | X | x |
| w2-four-up-01-scan | box13.retirementPlan | X | _ J |
| w2-four-up-02-scan | box12.0.code | E | (nothing) |
| w2-four-up-02-scan | box12.0.code | E | (nothing) |
| w2-four-up-02-scan | box13.retirementPlan | X | (nothing) |
| w2-four-up-02-scan | box13.retirementPlan | X | x |
| w2-four-up-02-scan | box13.retirementPlan | X | (nothing) |
| w2-four-up-02-scan | box13.retirementPlan | X | (nothing) |
| w2-four-up-03-photo | box12.0.code | E | (nothing) |
| w2-four-up-03-photo | box12.0.code | E | (nothing) |
| w2-four-up-03-photo | box12.2.code | C | (nothing) |
| w2-four-up-03-photo | box12.2.code | C | (nothing) |
| w2-four-up-03-photo | box12.2.code | C | (nothing) |
| w2-four-up-03-photo | box12.2.code | C | (nothing) |
| w2-four-up-03-photo | box13.retirementPlan | X | (nothing) |
| w2-four-up-03-photo | box13.retirementPlan | X | (nothing) |
| w2-four-up-03-photo | box13.retirementPlan | X | x |
| w2-four-up-04-photo | box12.0.code | J | (nothing) |
| w2-four-up-04-photo | box12.0.code | J | (nothing) |
| w2-four-up-04-photo | box12.0.code | J | (nothing) |
| w2-list-04-folded-photo | box13.retirementPlan | X | [x] |
| div-grid-01-folded-photo | box1aOrdinary | $3,468.79 | S3,468.79 |
