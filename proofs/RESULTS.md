# Results

Only outcomes read from real GitHub Actions logs on `windows-latest` (Windows NT 10.0.26100, PowerShell 7.6). Anything not listed here was not run. Times are 5 December 2026.

## AppContainer proofs: PASS (run 47415137546, commit 012b17e)

https://github.com/lakshanir8/Cadence-win/actions/runs/47415137546

| Check | Observed |
|---|---|
| Container can start `cmd.exe` | exit code 7 returned as asked |
| Control: normal process, `curl https://example.com` | exit 0 |
| Control: AppContainer WITH `internetClient`, same curl | exit 0 |
| (a) AppContainer WITHOUT `internetClient`, same curl | exit 6, "Could not resolve host" |
| (a) same, raw IP `https://1.1.1.1` | exit 7, "Failed to connect to 1.1.1.1:443" (with `internetClient`: exit 0) |
| (b) write a file in the one granted folder | exit 0, content seen from outside |
| (b) read it back inside the container | exit 0, content matches |
| (b) write to a second folder with no grant | exit 1, no file created |
| (b) read a secret file in that second folder | exit 1, nothing leaked |

How: a throwaway AppContainer profile made with `CreateAppContainerProfile` (P/Invoke), processes started with `PROC_THREAD_ATTRIBUTE_SECURITY_CAPABILITIES`, folder ACLs set with `icacls`. Limits: this shows the default deny of network and of ungranted folders for a plain `cmd.exe`/`curl.exe` child. It does not test the Cadence app, a UI toolkit, or loopback.

## Swift for Windows toolchain: PASS

Swift 6.4.3 installs through `winget install Swift.Toolchain` and a tiny package builds and its XCTest passes (run 47412931217 and later, log `04-smoke.txt`).

## Build of `port/core` (32279443): FAIL

- Run 47412931217: `swift build` stops in swift-crypto (`CCryptoBoringSSL`): `STL1000: Unexpected compiler version, expected Clang 22 or newer`. The runner has Visual Studio 18 with MSVC 14.52 and Swift 6.4.3's clang is older.
- Workaround in the workflow: `-Xcc -D_ALLOW_COMPILER_AND_STL_VERSION_MISMATCH`.
- Run 47413900302 with the workaround: swift-crypto compiles; `CadenceCore` fails with real source errors:
  - `Integration/ClaudeCodeIntegration.swift` lines 279 (twice) and 307: `cannot find type 'mode_t' in scope`
  - `Support/PlatformFS.swift:122`: `|` cannot be applied to `UInt32` and `Int32`
- `cadence` CLI build and `swift test`: not reached, no result.

Newer builds are listed in `WORKLOG.md` and appended below.

## Build of `port/cli` (newest first)

