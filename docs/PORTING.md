# Porting log

Measured facts only. Newest first.

## 5 December 2026, 1:20 AM IST: branch port/core pushed (status: Linux build passes, Windows untested)

- This branch adds the ported Swift package on top of main: `Package.swift`, `Sources/`, `Tests/`, upstream docs (`docs/SPEC.md` and others), `tools/`, `scripts/`, `integrations/`, `examples/`.
- Left out on purpose: the macOS UI targets (CadenceUI, CadenceApp, CadenceTokenSheet), the macOS `App/` folder, upstream `CLAUDE.md`, and `docs/snapshots/` (105 MB of macOS screenshots).
- Verified: on Linux (Swift 6.4.3, Ubuntu 22.04), `swift build --product cadence` completes. Before the `PlatformFS` change, 1,166 tests ran and 1 failed (`theLaunchAgentTemplateIsAPlistWithTheSpecKeys`, it reads a macOS launchd template that is not in the port).
- NOT verified: the tests after the `PlatformFS` change (the run timed out on a 1-CPU machine), and every Windows branch (`SystemProcessRunner+Windows.swift`, the Windows parts of `PlatformFS.swift`, `PrivateFile.swift`, `FileRoots.swift`). The first Windows CI run decides whether they compile.
- Known gaps: Windows versions of presence (power log), doctor checks (BitLocker, Task Scheduler), Claude Code hook paths and the clipboard call are not written yet. `tools/` and `scripts/` are upstream bash and macOS scripts, not adapted.

## 5 December 2026: Linux build and tests after the first edits

- Fixes made: vendored SQLite amalgamation 3.54.1, a C shim for `posix_spawn_file_actions_addchdir_np`, process runner split into POSIX and Windows files, file operations moved into `PlatformFS` with a Windows branch.
- Result on Linux (Swift 6.4.3, Ubuntu 22.04): `swift build --product cadence` completes. Tests run before the `PlatformFS` change: 107 + 1 + 949 + 109 = 1,166 tests, 1 failure (`theLaunchAgentTemplateIsAPlistWithTheSpecKeys`, it reads a macOS launchd template that is not in the port).
- Not run: the tests after the `PlatformFS` change, any Windows build, any AppContainer test. The Windows branches are written but never compiled.

## 5 December 2026: baseline on Linux (before any Windows edit) (before any Windows edit)

- Swift 6.4.3 on Ubuntu 22.04, `swift build --product cadence`, upstream commit b720f224 with the SQLite amalgamation vendored.
- Result: 476 of 512 build steps passed, then `CadenceCore` failed in `Support/SystemProcessRunner.swift`: `posix_spawn_file_actions_addchdir_np` is not found. This is the process runner that has to be rewritten for Windows anyway.
- Not yet run: tests, any Windows build, any AppContainer test.
