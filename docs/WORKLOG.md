# Work log (dated, newest last)

Status words: VERIFIED = ran and passed on the stated platform. WRITTEN = code exists, not compiled or run there.

## 2026-12-05
- 00:55 IST main pushed: LICENSE, NOTICE, README, docs (ARCHITECTURE, PORTING, REPO-STRUCTURE).
- 01:21 port/core pushed (353 files). Linux `swift build --product cadence` VERIFIED. Linux tests 1,166 ran, 1 failed (reads a removed macOS launchd template). Windows: nothing run.
- 01:29 CLI platform seams added in `PlatformInfo` (user id, tty check, SIGPIPE, home folder, private folder, clipboard). Linux `swift build --product cadence` VERIFIED. Windows branches WRITTEN, not compiled.
- Backups: local git bundles in the build machine; GitHub branches are the offsite copy. Drive upload not done.
- 01:46 IST Windows compile fixes round 2 (SQLite usleep/fchmod/lstat/umask, HookSpool POSIX calls) from CI error list; Linux build VERIFIED, Windows compile awaiting CI.
- 01:54 IST Windows compile fixes round 3 (ClaudeCodeIntegration: lstat, fchmod, fsync; Windows atomic write via PlatformFS). Linux build VERIFIED; Windows compile awaiting CI.
- 02:02 IST Windows CI: CadenceCore BUILDS on Windows (run 47418397095, sha 2f5d661). Round 4 fix: CadenceMCP stdout write without fileDescriptor. Windows CLI build awaiting CI.
- 02:33 IST Windows test run (run 47419492933, f4753c5): CLI builds; swift test 107+1 pass, 274 test functions fail. Round 5 (untested on Windows): test harness uses cadence.exe and USERPROFILE; atomic write no longer fails on a sync error and reports the Win32 error code; ACL step moved off the temp file.
- 03:04 IST Windows CI (run 47426508948, d739761): CadenceCore and cadence CLI BUILD on Windows. swift test: 107+1 pass; 949-test run 218 issues (101 functions); CLI tests crashed at ReopenCommandTests:83. Round 6: restrictToUser granted nothing when icacls failed after inheritance was cut, which likely left folders unopenable (temp-file, sqlite 14, hook warnings). Now grants first and cuts inheritance only on success. Untested on Windows.
- 03:22 IST c28e6d4 result: 236 issues / 128 functions (worse than d739761: 218 / 101); ACL hypothesis NOT supported. Round 7 (one batch, untested on Windows): ACL rewriting now off unless CADENCE_RESTRICT_ACL=1 (LocalAppData default ACL is already per-user); temp-file and sqlite-open errors now carry the path and the underlying error so the next run names the cause; Reopen test guards its array.
- 03:41 IST 9b7cf45 (run 47432684455): core+CLI build; swift test completes: 107+1 pass, 949-run 123 issues, CLI run 92 issues, 109 failing functions; temp-file/sqlite/hook failures gone (ACL rewrite was the cause). Round 8 (one batch; Linux tests build and ClaudeCodeSetup+ProcessRunner suites pass, 47 tests; Windows result pending): PATH separator ';', absolute-path check and claude.exe/.cmd/.bat lookup are now platform-aware (PlatformInfo); test fixtures follow; 9 ProcessRunner tests that drive /bin tools and 5 symlink tests are SKIPPED on Windows with a stated reason (not passes; parity gaps, issues #19 and #21).
