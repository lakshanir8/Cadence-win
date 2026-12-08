# Cadence for Windows: proof report

As of Dec 8 2026. Branch `ws/win-app`. "Proven" means a green GitHub Actions run on a Windows runner. Skipped is not passed. No pixel parity figure is claimed here; the only measured one is the web pixel-diff harness (88.1% mean over 64 comparisons, earlier run).

## The exe

Run 47976589133 (commit 848040e), both jobs green. Artifact `cadence-app-windows-848040e373d64ede97382b58569244bc88a7e56b`, uploaded only after every e2e step passed.

| File | Bytes | SHA256 |
|---|---|---|
| CadenceApp.exe (shell) | 3,620,864 | 1A575762D34A55251B1FB8921B1B7524FCD3CDDDF34F4BB59D928D4C5340EECD |
| cadence.exe (core CLI) | 98,440,192 | A6CC61C56163B326AF381FFD65FAB1F658E8C76C848583FBAD69A193DCF63E4F |

Keep both in one folder. Unsigned: SmartScreen will warn. The earlier artifact from run 47972527963 is wrong (name collision, CLI only); do not use it.

## Proven

- 24 of 24 tray mark images reach the tray (run 47966079107; images first run 47908313974). These are drawn by the page, not all from real data.
- 16 of 24 states come from real store data through the core's own DayStory (`cadence mark`): first_run, store_problem, learning, sealed, edited_after_wrap_up, leave, holiday, sick, paused, morning, planned, plan_settled, on_call, yesterday_open, weekend, more_than_usual. Runs 47955288084 and 47966079107.
- Failure surface on a damaged store (SPEC 4.6): card, actions listed, doctor click, explain shown and dismissed, show folder click, all true. Run 47966079107.
- Keychain equivalent: Windows Credential Manager save, read, overwrite, delete round trip on a real runner (SecretStoreTests). Run 47941294028. No DPAPI fallback needed.
- Real-store click-through (page to cadence.exe to SQLite and back), all checks true.

## Not proven: the 8 states the seed cannot create

1. first_sync: needs a running first sync.
2. source_behind: needs a collector source that has fallen behind.
3. wrap_up_due: needs the clock past the wrap-up time with a live day.
4. nothing_logged: needs wrap-up time passed with an empty day.
5. closed_unsealed: needs a closed day two or more days back left unsealed (only yesterday_open was reachable).
6. in_rhythm: needs 10 or more counted workdays so a usual band exists.
7. fewer_than_usual: same band need, plus a usual low of 2 or more.
8. Discreet mode: a UI-only mode, not a DayStory state.
Items 3 to 7 are unit-tested in core logic, not driven from real data in CI. Their tray images do render (24 of 24).

## Also not proven

- No person has run the exe on a real desktop; proof is runner CI.
- Installer (NSIS, `windows-shell/installer.nsi`) is not built or tested in CI.
- Code signing: none.
- Modules 1, 3, 5, 7 live on sibling branches and are not merged into ws/win-app.
- No release or deploy was done.
