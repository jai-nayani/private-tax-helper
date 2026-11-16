# Private tax-return helper

A browser-only app that helps a US taxpayer understand and check their 2026 federal return. All computation runs on the user's device. It does not file, is not tax advice, and is not an IRS product or endorsed by the IRS.

- Rules for every coding agent: [AGENTS.md](AGENTS.md)
- Project context, decisions and backlog: [docs/START_HERE.md](docs/START_HERE.md), [docs/DECISIONS.md](docs/DECISIONS.md), [docs/TASKS.md](docs/TASKS.md)
- Task cards: [docs/cards/](docs/cards/)

Proof that the rules engine runs locally (Node 20+, no install):

```bash
cd docs/SPIKE && node merge-facts.mjs && node run-cases.mjs
```
