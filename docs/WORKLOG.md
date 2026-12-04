# Work log (dated, newest last)

Status words: VERIFIED = ran and passed on the stated platform. WRITTEN = code exists, not compiled or run there.

## 2026-12-05
- 00:55 IST main pushed: LICENSE, NOTICE, README, docs (ARCHITECTURE, PORTING, REPO-STRUCTURE).
- 01:21 port/core pushed (353 files). Linux `swift build --product cadence` VERIFIED. Linux tests 1,166 ran, 1 failed (reads a removed macOS launchd template). Windows: nothing run.
- 01:29 CLI platform seams added in `PlatformInfo` (user id, tty check, SIGPIPE, home folder, private folder, clipboard). Linux `swift build --product cadence` VERIFIED. Windows branches WRITTEN, not compiled.
- Backups: local git bundles in the build machine; GitHub branches are the offsite copy. Drive upload not done.
- 01:35 IST Integration branch made: port/cli merged with ws/shell-helper (Rust shell and helper). README status table, PORTING.md, REPO-STRUCTURE.md updated with real Windows CI results (Swift install OK, CadenceCore build failed on the swift-crypto compiler-version check, AppContainer proof inconclusive).
- Branches: main (docs), port/core, port/cli, integration, ws/ci-proofs, ws/shell-helper, ws/ui.
- 01:46 IST Windows compile fixes round 2 (SQLite usleep/fchmod/lstat/umask, HookSpool POSIX calls) from CI error list; Linux build VERIFIED, Windows compile awaiting CI.
