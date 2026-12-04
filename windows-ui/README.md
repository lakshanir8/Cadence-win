# windows-ui

Today panel and capture bar for Cadence-win. Rust, egui. Reads and writes only through the `cadence` CLI (`--json`); it never opens the SQLite file. See `DECISION.md` for why egui and what is untested.

Status: built and driven on Linux against a mock CLI. **Not run on Windows, not run in an AppContainer, not run against the real `cadence` binary.**

- `src/cli.rs` runs `cadence`, program from `CADENCE_CLI` or `cadence` on PATH. Arguments go as argv, user text after `--`.
- `src/model.rs` parses `cadence today --json`.
- `src/main.rs` the window: plan (Done, Slip, Drop, add), log list, Seal day with confirm, capture bar. Polls every 5 seconds.
- `mock/cadence-mock.py` test stand-in, not the real CLI.

Work log: `WORKLOG.md`.
