# Work log: ws/shell-helper

Newest last. Dates 2026, IST.

## 5 December

- 01:14 Started. Branch `ws/shell-helper` from `main` (88cc0e6). Owns `windows-shell/`, `windows-helper/`, this log, `.github/workflows/shell-helper.yml`.
- 01:15 Rust stable installed with rustup (free); target `x86_64-pc-windows-gnu` added. GitHub token only via a git askpass helper reading the vault file; not printed or committed.
- 01:16 `windows-shell`: `cargo test` 7 passed; `cargo check --target x86_64-pc-windows-gnu` passes (first attempt failed on missing windows-sys features; fixed).
- 01:16 `windows-helper`: `cargo test` 4 passed; `cargo check --target x86_64-pc-windows-gnu` passes. Real `gh` run on Linux: user, prs, commits all ok.
- Not run: anything on Windows.
