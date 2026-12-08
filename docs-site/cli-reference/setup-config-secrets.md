---
title: Setup, config and secrets
layout: default
parent: CLI reference
nav_order: 3
---

# Setup, config and secrets

## config

| Command | What it does |
|---|---|
| `cadence config path` | Print where `config.json` lives. |
| `cadence config get KEY` | Print one setting, such as `tickets.titleWindow`. |
| `cadence config set KEY VALUE` | Change one setting and save `config.json`. |

Defaults include workdays Monday to Friday, a day boundary of 04:00, a plan reminder
two minutes after the day starts, and a wrap-up reminder at 17:30.

## setup

| Command | What it does |
|---|---|
| `cadence setup claude-code [--print or --apply]` | Set up Cadence for Claude Code. `--print` shows the changes and writes nothing. |
| `cadence setup startup-task [--print or --apply or --remove] [--interval-minutes N]` | Register or remove the Windows Task Scheduler task that runs collectors (default every 15 minutes). |

## secret

Secrets (such as a collector token) are kept in Windows Credential Manager.

| Command | What it does |
|---|---|
| `cadence secret set NAME [--value V]` | Save a secret under a name, replacing what was there. Omit `--value` to read one line from standard input so it stays out of the process list. |
| `cadence secret get NAME` | Read a secret back. |
| `cadence secret delete NAME` | Remove a secret. |

Names are fixed identifiers such as `collectors/usage-token`. The round trip (save,
read, overwrite, delete) is proven on a real runner, CI run 47941294028.

## presence, collectors

| Command | What it does |
|---|---|
| `cadence presence backfill --since DATE [--dry-run]` | Backfill presence spans from the System event log. |
| `cadence collect run` | Run collectors now. |
| `cadence collect status` | Show each collector: enabled, approved, last run and health. |
| `cadence collect approve` | Approve exactly what a collector runs. |
| `cadence collect watch` | Run due collectors whenever a job file appears. |
| `cadence collector ...` | The built-in collectors (`github`, `claude-code`, `genai`). Each prints one envelope on stdout. |
| `cadence hook` | Record a Claude Code hook call (reads the hook JSON on stdin). |
| `cadence import` | Import a file through a map. |
| `cadence mcp` | Run the MCP server on stdin and stdout. Claude Code starts this. |

Known gap: MCP stdio line endings and code page on Windows are among the 27 skipped
tests (see [Parity and proof](../parity)).
