# windows-helper

Runs the GitHub CLI (`gh`) and writes the results into the Cadence data folder. It is the only part of the port meant to have network access, and it does that only by starting `gh`. The helper has no network code and never reads, stores or prints a token: `gh` uses its own login.

## Commands

```
cadencewin-helper check                      # is gh logged in? writes helper\check.json
cadencewin-helper collect [--since YYYY-MM-DD]   # default: last 7 days
```

`collect` runs `gh api user`, `gh search prs --author=@me` and `gh search commits --author=@me`, and writes `helper\out\user.json`, `prs.json`, `commits.json` (atomic rename) plus `helper\status.json` (per-job exit code, byte count, short stderr, `allOk`). Exit code 0 only if every job worked.

Env: `CADENCEWIN_DATA` (data folder, default `%LOCALAPPDATA%\CadenceWin`), `CADENCEWIN_GH` (path to gh).

## Status (honest)

| Item | State |
|---|---|
| Unit tests (dates, JSON escape, job list, missing gh) | Pass on Linux (4 tests) |
| `collect` against the real GitHub CLI | Ran on Linux with a real token in `GH_TOKEN`: 3 of 3 jobs ok. |
| Windows | Type-checks for `x86_64-pc-windows-gnu`. Windows CI run 47411931320: unit tests and release build succeeded on windows-latest. `collect` on Windows was run only as a non-blocking smoke step whose output was not inspected: untested. |

## Not done

- Claude Code transcript reading (architecture lists it for this helper).
- Scheduling (Task Scheduler entry).
- Mapping the JSON into the core's collector envelope format (owned by the core port).
