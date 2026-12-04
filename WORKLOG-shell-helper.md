# Work log: ws/shell-helper

Newest last. Dates 2026, IST.

## 5 December

- 01:14 Started. Branch `ws/shell-helper` from `main` (88cc0e6). Owns `windows-shell/`, `windows-helper/`, this log, `.github/workflows/shell-helper.yml`.
- 01:15 Rust stable installed with rustup (free); target `x86_64-pc-windows-gnu` added. GitHub token only via a git askpass helper reading the vault file; not printed or committed.
- 01:16 `windows-shell`: `cargo test` 7 passed; `cargo check --target x86_64-pc-windows-gnu` passes (first attempt failed on missing windows-sys features; fixed).
- 01:16 `windows-helper`: `cargo test` 4 passed; `cargo check --target x86_64-pc-windows-gnu` passes. Real `gh` run on Linux: user, prs, commits all ok.
- Not run: anything on Windows.
- 01:17 Pushed 9af1d0d to ws/shell-helper. Secret scan clean. API shows branch at that sha, main unchanged.
- 01:18 Windows CI run 47411931320 on windows-latest: success. Steps passed: cargo test and release build for shell and helper, `cadencewin-shell.exe --help`. Smoke step for helper is non-blocking and its output was not read. Tray, hotkey, startup entry, toast and sound: not exercised, untested.
