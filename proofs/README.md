# proofs/ and CI (workstream ws/ci-proofs)

Status: written, results in `RESULTS.md` (only what a real run showed). Anything not run on Windows is untested.

- `.github/workflows/windows-ci.yml`: two jobs on the free `windows-latest` runner.
  - `appcontainer-proofs` runs `proofs/appcontainer/AppContainerProof.ps1`.
  - `swift-build-test` installs Swift for Windows (winget `Swift.Toolchain`, as on swift.org/install/windows), builds `CadenceCore` and the `cadence` CLI, runs `swift test`, uploads logs. It builds branch `port/core` (or the input `build_ref`); if there is no `Package.swift` it says "not run".
- `proofs/appcontainer/AppContainerProof.ps1`: creates a throwaway AppContainer (Win32 `CreateAppContainerProfile` through P/Invoke, no third-party modules), then
  - (a) runs `curl.exe` inside it with no capabilities and expects failure, with two controls (normal process succeeds, AppContainer with `internetClient` succeeds). If a control fails the proof is INCONCLUSIVE, not PASS;
  - (b) grants the AppContainer SID modify rights on one folder, checks it can write and read there, and cannot write to or read from a second folder with no grant.
- `proofs/WORKLOG.md`: dated work log.
