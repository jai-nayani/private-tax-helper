# Build log

How this project was built, milestone by milestone. Every date is the date of the commit. Each
milestone has a tag; the tags mark points in the history and are not releases, because the app has not
been released. [DECISIONS.md](DECISIONS.md) records the reason for every choice named here.

| Tag | Date | Milestone |
|---|---|---|
| `v0.1-plan` | 2026-11-16 | The plan, the scope and the first decisions |
| `v0.2-irs-rules` | 2026-11-17 | The IRS's own scenarios reproduce through the unmodified rules |
| `v0.3-engine` | 2026-11-18 | The full engine, with its scope guard and trace |
| `v0.4-iphone-shell` | 2026-11-20 | The engine and the screens inside an iPhone app that has no network code |
| `v0.5-capture` | 2026-12-04 | Scans, photos and PDFs to text, on the phone |
| `v0.6-on-device-model` | 2026-12-16 | A model small enough for a phone reads the forms well enough |
| `v0.7-confirm` | 2026-12-21 | Reading in the app, with every value confirmed by the user |
| `v0.8-first-estimate` | 2026-12-21 | From the first question to an estimate |
| `v0.9-dependents` | 2026-12-21 | Children and other dependents |

## v0.1-plan: the plan (November 16)

The first idea was a web page with a language model that explains a tax return. Two findings shaped
everything after it. Language models are poor at computing a return, so the arithmetic had to be plain
code. And the IRS had already published its 2026 rules, with an engine that runs in JavaScript, as
public-domain code. The plan, the scope and the first decisions were written before any app code.

## v0.2-irs-rules: do the IRS's rules hold up? (November 17)

The first gate: port the IRS's own 86 test scenarios and run them through the unmodified rules. All 522
return-level assertions matched exactly ([results](reports/T-ENG-02-results.md)). Every fact behind the
totals, 741 of them, was then classified ([audit](reports/T-ENG-04-audit.md)).

## v0.3-engine: the engine (November 17 and 18)

A separate verifier, which never sees the engine's code, worked 72 returns by hand from IRS sources and
wrote its own tax function. Comparing the engine with those answers and auditing it led to three
corrections of upstream rules, each with its citation
([rules-patches.json](../packages/engine/rules-patches.json); the third landed on November 19). The scope
guard, which refuses what the app cannot handle, and the trace, which records what each amount was
computed from, were built here too.

## v0.4-iphone-shell: from a web page to an iPhone app (November 19 and 20)

The owner decided that the model must ship inside the app, so the web page became an iPhone app
(D-117). The engine and the screens moved in unchanged. "Sends nothing" became something a machine
checks: a script reads the built app and fails if it finds network code (D-123).

## v0.5-capture: reading a page (December 2 to 4)

Synthetic W-2 and 1099 documents were generated as clean PDFs, scans, tilted photos and folded photos.
Apple's own frameworks turn them into text with positions. A number shaped like a Social Security number
is masked before anything is kept (D-127).

## v0.6-on-device-model: what did not work, and what did (December 4 to 16)

Four small models were measured on an iPhone against five criteria set in advance. None of them read the
forms well enough (D-129). The smallest, Qwen3.5-0.8B, was then given a reading adapter, trained on
synthetic documents only. It took three rounds of training, a position check, a second look at box 12,
and a repair for amounts that the phone's text recognition garbled.

On December 16 it met all five criteria on the iPhone: 249 of 256 printed boxes correct (97.3%), none
wrong or extra, and the slowest document read in 7.5 seconds (D-130, D-131). The failed runs are in
[reports/T-MOB-05b](reports/T-MOB-05b) too. All of this was measured on synthetic documents and on one
phone.

## v0.7-confirm: nothing counts until you say so (December 21)

The model's values appear next to a picture of the box they came from. Each stays unused until the user
ticks it or types it (D-132, D-133).

## v0.8-first-estimate: the whole path (December 21)

The questions about the household, the "not covered" page and the first estimate (D-134).

## v0.9-dependents: children and other dependents (December 21)

The verifier's checklist of 28 questions became a screen, and a test compares every answer's outcome with
the verifier's table (D-135).

## What is next

Head of household, the explanation of each number, and a trial with real documents that only the
maintainer runs, on the maintainer's own machine.

## About this history

- The project is built with AI coding agents under written rules ([AGENTS.md](../AGENTS.md)). The commits
  say where Claude is a co-author. The maintainer makes the decisions.
- Work was done on one branch per task and merged on the maintainer's own machine, so the history has
  merge commits and no pull requests before publication.
- The history was rewritten once, on 2026-12-26, before it was first published. The commits' author name
  and email were changed to the maintainer's current GitHub account. Nine files were left out: eight
  saved web pages that carried other sites' scripts, already replaced by plain text, and the record of
  the project's first conversation. No date, message or other file in the history was changed, except
  that commit ids quoted in messages were updated to match.
