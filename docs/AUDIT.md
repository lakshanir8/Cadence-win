# Audit of the Windows port against upstream

Written Dec 5 2026 for the brief `AGENT-AUDIT-AND-PARITY.md` (part A). Docs only. No code was changed for this audit.

Labels (brief, rule 1): `VERIFIED (run <id>)`, `WRITTEN (not run)`, `PARTIAL`, `NOT STARTED`, `BLOCKED (reason)`.

How evidence was gathered:
- Upstream copy: a clone of `ashwingopalsamy/Cadence` at b720f22. Windows tree: branch `port/cli` at 59ab43e.
- The differing file list comes from `diff -rq` on `Sources`, `Tests` and `Package.swift`, plus a read of each diff.
- CORRECTION (Dec 5 9:12 PM): the first version of this file said the CI log prints no line per passing test. That was wrong; passing tests print `√ Test <name> passed`. Per-test evidence below now comes from run 47534115162 (commit 346a478, both jobs green: 983 + 110 tests, 27 skipped, 0 failures; `windowsAFileYouWroteIsOwnedByYou` passed in 256.9 s). The Windows twins listed in the next paragraph each have one start line and one passed line in that run.
- Windows twins that exist and PASSED in run 47534115162: windowsAcceptDaysAndTimes, windowsApprovalsInAFileEveryoneCanWriteAreNotTrusted, windowsAConfigOthersCanReadTurnsCollectorsOff, windowsAJobFileEveryoneCanWriteIsRefused, windowsStdinReachesTheChildAndStdoutComesBack, windowsNoStdinMeansNoInput, windowsLimitsAndExitStatusAreReported, windowsASlowChildIsStoppedAtTheTimeout, windowsACommandThatIgnoresInterruptsIsKilled, windowsTheTimeoutReachesTheGrandchildToo, windowsABackgroundChildCannotHoldTheRunOpen, windowsTheEnvironmentAndFolderAreExactlyAsGiven, windowsTheStderrTailKeepsTheLastBytes, windowsFileRootsDefaultToLocalAppData, windowsDoctorReadsFolderAccessRules, windowsRoundTripsModesThroughTheAcl, windowsAFileYouWroteIsOwnedByYou.
- Earlier evidence source: the Windows CI log of run 47528916808 (commit 16b2758): 983 + 110 tests, 27 skipped, 1 failure (`windowsAFileYouWroteIsOwnedByYou`, fix 59ab43e is WRITTEN, run 47531588623 not yet read when this was written). Earlier green runs: 47519476977 (4fcc077) and 47524141943 (4cc5716), both 0 failures and 27 skips. 
- VERIFIED below names the run; where it says "names started, no failure" the per-test pass line exists in the later run 47534115162 for the same suites.

## Skip count (brief rule 2)

CI says 27 skipped (run 47528916808, and the same 27 in 47519476977 and 47524141943). `docs/WINDOWS-SKIPPED-TESTS.md` lists 27. The "31 vs 33" in the brief is out of date. No gap today.

## A1. Differences from upstream

Windows tree vs upstream, per file. "Test" is the test file or suite that exercises it. CI is the state in run 47528916808 unless stated.

### Package and new modules

