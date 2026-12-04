# Roadmap

Status as of 5 December 2026. "Verified" means a run on the stated platform.

| Step | Goal | State |
|---|---|---|
| 1 | Swift core and `cadence` CLI build on Linux | Verified (build). Tests: 1,166 ran, 1 failed on a removed macOS file |
| 2 | CadenceCore, CLI build on Windows | Verified (run 47426508948) |
| 3 | Upstream tests pass on Windows, with skips for macOS-only tests | In progress: 107 + 1 pass, 949-test run has 218 issues; see open `tests` issues |
| 4 | Windows shell: tray, hotkeys, startup, toasts (`windows-shell`) | Code exists, own CI passes, not wired |
| 5 | Helper that runs `gh` outside the container (`windows-helper`) | Code exists, own CI passes, not wired |
| 6 | Windows UI | In progress (`ws/ui`): egui builds on Windows CI; no run inside an AppContainer yet |
| 7 | AppContainer no-network proof | CI proof job ran; result not yet trusted |
| 8 | Windows doctor, presence, Task Scheduler, Claude Code hook paths | Not started |
| 9 | Packaging (self-signed or Store MSIX, free routes) | Not started |
