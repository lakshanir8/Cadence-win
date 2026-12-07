# Cadence for Windows

An unofficial Windows port of [Cadence](https://github.com/ashwingopalsamy/Cadence) by Ashwin Gopalsamy (Apache-2.0). Cadence is a local work log that fills itself from what you already do, asks you only for judgment, and turns each workday into evidence a manager's agent can check.

> **Status: port in progress, partly proven in CI (as of Dec 7 2026).** The tables below separate what a CI run has shown from what is only written. A skipped test is not a passed test. Working branch: `ws/win-app`. The working name is a placeholder; the repository name `Cadence-win` will be renamed later.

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

Proven means a green GitHub Actions run on a Windows runner. Latest full green run: 47762283094 (commit 7c6a3a6).

| Part | Proven | Not proven |
|---|---|---|
| CadenceCore, CadenceIngest, CadenceMCP, `cadence` CLI (Swift) | 983 core + 110 CLI tests pass, 27 skipped (`docs/WINDOWS-SKIPPED-TESTS.md`), 0 failures | The 27 skipped tests. MCP stdio line endings and code page. |
| New CLI commands `plan edit`, `plan move`, `entry edit` | CI run 47638388966 (plan edit and move) | nothing further |
| Windows shell (Rust: tray, hotkeys, toasts, startup) | Tray image path, wrap-up reminder toast, hotkey line (run 47623324273) | 22 of 24 tray mark states, startup sign-in |
| Windows UI (web, rewrite) on the real store | Capture, log, plan add and done, inbox accept and dismiss, entry title edit, settings sound level, day seal, Recap hub built from `cadence summary` (week figure checked against the CLI), first-run Finish registers the startup task (doctor sees it), Insights, Proof export and verify. CLI ground truth confirms accept and seal (run 47753300554) | Panel keys and the other settings toggles (only sound and notification titles are stored in config). Recap Earlier list, delivered and beyond-the-plan frames and the 1:1 date default (14 days back) are proven on `ws/win-app-recap` in run 47878012138 (the delivered count matches `cadence query`; the Earlier list has 4 rows). Recap frames other than those, Sheets, Tempo and first-run steps other than Finish still use demo data. A real sign-in start of the task cannot be shown on a runner. |
| Presence from the System event log, BitLocker check | Event log reader (2 spans, run 47665257372). BitLocker on the admin path only | BitLocker without admin |

Pixel parity: web mean 88.1% over 64 comparisons, harness re-run Dec 7 2026 on branch `ws/win-app-recap` (report: `docs/parity/pixel-report-2026-12-07.txt`). The demo-data screens are unchanged by the recap work, so the figure did not move. Fonts differ from SF Pro on Windows, which caps the score below 100%. See `docs/AUDIT.md` and `docs/PARITY-CHECKLIST.md`.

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