| File | Why it differs | Windows-specific behavior | Risk of drift | Test | CI |
|---|---|---|---|---|---|
| Package.swift | Windows need: vendored SQLite target, `CCadenceShim`, Crypto and CSQLite enabled for `.windows` | none beyond platform conditions | Low. Linux still builds `CSQLite` (now vendored amalgamation, upstream used the system library via pkg-config). This is a Linux change too | whole suite | VERIFIED (run 47528916808, build and 983 tests ran) |
| Sources/CSQLite (sqlite3.c, include, modulemap) | Windows has no system SQLite. Vendored public-domain amalgamation | SQLITE_THREADSAFE=1, no load extension, DQS 0, foreign keys on | Medium: SQLite version is pinned to the vendored file, upstream tracks the system one | Store tests | VERIFIED (run 47528916808, store suites started and no failure) |
| Sources/CCadenceShim (new) | Linux only: one glibc function the Swift module does not expose | none | Low | build | VERIFIED (run 47528916808 is a Windows run; the Linux build ran locally, not in CI) |
| Support/AppIdentity.swift (new) | Brief rule 7: app name in one place | data folder name, label | Low | AccessControlTests, FileRoots tests | VERIFIED (run 47528916808) |
| Support/AccessControl.swift, WindowsACL.swift, PlatformFS.swift, PlatformInfo.swift (new) | The seam for Windows file facts, paths, clipboard, home folder | icacls /save SDDL read, PowerShell owner read, `PlatformFS.facts`, `replaceFile`, `removeFile`, `syncFile` | Medium: every call site that moved to the seam on Windows only | AccessControlTests | PARTIAL: ACL twins VERIFIED (run 47519476977); ownership read FAILED once (run 47528916808), fix WRITTEN (59ab43e) |
| Support/SystemProcessRunner.swift, +Posix, +Windows (new layout) | Upstream has one file; split so the Windows child-process code is isolated | Windows tree kill, timeouts | Medium: POSIX code was moved into a new file | ProcessRunnerTests | PARTIAL: Windows twins VERIFIED (run 47524141943); 11 POSIX-tool tests skipped |
| Integration/WindowsStartupTask.swift (new) | Task Scheduler XML and schtasks calls | startup task with sign-in and 15 minute triggers | Not applicable (no upstream twin) | WindowsStartupTaskTests | PARTIAL: XML text tested; a real sign-in is BLOCKED (cannot log off and on on a runner) |
| Collectors/FolderWatcher.swift (new) | Replaces launchd WatchPaths | `cadence collect watch` polls the jobs folder | Not applicable | CollectSchedulerTests | PARTIAL: tested by polling in CI; running at sign-in not proven |
| Sources/cadence/SetupCommands.swift (`setup startup-task`) | Windows only command | registers tasks | Low | SetupCommandTests | PARTIAL, same as above |

### Source files that differ

