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
