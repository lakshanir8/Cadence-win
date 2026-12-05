# Tests skipped on Windows

Skipped is not passing. Each is a parity gap with a stated reason (issues #19 and #21). Generated from the sources at the commit that adds this file.

- `Tests/CadenceCoreTests/CollectorRunnerTests.swift` approvalsInAFileOthersCanWriteAreNotTrusted: POSIX file modes; on Windows the approvals file is protected by the data-folder ACL, not mode bits (issue #19)
- `Tests/CadenceCoreTests/CollectorRunnerTests.swift` aSymlinkedApprovalsFileIsNotTrusted: symbolic links need rights Windows users usually lack; skipped on Windows (issue #19)
- `Tests/CadenceCoreTests/CollectorRunnerTests.swift` aConfigOthersCanReadTurnsCollectorsOff: POSIX file modes; on Windows the config is protected by the data-folder ACL, not mode bits (issue #19)
- `Tests/CadenceCoreTests/ConfigTests.swift` : Windows has no group or other permission bits to set with chmod; the check reports 0o600 or 0o666 from the ACL, so the 0644 and 0640 cases cannot be built there
- `Tests/CadenceCoreTests/ClaudeCodeSetupTests.swift` aSymlinkedSettingsFileStaysASymlink: symbolic links need rights Windows users usually lack; skipped on Windows (issue #19)
- `Tests/CadenceCoreTests/ClaudeCodeSetupTests.swift` theFileKeepsItsOwnMode: needs symbolic links or POSIX file modes; Windows version not written yet (issue #19)
- `Tests/CadenceCoreTests/ClaudeCodeSetupTests.swift` anIdenticalSkillIsLeftAlone: symbolic links need rights Windows users usually lack; skipped on Windows (issue #19)
- `Tests/CadenceCoreTests/ClaudeCodeSetupTests.swift` aDanglingSettingsLinkIsRefusedAndNothingIsWritten: needs symbolic links or POSIX file modes; Windows version not written yet (issue #19)
- `Tests/CadenceCoreTests/ClaudeCodeSetupTests.swift` aLoopingSettingsLinkIsRefusedAndNothingIsWritten: needs symbolic links or POSIX file modes; Windows version not written yet (issue #19)
- `Tests/CadenceCoreTests/ClaudeCodeSetupTests.swift` aDanglingSkillLinkIsRefusedBeforeAnythingElseIsWritten: needs symbolic links or POSIX file modes; Windows version not written yet (issue #19)
- `Tests/CadenceCoreTests/ClaudeCodeSetupTests.swift` aLoopingSkillLinkIsRefused: needs symbolic links or POSIX file modes; Windows version not written yet (issue #19)
- `Tests/CadenceCoreTests/ClaudeCodeSetupTests.swift` aWorkingSkillLinkIsFollowedAndStaysALink: needs symbolic links or POSIX file modes; Windows version not written yet (issue #19)
- `Tests/CadenceCoreTests/ClaudeCodeSetupTests.swift` aWorkingSettingsLinkKeepsTheTargetsModeNotTheLinks: needs symbolic links or POSIX file modes; Windows version not written yet (issue #19)
- `Tests/CadenceCoreTests/ClaudeCodeSetupTests.swift` aModeIsReadFromTheFileALinkPointsAtAndNeverFromTheLink: symbolic links need rights Windows users usually lack; skipped on Windows (issue #19)
- `Tests/CadenceCoreTests/ProcessRunnerTests.swift` stdinReachesTheChildAndStdoutComesBack: drives POSIX tools; Windows version not written yet (issue #21)
- `Tests/CadenceCoreTests/ProcessRunnerTests.swift` noStdinMeansNoInput: drives POSIX tools; Windows version not written yet (issue #21)
- `Tests/CadenceCoreTests/ProcessRunnerTests.swift` limitsAndExitStatusAreReported: drives POSIX tools; Windows version not written yet (issue #21)
- `Tests/CadenceCoreTests/ProcessRunnerTests.swift` aSlowChildIsStoppedAtTheTimeout: drives POSIX tools; Windows version not written yet (issue #21)
- `Tests/CadenceCoreTests/ProcessRunnerTests.swift` aRelativeExecutableIsRefused: drives POSIX tools; Windows version not written yet (issue #21)
- `Tests/CadenceCoreTests/ProcessRunnerTests.swift` theTimeoutReachesEverythingTheCommandStarted: drives POSIX tools; Windows version not written yet (issue #21)
- `Tests/CadenceCoreTests/ProcessRunnerTests.swift` aCommandThatIgnoresSIGTERMIsKilled: drives POSIX tools; Windows version not written yet (issue #21)
- `Tests/CadenceCoreTests/ProcessRunnerTests.swift` aBackgroundChildCannotHoldTheRunOpen: drives POSIX tools; Windows version not written yet (issue #21)
- `Tests/CadenceCoreTests/ProcessRunnerTests.swift` theEnvironmentAndFolderAreExactlyAsGiven: drives POSIX tools; Windows version not written yet (issue #21)
- `Tests/CadenceCoreTests/ProcessRunnerTests.swift` theStderrTailKeepsTheLastBytes: drives POSIX tools; Windows version not written yet (issue #21)
- `Tests/CadenceCoreTests/AgentChecksTests.swift` aLinkThatLeadsNowhereIsUnknownNotMissing: needs symbolic links or POSIX file modes; Windows version not written yet (issue #19)
- `Tests/CadenceCLITests/SetupCommandTests.swift` setupRefusesASettingsLinkThatLeadsNowhereAndWritesNothing: symbolic links need rights Windows users usually lack; skipped on Windows (issue #19)
- `Tests/CadenceCLITests/AuditTests.swift` : sets POSIX mode 0755 on folders and expects 0700 back; Windows folders have ACLs, not mode bits
- `Tests/CadenceCLITests/AuditTests.swift` : makes files mode 0644 and expects the doctor to warn; Windows cannot hold those mode bits
- `Tests/CadenceCoreTests/CollectSchedulerTests.swift` invalidJobsAreRejectedWithoutRunningAnything: builds a job file with POSIX mode 0644 and expects it refused; no mode bits on Windows (issue #19)
- `Tests/CadenceCoreTests/CollectSchedulerTests.swift` theLaunchAgentTemplateIsAPlistWithTheSpecKeys: macOS launchd template; there is no such file in the Windows port
- `Tests/CadenceCoreTests/InterfaceTests.swift` fileRootsDefault: expects POSIX data-folder paths; Windows default folders are checked by the Windows root tests instead
- `Tests/CadenceCoreTests/StoreObserverTests.swift` theProbeReadsAMissingFileAsUnreadableAndTheFileOnceItExists: removes a database file the test still holds open; Windows refuses (sharing violation 32); untested workaround
- `Tests/CadenceCLITests/CommandTests.swift` doctorFailsOnLooseFolders: needs folder mode bits; Windows folders use ACLs and doctor does not check them yet (issue #19)

Total skipped: 33 (counted from the `.disabled(if: isWindowsPlatform` markers in Tests/ at port/cli 9cdbb7c). By reason: symlinks or symlinks plus modes 13, file modes/ACLs only 7, POSIX tools in ProcessRunnerTests 10, macOS launchd template 1, POSIX path expectation 1, open-file sharing violation 1.

Replacement plan and per-test status: see the report to the project owner (WINDOWS-SKIPS-AND-REPLACEMENTS). Round 25 adds six Windows ProcessRunner tests that use Python as the child program and removes one skip.

Round 27: Windows twins windowsTheTimeoutReachesTheGrandchildToo and windowsABackgroundChildCannotHoldTheRunOpen added (python parent plus sleeping grandchild). The two POSIX tests stay skipped. UNTESTED on Windows until CI; if they fail, a Job Object is the planned fix.

Round 28: aSymlinkedApprovalsFileIsNotTrusted and setupRefusesASettingsLinkThatLeadsNowhereAndWritesNothing now run on Windows when the account can create symbolic links (probe at start); aCiRunnerCanCreateSymbolicLinks fails on CI if it cannot. UNTESTED on Windows until CI. The other symlink tests (also mode-dependent) stay skipped.

Round 29 (merged with Claude's patch; skip count after this round is unconfirmed, expected 27 plus 2 new twins, confirm from CI): ownerAndModeCheck no longer skipped on Windows; launchd plist test removed (replaced by a task-XML twin). Opt-in ACL file facts on Windows (PlatformFS.aclFacts task-local or CADENCE_ACL_FACTS=1; off by default because it starts icacls per file). Twins windowsApprovalsInAFileEveryoneCanWriteAreNotTrusted and windowsAConfigEveryoneCanReadTurnsCollectorsOff added; the POSIX mode tests stay skipped. UNTESTED on Windows until CI. Job-file twin and a default-on switch are not done.

CI-confirmed on run 47519476977 (4fcc077): 980 + 110 tests passed, 27 tests skipped (counted from the log's skipped lines). The Windows twin windowsACommandThatIgnoresInterruptsIsKilled is added after that run: UNTESTED until CI; the POSIX aCommandThatIgnoresSIGTERMIsKilled stays skipped.