| File | Why it differs | Windows-specific behavior | Risk of drift | Test | CI |
|---|---|---|---|---|---|
| Backup/Backups.swift | Windows need | `unlink`, `rename`, `fsync` replaced by `PlatformFS.removeFile`, `replaceFile`, `syncFile`. This runs on POSIX too | Medium: POSIX now goes through the seam, same calls behind it | backup tests in CadenceCoreTests | VERIFIED (run 47528916808, suite ran, 0 failures other than the ownership test) |
| Collectors/CollectScheduler.swift | Windows need | `unlink` to `PlatformFS.removeFile` | Low | CollectSchedulerTests | VERIFIED (same run) |
| Collectors/CollectorRunner.swift | Windows need | absolute path check accepts `C:\`, mode check through `PlatformFS.facts`, child env gets SystemRoot, windir, TEMP, ComSpec, PATHEXT | Medium: mode check semantics on Windows come from the ACL, ownership is opt-in | CollectorRunnerTests | PARTIAL: 3 tests skipped (approvals-file mode, symlink approvals, folder-mode); Windows twins VERIFIED (run 47519476977) |
| Collectors/GitHub/GitHubGraphQL.swift | Windows need | `hasPrefix("/")` to `PlatformInfo.isAbsoluteOrPosixStyle` | Low | GitHubCollectorTests | VERIFIED (same run, suite started, no failure) |
| Config/ConfigStore.swift | Windows need | `stat` to `PlatformFS.facts` (mode, regular, owner) | Medium: owner is "you" unless the opt-in ACL layer is on | ConfigTests | PARTIAL: 1 test file case skipped |
| Config/ConfigValidation.swift | Windows need | absolute path check | Low | ConfigTests | VERIFIED (same run) |
| Integration/AgentChecks.swift | Windows need | `schtasks /Query` for the agent label, `label(environment:)` | Low | AgentChecksTests | VERIFIED (same run) for the Windows twin; 1 test skipped (link leads nowhere) |
| Integration/ClaudeCodeIntegration.swift | Windows need | cadence.exe name matching, symlink type read without following, temp file save through the seam | Medium: save path is a different function on Windows | ClaudeCodeSetupTests | PARTIAL: 12 symlink and mode tests skipped |
| Integration/ClaudeCodeSetup.swift | Windows need | small (see skipped tests) | Low | ClaudeCodeSetupTests | PARTIAL, same 12 skips |
| Ledger/EventPayload.swift | Two changes. (1) error text now names the bad zone: UNEXPLAINED by a Windows need, a message change on all platforms. (2) accepts `GMT` as a zone: needed on Windows (reports UTC as GMT) but it also widens POSIX acceptance | `GMT` accepted | Medium: a POSIX behavior change | LedgerTests, zone suites | VERIFIED on Windows (zone suites started, no failure); POSIX effect not separately tested. FLAG: UNEXPLAINED (1), propose to gate (2) to Windows or add a POSIX test for `GMT` |
| Proof/ProofExport.swift | Swift 6.4.3 release optimizer crashed on one compound expression on Windows. Rewritten as a switch | none; same result | Low (same logic, other form) | ProofExportTests | VERIFIED (same run, Proof suites started, no failure) |
| Spool/HookSpool.swift | Windows need | no `open(O_APPEND)` or `mkdir` mode; uses FileHandle and `PlatformFS.restrictToUser` | Medium: a second code path for append | HookSpool tests | VERIFIED (same run, spool suites started, no failure). Atomic append under two writers not tested |
| Store/SQLite.swift | Windows need | open error message adds path and folder-exists; `usleep` to `Thread.sleep`; file create and restrict through ACL | Medium | Store suites | VERIFIED for single process (same run). Two-process sharing NOT TESTED |
| Store/StoreObserver.swift | Windows will not delete a database file that has an open handle | new `release()` | Low | StoreObserverTests | VERIFIED (same run) |
| Support/FileRoots.swift | Windows need | `%LOCALAPPDATA%\<AppIdentity>` | Low | fileRootsDefault is SKIPPED on Windows; its twin windowsFileRootsDefaultToLocalAppData passed | VERIFIED (run 47534115162) |
| Support/PrivateFile.swift | Windows need | save with temp file and `replaceFile` | Medium | PrivateFile tests | VERIFIED (same run) |
| CadenceMCP/CadenceMCP.swift | Windows need | `SIGPIPE` ignore through `PlatformInfo`; write to `FileHandle` instead of `write(fd)` | Medium: no Windows test of binary mode, line endings or code page | MCP tests (3 started names with "MCP") | PARTIAL: the MCP suites ran on Windows and had no failure, but no test checks CRLF or code page on stdio |
| cadence/AdminCommands.swift | Windows need | doctor folder check reads ACLs through icacls text | Medium: English account names are matched in text (`WindowsACL.broadAccounts` compares account names). Not language-neutral | doctor tests | PARTIAL: doctor suites ran; 3 doctor and folder tests SKIPPED |
| cadence/CLIContext.swift | Windows need | home folder, private folder creation through `PlatformInfo` | Low | CLI tests | VERIFIED (same run) |
| cadence/CollectCommands.swift | Windows need | `collect watch` | none | CollectorCommandTests | PARTIAL |
| cadence/DayCommands.swift | Windows need | clipboard through `clip` | Low | DayCommands tests | VERIFIED for argv construction. Real `clip` not exercised |
| cadence/PresenceCommands.swift | Message only: says there is no Windows reader | text change | Low | PresenceBackfillCommandTests | VERIFIED text; reader NOT STARTED |

### Test files that differ

| File | Why | Windows twin or change | Drift risk | CI |
|---|---|---|---|---|
| CadenceCLITests/AuditTests, CLIHarness, CollectorCommandTests, CommandTests, ExportTests, SetupCommandTests, Platform.swift (new) | Windows need | seam for modes, CRLF, python launcher, path forms | Medium | VERIFIED (run 47528916808, only the ownership test failed) |
| CadenceCLITests/ImportGenAICommandTests | `atomically: true` changed to `false` in three writes. Reason is not in a comment. UNEXPLAINED | none | Low | VERIFIED. FLAG: UNEXPLAINED, propose revert and re-run, or add the reason |
| CadenceCLITests/PresenceBackfillCommandTests | accepts the new Windows message too; one write `atomically: false` | none | Low | VERIFIED. The `atomically` change is UNEXPLAINED here too |
| CadenceCLITests/ReopenCommandTests | `#expect(lines.count == 4)` became `try #require(..., "history was ...")`. This is a diagnostic change, not a Windows need. UNEXPLAINED | none | Low | VERIFIED. FLAG: propose revert once the cause that prompted it is recorded |
| CadenceCoreTests/AccessControlTests (new) | tests the SDDL and owner parsers | Windows twins | not applicable | VERIFIED parsers (run 47524141943); ownership twin FAILED in 47528916808, fix 59ab43e WRITTEN |
| AgentChecksTests, ClaudeCodeSetupTests, CollectSchedulerTests, CollectorRunnerTests, ConfigTests, InterfaceTests, StoreObserverTests, Support/ClaudeHomeFixture, Support/FileModes (new), Support/Platform (new) | Windows need | seam for modes, Windows twins, skips with reasons | Medium | PARTIAL (27 skips, all listed in docs/WINDOWS-SKIPPED-TESTS.md) |
| CadenceCoreTests/ProcessRunnerTests | 10 POSIX-tool tests skipped, Windows twins added | Python child | Medium | PARTIAL |
| CadenceCoreTests/LedgerTests | `FileManager.createFile` with mode became `testCreateFile` (helper) | helper | Low | VERIFIED |
| CadenceCoreTests/ProofExportTests | python launcher, UTF-8 env, CRLF normalised in captured output | Windows launcher | Low | VERIFIED. Note: CRLF is normalised in the test's captured text only; it does not show that hashed bytes never contain CRLF |
| CadenceCoreTests/DemoYearTests | the 10 s spec limit became 60 s on Windows. This weakens a test, against brief rule 9. Reason: shared runners are slower. The measured time is not recorded | none | Medium | VERIFIED at 60 s. FLAG: record the measured time, or restore 10 s and see |

