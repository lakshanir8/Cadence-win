---
title: Automated CI
layout: default
parent: Testing
nav_order: 1
---

<!-- prettier-ignore-start -->
# Automated CI
{: .no_toc }
<!-- prettier-ignore-end -->

<!-- prettier-ignore -->
1. TOC
{:toc}

Workflow: `.github/workflows/core-app-ci.yml`, workflow name `core-app-ci`, branch
`ws/win-app`. It has two jobs.

## Job 1: Swift core, tests and cadence.exe

| Step | What it proves |
|---|---|
| Install Swift, toolchain smoke test | The Swift for Windows toolchain works on the runner. |
| Build CadenceCore, Build cadence CLI | Both compile. |
| swift test | The Swift unit and CLI tests pass. This includes `SecretStoreTests`, the Credential Manager round trip. |
| Release build of cadence.exe | A release, static-stdlib exe is produced. |
| Smoke test cadence.exe | The exe starts and basic commands run. |
| Upload cadence.exe | The exe is kept as artifact `cadence-windows-<commit>`. |

## Job 2: Windows app on the real cadence.exe store

| Step | What it proves |
|---|---|
| Build the web UI, cargo build --release | The page and the shell compile. |
| Put cadence.exe beside the shell | The two files run together; `demo seed` and `today --json` work. |
| Mark state from real store data | `cadence mark` returns the expected state for 16 scenarios, using the core's own `DayStory`. |
| Real-store click-through | The page, `cadence.exe` and SQLite agree: an entry and a task made in the page are in the store, survive reload, inbox accept and dismiss work, edits work, recap numbers match the CLI. |
| Failure surface on a damaged store | With a damaged `cadence.db`, the panel shows the failure card and its buttons work (six checks). |
| Ground truth from the CLI | The store is read again from outside the page. |
| Collect and upload the standalone app | Only if every step above passed: `CadenceApp.exe`, `cadence.exe`, `SHA256.txt`, artifact `cadence-app-windows-<commit>`. |

## Reading a run

1. Open the run at `https://github.com/lakshanir8/Cadence-win/actions/runs/<id>`.
2. Green on both jobs means every step above passed.
3. For a red run, open the failing step. The page tests print a line starting `SMOKE-OK` or `SMOKE-FAIL` followed by a JSON list of named checks, each true or false. A false check names exactly what failed.
4. The `app-e2e-logs` artifact holds the tray state list, mark scenario table and test output.

## Known limits of CI

- The runner clock is UTC and the runner has no history, so some states that depend on time of day or 10 or more workdays cannot be reached. See [Manual state tests](manual-state-tests).
- 27 Swift tests are skipped on Windows (`docs/WINDOWS-SKIPPED-TESTS.md`). Skipped is not passed.
- Nothing here runs on a person's desktop.
