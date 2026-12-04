# Work log (ws/ui)

## 2026-12-05
- Read docs on main. Cloned upstream to read CLI commands and JSON shapes (ReadCommands, WriteCommands, DayRendering, PlanTask).
- Installed Rust via rustup in the work box. Built egui (eframe 0.38) crate `cadence-ui`.
- Tests: 4 passed against the mock CLI. GUI driven under Xvfb: Done click, capture-bar entry, seal confirm row all worked.
- `cargo check --target x86_64-pc-windows-gnu` passes. No Windows link, no run.
- Wrote DECISION.md. Not done: AppContainer run, real CLI run, other toolkits.