### Only in upstream (not ported)

| Item | Why | Status |
|---|---|---|
| Sources/CadenceApp, Sources/CadenceUI (about 24.5k lines in 123 files, upstream measure from the brief, not re-counted here), Sources/CadenceTokenSheet, Tests/CadenceUITests (42 files) | SwiftUI and AppKit app, macOS only | NOT STARTED as a Windows app. A prototype exists on branch ws/ui (egui, Rust), not part of port/cli |
| App/ (Xcode project), scripts that sign or notarize, macOS launchd files | macOS packaging | NOT PORTED by design |

## A2. Area checks against the spec

| Area | Spec | Check |
|---|---|---|
| Store (SQLite, WAL, locking) | 7, 8.3 | PARTIAL. Store suites (30 names with "Store" started) and busy-store tests (`busyStoreExitsThreeAndReadsStillWork`, `busyWriterMapsToStoreBusy`, `aJobThatMeetsABusyLockIsKept` started) ran in run 47528916808 with no failure. The brief's two-process test (app and CLI sharing one file, sharing violations) is NOT STARTED. WAL and `data_version` are in `SQLite.swift` and `StoreChangeDetector.swift`; I did not run them in two processes. |
| Ledger, hashing, C14N, proof export | 5 to 7 | PARTIAL. `Tests/Vectors` is read by `CanonicalJSONTests` and `matchesPythonByteForByte` cases (names started in run 47528916808, no failure): VERIFIED (run 47528916808) that the canonical bytes match the vector files on Windows. Not proved: CRLF never entering hashed bytes (the test normalises captured output; hashes are over canonical bytes, but there is no Windows test that checks a CRLF input) and byte-identity of Windows proof files with Linux files (NOT STARTED). |
| Config and approvals | 7.4 | PARTIAL. ACL mode check VERIFIED (run 47519476977, `ownerAndModeCheck` and ACL twins). Ownership: opt-in, FAILED in run 47528916808, fix WRITTEN (59ab43e). Windows-specific fix-hint text (`icacls`): not checked in this audit, treat as NOT STARTED until read. |
| Collectors (GitHub, Claude Code) | 9 | PARTIAL. GitHub collector suites and Claude transcript tests (6 names with "ranscript") ran, no failure. `gh` and `claude` found as `.exe` and `.cmd`: Windows PATH search uses `PATHEXT` in the child env (code, `CollectorRunner.swift`); I did not find a test that starts a `.cmd` file: NOT TESTED. CRLF in transcripts: `blankLinesAndCRLFAreAccepted` ran (VERIFIED, run 47528916808). `%USERPROFILE%\.claude` path: through `PlatformInfo.userHomeFolder`, no Windows-named test found. |
| Hook spool and `ingest` | 9 | PARTIAL. 12 "Spool" names started, no failure. Atomic rename and sharing violations with two writers: NOT TESTED. `cadence-ingest` size and start time: NOT MEASURED. |
| Scheduler | 8.2 | PARTIAL. Task XML and interval tested (CollectSchedulerTests, WindowsStartupTaskTests). Real sign-in trigger BLOCKED (cannot be run on a CI runner; issue #26 stays open). |
| ProcessRunner | 8 | PARTIAL. Windows twins for timeout and for a command that ignores interrupts: VERIFIED (run 47524141943, `windowsACommandThatIgnoresInterruptsIsKilled`). Twins for stdin, no stdin, environment, stderr tail, exit status, grandchild kill, background child: they EXIST and PASSED (run 47534115162, names in the correction above). Corrects an earlier NOT STARTED. The POSIX originals stay skipped by design (issue #21). |
| Doctor | 13 | PARTIAL. Windows twin windowsDoctorReadsFolderAccessRules VERIFIED (run 47534115162). Uses `icacls` text and account names (`WindowsACL.broadAccounts`), so it is not language-neutral. The SDDL reader exists (`AccessControl`, VERIFIED run 47519476977) but doctor does not use it yet: NOT STARTED. |
| MCP server | 9.5 | PARTIAL. Suites ran, see above. Binary stdin and stdout and UTF-8 code page test: NOT STARTED. |
| Presence (engine only) | 8.4 | NOT STARTED on Windows. Upstream has `CadenceCore/Presence` (2 files) and `CadenceUI/Presence`. Presence-named tests ran (8 started names), so the Core part builds and runs. `cadence presence backfill` has no Windows reader (message says so). |
| Paths and names | 7.4 | PARTIAL. `FileRoots` on Windows: twin VERIFIED (run 47534115162) (`fileRootsDefault` is skipped; its twin windowsFileRootsDefaultToLocalAppData VERIFIED, run 47534115162). Long paths over 260, case collisions, reserved names (`CON`, `NUL`), trailing dots: NOT STARTED, no tests exist. |
| Time | 5 | PARTIAL. Zone suites (21 "Zone" names started) ran with no failure. Windows reports UTC as GMT (handled). `Asia/Kolkata` is used in a collector test (CollectorRunnerTests). DST edge and non-hour offset tests on Windows: not separately identified. |

## A3. Skipped tests

All 27 are listed with file, test and reason in `docs/WINDOWS-SKIPPED-TESTS.md`. By group (from the CI log of run 47528916808):
- 12 symlink and mode tests in ClaudeCodeSetupTests, AgentChecksTests, SetupCommandTests. Replacement: switch the mode part to the seam and run when the account can create links (brief round 32). Not started.
- 10 ProcessRunner tests that drive POSIX tools. Replacement: Windows twins with a Python child already exist for all of them and passed (run 47534115162).
- 3 mode-bit tests (approvalsInAFileOthersCanWriteAreNotTrusted, aConfigOthersCanReadTurnsCollectorsOff, invalidJobsAreRejectedWithoutRunningAnything) and 3 folder tests (doctorFailsOnLooseFolders, doctorWarnsOnLooseSidecarsBackupsAndExports, existingFoldersAreTightenedToOwnerOnly), plus `fileRootsDefault`. Replacement: Windows twins already exist and passed for the three mode-bit tests, the two doctor tests' folder check (windowsDoctorReadsFolderAccessRules) and fileRootsDefault (run 47534115162). Not covered by a twin: existingFoldersAreTightenedToOwnerOnly and doctorWarnsOnLooseSidecarsBackupsAndExports.

The counts in this list overlap with the 27 in the docs; the exact per-test list is in the docs file. CI and docs both say 27.

## A4. Result

### Ported and VERIFIED
- Build and test of the whole package on Windows: run 47524141943 (981 + 110 tests, 0 failures, 27 skips) and 47519476977 (980 + 110, 0 failures, 27 skips).
- Canonical JSON vectors match Python byte for byte on Windows (names started, no failure, run 47528916808).
- ACL mode check via SDDL and the config and approvals tests built on it (run 47519476977).
- Process timeout and interrupt-ignoring child (run 47524141943).
- AppContainer no-network proof job (green in runs 47512652210, 47519476977, 47524141943, 47528916808).
- MSIX install and `cadence.exe --version`, `--help`, `setup claude-code --print` on a runner (run 47525431044, a screen recording; the MSIX install step itself was not in the video).

### Ported but only WRITTEN or PARTIAL
- File ownership: FAILED run 47528916808; fix WRITTEN (59ab43e); run 47531588623 pending.
- ACL facts default: off until CI shows runner temp ACLs.
- Doctor, fix hints, MCP stdio, paths and names, time edge cases, hook spool under two writers, SQLite two-process sharing, symlink twins, ProcessRunner twins: see A2.
- Startup task and watcher: XML and polling tested; a real sign-in BLOCKED.
- 4 UNEXPLAINED or weakened items to settle: `EventPayload` zone message and GMT widening, `atomically: false` in two CLI tests, `ReopenCommandTests` assertion form, `DemoYearTests` 60 s limit.

### Not ported
- The app (`CadenceApp`, `CadenceUI`, `CadenceTokenSheet`, `CadenceUITests`): NOT STARTED as a Windows app (prototype only on branch ws/ui).
- Presence backfill reader for Windows: NOT STARTED.
- NSIS installer: NOT STARTED. MSIX is self-signed.
- docs/PARITY.md: NOT STARTED.

### Not checked
- No diff-level read of every test body, only of the diff headlines and the changed lines listed above.
- Linux full-suite result at 59ab43e (only `AccessControlTests` was run on Linux for this commit).
- Anything that needs a second Windows machine or a real logon.

## Update Dec 5 2026 10:15 PM (round 30 leftovers, WRITTEN, CI pending)
- Doctor on Windows now reads ACLs as mode bits (no English account names). Sidecar and private-file checks use the same ACL-derived mode. New twin windowsDoctorWarnsOnLooseSidecarsBackupsAndExports. Linux filters pass; Windows UNTESTED until CI.
- NEW GAP found: Windows never tightens an existing loose folder by default (`PlatformFS.restrictToUser` only runs with CADENCE_RESTRICT_ACL=1), so `existingFoldersAreTightenedToOwnerOnly` has no honest twin. Doctor warns instead. Status: NOT STARTED (a decision on turning restrictToUser on is open; it was a suspect for unopenable files in early runs, issue #17).
