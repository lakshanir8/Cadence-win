# Porting log

Measured facts only. Newest first.

## 5 December 2026: Linux build and tests after the first edits

- Fixes made: vendored SQLite amalgamation 3.54.1, a C shim for `posix_spawn_file_actions_addchdir_np`, process runner split into POSIX and Windows files, file operations moved into `PlatformFS` with a Windows branch.
- Result on Linux (Swift 6.4.3, Ubuntu 22.04): `swift build --product cadence` completes. Tests run before the `PlatformFS` change: 107 + 1 + 949 + 109 = 1,166 tests, 1 failure (`theLaunchAgentTemplateIsAPlistWithTheSpecKeys`, it reads a macOS launchd template that is not in the port).
- Not run: the tests after the `PlatformFS` change, any Windows build, any AppContainer test. The Windows branches are written but never compiled.

## 5 December 2026: baseline on Linux (before any Windows edit) (before any Windows edit)

- Swift 6.4.3 on Ubuntu 22.04, `swift build --product cadence`, upstream commit b720f224 with the SQLite amalgamation vendored.
- Result: 476 of 512 build steps passed, then `CadenceCore` failed in `Support/SystemProcessRunner.swift`: `posix_spawn_file_actions_addchdir_np` is not found. This is the process runner that has to be rewritten for Windows anyway.
- Not yet run: tests, any Windows build, any AppContainer test.

## 5 December 2026: first Windows CI results (windows-latest, GitHub Actions)

Source: Actions runs on `ws/ci-proofs` (for example run 47412931217), job "Swift build and test".

| Step | Result |
|---|---|
| Install Swift (winget `Swift.Toolchain`) and print version | Passed |
| Smoke test (tiny Swift package) | Passed |
| Build CadenceCore | **Failed.** The swift-crypto dependency stops on a compiler-version check |
| Build `cadence` CLI, `swift test` | Failed (they follow from the above) |
| AppContainer proofs job | Failed or inconclusive. No isolation claim is made |

Not yet known: whether the code we wrote for Windows (`PlatformFS`, process runner, `PlatformInfo`) compiles, because the build stops earlier at the dependency. Next step: pin or work around the swift-crypto check, then rebuild.

## 5 December 2026: CLI platform seams

`PlatformInfo` (CadenceCore/Support) holds home folder, private folder, terminal check, broken-pipe handling and clipboard (clip.exe). Linux `swift build --product cadence` passes. Windows branches are untested.
