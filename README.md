<h1 align="center">Cadence for Windows</h1>

<p align="center">A local work log that fills itself from what you already do, asks you only for judgment, and turns each workday into evidence a manager's agent can check.</p>

An unofficial Windows port of [Cadence](https://github.com/ashwingopalsamy/Cadence) by Ashwin Gopalsamy (Apache-2.0). Free and open-source tools only. Nothing leaves your PC from the app.

> **Status: port in progress, partly proven in CI (updated Dec 10 2026).** Not at 100% parity. Proven means a green GitHub Actions run on a Windows runner; a skipped test is not a passed test. Working branch: `ws/win-ui-parity` (UI port), `ws/win-app` (core and shell).

## At a glance

| | |
|---|---|
| App | `CadenceApp.exe` (WebView2 shell with tray, hotkeys, toasts), `cadence.exe` (CLI and core) |
| Helpers | `cadence-presence.exe` (presence sampler, [presence-win](https://github.com/lakshanir8/presence-win) v1.01-test) and `applog.exe` (diagnostics, [applog-win](https://github.com/lakshanir8/applog-win) v0.1-scaffold), built in CI from pinned commits |
| Installer | `cadence-setup.exe` (NSIS), **unsigned**: SmartScreen will warn |
| Hotkeys | `Ctrl+Alt+L` capture bar, `Ctrl+Alt+N` quick note, `Ctrl+Alt+D` discreet mode. The panel opens from the tray icon |
| Needs | Windows 10 1809 or later, 64-bit; WebView2 runtime; your own `gh` login for the GitHub collector |

## Latest CI evidence

| Run | What it shows |
|---|---|
| core-app-ci 48249058185 | Real `cadence.exe` store end to end, 24 tray states, proof verify, installer install and uninstall with all five files, presence started by the shell, Copy diagnostics ran |
| windows-shell-ci 48243169567 | Smoke and proof log on the UI branch with the Settings port |
| logic-app-ci 48010258920 | 188 logic tests, 1,215 core tests |

## Parity, measured

Only the pixel-diff harness (`web/parity`) produces these numbers. Screenshots of the Mac original are in `docs/snapshots`.

Measured Dec 10 2026 on branch `ws/win-ui-parity`:

| Area | Mean "% close" | Comparisons |
|---|---|---|
| Main keyed screens (`keys.json`) | 88.1% | 64 |
| Today, 23 day states at both widths | 94.7% | 92 |
| Today, 4 hero states | 88.9% | 8 |
| Log and Inbox | 91.0% | 6 |
| Insights | 87.8% | 4 |
| Recap | 92.6% | 12 |
| Settings | 93.4% | 16 |
| Sheets | 95.4% | 16 |
| Proof | 88.5% | 4 |
| Panel | 87.8% | 24 |
| Tray marks, all 24 states | 99.7% | 48 |

Component map (`docs/parity/components-map.csv`): 174 of 234 Mac components have a same-named or hand-mapped Windows counterpart, 8 more are probable (drawn inline or in CSS), and 40 are styles realised as CSS. 12 are ported but not wired: the state they draw has no screen or Mac snapshot yet (window chrome, conditional banners, loading skeleton, empty Tempo slots, table twins). "Not matched" means no component with that name was found; it does not prove the feature is missing. Flat backgrounds inflate "% close". SF Symbols and SF Pro cannot be copied, so Windows uses its own SVG icons and Inter, Nunito and Geist Mono.

## Not 100% yet

- All 91 formerly not-matched items now have a named part; most are wired into their screens with identical markup. 12 stay unwired because no screen or Mac snapshot shows their state.
- Settings sheets (source, restore) and the hotkey recorder are built but have no Mac snapshot to measure against.
- Pause is not wired between Cadence (`state\capture-paused.json`) and presence-win (`jobs\pause.json`). The presence spool is not imported into the store.
- Copy diagnostics works but its output is nearly empty (1 line).
- `first_sync` and `source_behind` tray states are not built in `cadence mark`.
- Installer is unsigned. No release has been made.

## Goal

Same workflow and same functions as upstream, on Windows, using free and open-source tools only. Parity is counted per function, not guessed: 33 items from the port change list (`docs/ARCHITECTURE.md`, section 6).

## The three promises, and how Windows keeps them

| Upstream promise (macOS) | Windows plan |
|---|---|
| Nothing leaves the Mac: the App Sandbox has no network entitlement | The app runs in an AppContainer without the `internetClient` capability. Windows blocks its network. |
| Every claim carries its source | Unchanged. The proof format and verifier come from upstream. |
| Under a minute a day | Same collectors (your own `gh`, Claude Code transcripts and hooks), run by a small helper outside the container. |

The "no network" guarantee covers the app container only. The helper that runs `gh` has network access by design, as it does upstream.

## What is in this repo (details as of Dec 7, older runs)

Proven means a green GitHub Actions run on a Windows runner. Latest full green run: 47966079107 (commit 779c4db): Swift core and CLI tests pass; mark scenarios all rows ok (16 of 24 tray states driven by real store data); real-store page test all checks true; failure surface on a damaged store all 6 checks true (card, actions, doctor, explain, dismiss, show folder).

| Part | Proven | Not proven |
|---|---|---|
| CadenceCore, CadenceIngest, CadenceMCP, `cadence` CLI (Swift) | 983 core + 110 CLI tests pass, 27 skipped (`docs/WINDOWS-SKIPPED-TESTS.md`), 0 failures | The 27 skipped tests. MCP stdio line endings and code page. |
| New CLI commands `plan edit`, `plan move`, `entry edit` | CI run 47638388966 (plan edit and move) | nothing further |
| Windows shell (Rust: tray, hotkeys, toasts, startup) | Tray image path, wrap-up reminder toast, hotkey line (run 47623324273) | All 24 tray mark images reach the real tray (run 47908313974); 14 states are chosen by the app from real store data via `cadence mark` (run 47915840563); first sync, source behind and discreet are not wired, a real console sign-in firing the startup task |
| Windows UI (web, rewrite) on the real store | Capture, log, real plan and wrap-up sheet window (run 47894487931), plan add and done, inbox accept and dismiss, entry title edit, settings sound level, day seal, Recap hub built from `cadence summary` (week figure checked against the CLI), first-run Finish registers the startup task (doctor sees it), Insights, Proof export and verify. CLI ground truth confirms accept and seal (run 47753300554) | Panel keys and the other settings toggles (only sound and notification titles are stored in config). Recap Earlier list, delivered and beyond-the-plan frames and the 1:1 date default (14 days back) are proven on `ws/win-app-recap` in run 47878012138 (the delivered count matches `cadence query`; the Earlier list has 4 rows). Recap frames other than those, Sheets, Tempo and first-run steps other than Finish still use demo data. A real sign-in start of the task cannot be shown on a runner. |
| Presence from the System event log, BitLocker check | Event log reader (2 spans, run 47665257372). BitLocker: admin reads off; a standard user reads `unknown (0)` on the runner (run 47895268185); macOS reference reads FileVault off for both users and a LaunchAgent starts at load. A Task Scheduler task starts as a standard user (same run) | BitLocker on, and a real answer as a standard user on a real PC; real console sign-in; physical keyboard |

See `docs/AUDIT.md` and `docs/PARITY-CHECKLIST.md` for the older audit.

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
