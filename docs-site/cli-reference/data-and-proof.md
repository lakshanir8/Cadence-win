---
title: Data and proof
layout: default
parent: CLI reference
nav_order: 2
---

# Data and proof

| Command | What it does |
|---|---|
| `cadence summary` | The numbers behind Insights and Recap. The app's week figure is checked against this in CI. |
| `cadence export proof --from YYYY-MM-DD --to YYYY-MM-DD [-o FILE]` | Export a proof file for a range. `-o -` writes to standard output. |
| `cadence verify FILE [--recompute] [--json]` | Check a proof file. `--json` prints `{passed, fails, warns}`. |
| `cadence backup [--force]` | Make today's backup. `--force` replaces it if it exists. |
| `cadence backup list [--verify]` | List backups, newest first. `--verify` checks every one and exits 2 if one is damaged. |
| `cadence rebuild` | Rebuild every projection from the ledger. |
| `cadence doctor` | Check the store, the chain, the config, file modes and the Claude Code setup. |

## The ledger idea

Cadence stores events in an append-only ledger. Projections (today, the log,
summaries) are rebuilt from it, so `rebuild` is safe. If the store file is damaged,
restore a backup, or run `doctor` and follow its steps.

## Proof files

A proof file lists the claims for a range with their sources.
`verify` recomputes what it can from the file alone. A day sealed with `day seal`
keeps its sealed numbers even if entries arrive later.
