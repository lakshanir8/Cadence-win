# Work log (ws/ui)

## 2026-12-05
- Read docs on main. Cloned upstream to read CLI commands and JSON shapes (ReadCommands, WriteCommands, DayRendering, PlanTask).
- Installed Rust via rustup in the work box. Built egui (eframe 0.38) crate `cadence-ui`.
- Tests: 4 passed against the mock CLI. GUI driven under Xvfb: Done click, capture-bar entry, seal confirm row all worked.
- `cargo check --target x86_64-pc-windows-gnu` passes. No Windows link, no run.
- Wrote DECISION.md. Not done: AppContainer run, real CLI run, other toolkits.

## 2026-12-05 (second pass)
- Workflow windows-ui-ci.yml, probe script, iced and Avalonia spikes added. Windows runner: cargo test and release build pass. AppContainer probe: no valid result yet (quoting bug fixed, a null-method error remains to find). Avalonia build fix pushed, unverified.
- Next: read the latest run's logs, fix the probe, record results in DECISION.md.

## 2026-12-05 (third pass)
- Run 47416955585: AppContainer window test passed for egui (default and dx12), iced and Avalonia (all backends). Runner has no GPU (software WARP). Found: Stdio::null() fails inside the container; switched to piped stdin, local tests pass (4/4). Probe now uses cmd.exe as the stand-in CLI. Re-run pending.

- Run 47419911599 (4f04058): container spawn of a stand-in CLI works after the Stdio fix; all three toolkits' window tests pass again. Real cadence.exe in the container still untested.

## 2026-12-06
- Smoke file now also records first_frame_ms and day_rendered_ms, both measured from the start of main() (excludes OS process launch and DLL load). Windows runner has no GPU (WARP), so numbers are a software-render bound. Not yet run.
- Web demo: cli.rs gets an in-memory fake store on wasm32, main.rs gets a wasm main and a run_bg helper (inline on wasm), index.html for trunk, workflow ui-web-demo.yml. Not built yet at this commit.
- UI restyled to the original Cadence menu-bar panel (ashwingopalsamy/Cadence, Sources/CadenceUI/Tokens and docs/snapshots/panel-states-*.png): colour tokens light/dark, 340 pt card r24 on canvas, round-check task rows 40 pt, track-colour inputs, black capsule primary action, footer links. Fonts are egui defaults, not SF Pro Rounded or Geist Mono.

## 2026-12-06 HTML/CSS rebuild (web/)
- User chose: rebuild Cadence UI as HTML/CSS screen by screen, modern stack. web/ = Vite 7 + React 19 + TypeScript, fonts bundled (Inter, Nunito, Geist Mono, all OFL). Tokens copied from the original Sources/CadenceUI/Tokens; panel sizes from Panel/PanelStyle.swift; the 12 panel states from Panel/PanelSpecimens.swift. Screen 1 of N (menu-bar panel) done. See docs in report for what differs.