- 56a227f (run 47464639107, https://github.com/lakshanir8/Cadence-win/actions/runs/47464639107; log confirms `Building: 56a227f9df74377b5dfdfe3a22dbecb611981475`; API head_sha is workflow commit f7fa5f1 because the workflow checks out `port/cli`): workflow SUCCESS. Core and CLI builds and all tests passed. Four test invocations: 107 tests / 8 suites (51.506 s), 1 / 1 (0.001 s), 950 / 65 (193.641 s), 109 / 16 (13.351 s), 1,167 tests and 90 suites total. 0 issue lines, 0 distinct failing tests, 33 skipped. AppContainer proofs job: success. Compared with 0071b89 (run 47460579203), issues fell 9 to 0, distinct failing tests 6 to 0, skipped remained 33. Release artifact: `release -static-stdlib`, cadence.exe 97,692,160 bytes. `dumpbin` dependencies include MSVCP140.dll and VCRUNTIME140.dll plus Windows system/API-set DLLs. Smoke commands all exited 0; verbatim output is in the 20-smoke artifact.


- 0693eb1 (run 47438843944, https://github.com/lakshanir8/Cadence-win/actions/runs/47438843944; log "Building: 0693eb1f30aee4cd87d95605e813882621c2215d"; the API head_sha for this run is the workflow branch commit 04883ce, because the workflow checks out port/cli itself): core and CLI build SUCCESS. `swift test` FAIL, complete, no crash: 107 passed; 1 passed; 949-test run failed with 111 issues; 109-test CLI run failed with 89 issues; 200 issues in total, 100 distinct failing test functions, 12 skipped (6 POSIX-tool tests issue #21, 6 symlink tests). AppContainer proofs job: success.

- a29d51d (run 47435748952, https://github.com/lakshanir8/Cadence-win/actions/runs/47435748952; log "Building: a29d51d4f9d9f1bbba8aef9335e0cf20723e8b04"): core and CLI build SUCCESS. `swift test` FAIL, complete, no crash: 107 passed; 1 passed; 949-test run failed with 111 issues; 109-test CLI run failed with 73 issues; 98 distinct failing test functions; symlink tests are skipped on Windows (issue #19). Top causes: NSCocoaErrorDomain 260 file not found 29; `home.snapshot() == before` 5; destinationOfSymbolicLink 4; NSCocoaErrorDomain 513 4; `result.status == 0` 3.
- 9b7cf45 (run 47432684455, https://github.com/lakshanir8/Cadence-win/actions/runs/47432684455; log "Building: 9b7cf45c302e44587598be7366331e26ee3ea4b4"): core and CLI build SUCCESS. `swift test` FAIL but COMPLETE, no crash: 107 passed; 1 passed; 949-test run failed with 123 issues (208 s); 109-test CLI run failed with 92 issues (10.5 s); 109 distinct failing test functions in total. The "cannot create a temporary file" and "sqlite error 14" messages no longer occur (0 matches). Remaining causes: NSCocoaErrorDomain 260 file not found 31; `executable must be an absolute path` 9; `result.status == 0` 6; symlink checks 6+3; `home.snapshot() == before` 5; NSCocoaErrorDomain 513 "don't have permission" (Remove, Win32 code 32 sharing violation) 5; `result.status == 2` 4. Files: ClaudeCodeSetupTests 53, SetupCommandTests 46, AgentChecksTests 16, CommandTests 13, CollectorCommandTests 13.
- c28e6d4 (run 47429832922, https://github.com/lakshanir8/Cadence-win/actions/runs/47429832922; log "Building: c28e6d4c190cb4cb7ac37ceaf7e73d430b46934c"): core and CLI build SUCCESS. `swift test` FAIL, INCOMPLETE: 107 passed, 1 passed, 949-test run failed with 236 issues (128 distinct failing tests; 218 issues and 101 tests on d739761, so NOT better), then the CLI test run crashed again (`Fatal error: Index out of range`, same ReopenCommandTests area). Top causes: HookTests `result.warning == nil` 54; NSCocoaErrorDomain 260 28; `cannot create a temporary file beside approvals.json` 25, `spool-drain.json` 18, `claude-code-transcripts.json` 4; `cadence today exited 1: sqlite error 14: unable to open database` 10; `executable must be an absolute path` 9. The inheritance-before-grant hypothesis is not supported by this result.
- d739761 (run 47426508948, https://github.com/lakshanir8/Cadence-win/actions/runs/47426508948; log "Building: d73976155081f60b34834851b1fed2e462637bfc"): CadenceCore build SUCCESS, cadence CLI build SUCCESS. `swift test` FAIL and INCOMPLETE: 107 tests passed, 1 test passed, the 949-test run failed with 218 issues (101 distinct failing test functions), then the CLI test run (109 tests in the previous run) CRASHED: `ReopenCommandTests.humanOutputIsPlainSentenceCase()` hit `Fatal error: Index out of range` at ReopenCommandTests.swift:83 after `history.status == 0` failed and `lines` was empty. So the CLI tests did not finish. Top causes: HookTests `result.warning == nil` 54; NSCocoaErrorDomain 260 (file not found) 26; `executable must be an absolute path` 9; `cannot create a temporary file beside approvals.json/settings.json/spool-drain.json/claude-code-transcripts.json/SKILL.md` 26 together; `cadence today exited 1: sqlite error 14 unable to open database` 7; symlink checks 10.
- 42d5937 (run 47424699609, https://github.com/lakshanir8/Cadence-win/actions/runs/47424699609): build FAILS, `Support/PlatformFS.swift:48:23` and `:49:26` `value of type 'Bool' has no member 'boolValue'`. CLI build and tests not run.
- f4753c58 (run 47419492933, https://github.com/lakshanir8/Cadence-win/actions/runs/47419492933; log line "HEAD is now at f4753c5 Windows compile fix round 4"; the ref-select step prints `Building: f4753c58cb14f126457dcd61fe845eb8276ce214`):
  - `swift build --target CadenceCore`: SUCCESS. `swift build --product cadence`: SUCCESS. VERIFIED on Windows.
  - `swift test`: FAIL. Four test runs: 107 tests passed, 1 test passed, 949 tests failed-run (279 issues), 109 tests failed-run (110 issues). 274 distinct test functions recorded a failure (list in the run artifact `swift-build-test-logs-*`, `12-swift-test.txt`). Counted from the log, not from a summary line the runner printed for the whole package.
  - Most frequent causes seen in the log: (1) 109 CLI tests: `the cadence binary was not found` (the tests look for `.build/.../cadence`, the Windows file is `cadence.exe`); (2) `.io("cannot write approvals.json")` 50, `spool-drain.json` 19, `claude-code-transcripts.json` 10, `cannot create a temporary file beside ...` 11 (atomic file write on Windows); (3) `NSCocoaErrorDomain Code=260 file doesn't exist` 25; (4) `process: the executable must be an absolute path` 9; (5) HookTests `result.warning == nil` 54; (6) symlink tests (ClaudeCodeSetupTests, AgentChecksTests). Many tests wait about 151 s before failing.
- 2f5d661 (run 47418397095, https://github.com/lakshanir8/Cadence-win/actions/runs/47418397095): `swift build --target CadenceCore` SUCCEEDS on Windows. `swift build --product cadence` FAILS and `swift test` FAILS because `Sources/CadenceMCP/CadenceMCP.swift` does not compile: line 173 `'fileDescriptor' is unavailable in Windows`, line 197 `cannot convert 'Int' to 'UInt32'`. No test was executed.
- 6b02b22 (run 47416826759): CadenceCore failed in `Integration/ClaudeCodeIntegration.swift` (lstat, S_IFLNK, fchmod, fsync, Int to UInt32).
- c9f65f2 (run 47415436088): CadenceCore failed in `Spool/HookSpool.swift` and `Store/SQLite.swift` (usleep, fchmod, lstat, argument errors).

All compile errors came from the Windows runner logs. Tests run on Windows so far: 0 of the package (only the 1-test smoke package).
