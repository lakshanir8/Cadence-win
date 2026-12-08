---
title: CLI reference
layout: default
nav_order: 5
has_children: true
---

# CLI reference

`cadence.exe` is the core. The app and every script talk to the store through it.
The summaries below come from the command definitions in `Sources/cadence`. Run
`cadence <command> --help` for every flag.

## Conventions

- Most commands accept `--json` for machine output.
- `CADENCE_HOME` chooses the store folder. Unset, the default folder is used (`cadence config path` shows where `config.json` lives).
- Exit codes: 0 success, 1 usage, 2 validation failure (SPEC 9.5).
- Run `cadence --help` for the full list. These top level commands exist today:

`log`, `plan`, `day`, `today`, `inbox`, `query`, `summary`, `streak`, `standup`,
`export`, `verify`, `backup`, `rebuild`, `doctor`, `config`, `presence`, `hook`,
`collector`, `collect`, `import`, `mcp`, `setup`, `parse`, `entry`, `mark`,
`secret`, and the hidden `dev`, `demo`, `spool`.

| Page | Covers |
|---|---|
| [Daily use](daily-use) | log, plan, day, today, inbox, entry, query, mark |
| [Data and proof](data-and-proof) | summary, export, verify, backup, rebuild, doctor |
| [Setup, config and secrets](setup-config-secrets) | config, setup, secret, presence, collectors |
