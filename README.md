# Cadence for Windows

An unofficial Windows port of [Cadence](https://github.com/ashwingopalsamy/Cadence) by Ashwin Gopalsamy (Apache-2.0). Cadence is a local work log that fills itself from what you already do, asks you only for judgment, and turns each workday into evidence a manager's agent can check.

> **Status: early port, in progress.** Nothing here has run on Windows yet. The table below says what exists, what is only planned and what is not tested. The working name is a placeholder and will change; the repository name `Cadence-win` will be renamed later.

## Goal

Same workflow and same functions as upstream, on Windows, using free and open-source tools only. Parity is counted per function, not guessed: 33 items from the port change list (`docs/ARCHITECTURE.md`, section 6).

## The three promises, and how Windows keeps them

| Upstream promise (macOS) | Windows plan |
|---|---|
| Nothing leaves the Mac: the App Sandbox has no network entitlement | The app runs in an AppContainer without the `internetClient` capability. Windows blocks its network. |
| Every claim carries its source | Unchanged. The proof format and verifier come from upstream. |
| Under a minute a day | Same collectors (your own `gh`, Claude Code transcripts and hooks), run by a small helper outside the container. |

The "no network" guarantee covers the app container only. The helper that runs `gh` has network access by design, as it does upstream.

## What is in this repo

| Part | State (5 Dec 2026, honest) |
|---|---|
| CadenceCore, CadenceIngest, CadenceMCP, `cadence` CLI (Swift, from upstream) | **Builds on Windows CI** (run 47426508948). Windows tests do not pass yet: see `docs/PARITY-CHECKLIST.md` and the open `tests` issues. |
| Windows tray, hotkeys, startup, toasts (`windows-shell`, Rust) | Builds on Windows CI. Not wired to the app yet. |
| `windows-helper` (Rust, runs `gh`) | Builds on Windows CI. Not wired to the app yet. |
| Windows UI (panel, window) | egui crate builds and tests on Windows CI (branch `ws/ui`). No run inside an AppContainer yet. |
| AppContainer launcher and no-network proof | Proof job passes on CI for a plain test process. Not applied to the Cadence app. No isolation claim for the app. |

Parity checklist: **7 of 16 items verified (43.75%)**, an item count, not effort. Details in `docs/PARITY-CHECKLIST.md`.

Nothing here has run on Windows yet. The table below says what exists, what is only planned and what is not tested. The working name is a placeholder and will change; the repository name `Cadence-win` will be renamed later.

## Goal

Same workflow and same functions as upstream, on Windows, using free and open-source tools only. Parity is counted per function, not guessed: 33 items from the port change list (`docs/ARCHITECTURE.md`, section 6).

## The three promises, and how Windows keeps them

| Upstream promise (macOS) | Windows plan |
|---|---|
| Nothing leaves the Mac: the App Sandbox has no network entitlement | The app runs in an AppContainer without the `internetClient` capability. Windows blocks its network. |
| Every claim carries its source | Unchanged. The proof format and verifier come from upstream. |
| Under a minute a day | Same collectors (your own `gh`, Claude Code transcripts and hooks), run by a small helper outside the container. |

The "no network" guarantee covers the app container only. The helper that runs `gh` has network access by design, as it does upstream.

## What is in this repo

| Part | State (5 Dec 2026, honest) |
|---|---|
| CadenceCore, CadenceIngest, CadenceMCP, `cadence` CLI (Swift, from upstream) | Builds and runs on Linux (checked). Windows code paths are written but do not compile yet: the first Windows CI build failed. See `docs/PORTING.md`. |
| Windows tray, hotkeys, startup, toasts (`windows-shell`, Rust) | Code exists; its own Windows CI job passed. Not wired to the app yet. |
| `windows-helper` (Rust, runs `gh`) | Code exists; its Windows CI job passed. Not wired to the app yet. |
| Windows UI (panel, window) | In progress on branch `ws/ui`; its CI has not passed yet. |
| AppContainer launcher and no-network proof | Proof script ran on Windows CI and failed or was inconclusive. No claim of a working container yet. |

Nothing here has run as a finished Windows app.

## Requirements (target)

- Windows 10 1809 or later, 64-bit. Windows 11 recommended.
- Swift 6.2 or later for Windows ([install](https://www.swift.org/install/windows/)).
- GitHub CLI (`gh`), your own login. No admin rights for normal use.
- No paid tools and no accounts beyond your own.

## Not parity, stated up front

- The look is rebuilt, not identical to the macOS SwiftUI app.
- Installers are not notarized. See `docs/ARCHITECTURE.md`, section 7.
- No-network is enforced by AppContainer, which is untested for this app. A test must pass before the claim is made.

## Licence

Apache License 2.0, see [LICENSE](LICENSE). Upstream credit and third-party notices are in [NOTICE](NOTICE). Example data is synthetic (ACME, example.com).
