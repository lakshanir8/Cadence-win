# Work log (ws/ci-proofs)

## 5 December 2026
- 01:2x IST: branch ws/ci-proofs created from main. Wrote workflow and AppContainer proof script. Nothing has run yet.
- 01:2x IST: run 1 (first real Windows run): AppContainer script reached the child but cmd got no result (quoting of cmd /c). Fixed quoting, added Swift smoke package.
- 01:2x IST: run 2: Swift 6.4.3 installed via winget and tiny package built+tested on windows-latest. AppContainer script crashed: my helper named Rd is a PowerShell alias for Remove-Item; renamed. port/core was not yet pushed at run 2 start.
- 01:3x IST: run 3 (port/core 3227944): first real Windows build result: FAIL in swift-crypto CCryptoBoringSSL, STL1000 (runner has VS 18 / MSVC 14.52, wants Clang 22; Swift 6.4.3 clang is older). Trying -Xcc -D_ALLOW_COMPILER_AND_STL_VERSION_MISMATCH.
- 01:3x IST: AppContainer diag: cmd.exe runs inside container (exit 7 ok), echo to granted folder works, but .cmd batch files do not run. Rewrote to direct command lines judged by exit code.
- 01:3x IST: run 5: in container cmd runs, granted write/read ok, denied write/read exit 1, no-cap curl exit 6 (could not resolve host). internetClient control failed only because -o NUL cannot be written in the container (curl 23); switching to a file in the granted folder. ReadTxt null on empty file fixed.
- 02:0x IST: port/cli 2f5d661: CadenceCore builds on Windows; CadenceMCP fails (fileDescriptor, Int->UInt32). Dispatch via API with build_ref input works. Scan for agent email address: none in any branch or history.
- 02:3x IST: port/cli f4753c5: build core+CLI OK, swift test FAIL (274 distinct failing tests, causes in RESULTS.md).
- 02:4x IST: port/cli 42d5937 fails to build (PlatformFS.swift boolValue). No test summary.
- 02:5x IST: port/cli d739761: build ok, tests: 949-run 218 issues, CLI test run crashed (ReopenCommandTests:83 index out of range).
- 03:2x IST: port/cli c28e6d4: build ok, 949-run 236 issues (128 tests), CLI run crashed again.
- 03:3x IST: port/cli 9b7cf45: 949-run 123 issues, CLI run 92 issues, no crash, 109 failing functions.
- 03:5x IST: port/cli a29d51d: 949-run 111 issues, CLI run 73, 98 failing functions, no crash.
