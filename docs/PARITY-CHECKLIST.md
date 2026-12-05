# Parity checklist

Item count, not effort. Verified means a run was read, with its id. Updated 5 December 2026, 9:10 AM IST.

Formula: verified / total = 9 / 16 = 56.25%. Items are unequal in size; items 6 and 11 to 16 are much larger than the rest.

| # | Item | State | Evidence |
|---|---|---|---|
| 1 | Linux core and CLI build | VERIFIED | local run, no CI id |
| 2 | Linux tests all pass | NOT VERIFIED | 1,166 ran, 1 failed (removed macOS file); not re-run |
| 3 | Swift toolchain installs on Windows CI | VERIFIED | run 47418397095 and others |
| 4 | CadenceCore builds on Windows | VERIFIED | run 47418397095 (2f5d661), run 47426508948 (d739761) |
| 5 | `cadence` CLI builds on Windows | VERIFIED | run 47464639107 (56a227f): debug and release `-static-stdlib` builds passed; cadence.exe needs only the VC++ runtime DLLs beyond Windows system DLLs. Smoke commands exit 0 (`--version`, `setup claude-code --apply`, `doctor`). |
| 6 | Tests pass on Windows | VERIFIED, WITH 33 SKIPPED | run 47464639107, port/cli 56a227f: 1,167 tests passed, 0 failing, 33 skipped. The 33 are skipped, not passing: POSIX shell, symlink, mode-bit and open-file cases, listed with reasons in `docs/WINDOWS-SKIPPED-TESTS.md` on port/cli. |
| 7 | Rust shell builds on Windows | VERIFIED | shell-helper run 47412193978 |
| 8 | Rust helper builds on Windows | VERIFIED | same run |
| 9 | Shell and helper wired to the app | NOT VERIFIED | not written |
| 10 | Windows UI (egui) builds and tests | VERIFIED | windows-ui-ci run 47419911599 |
| 11 | UI runs inside an AppContainer | NOT VERIFIED | no run |
| 12 | AppContainer no-network proof read and agreed | NOT VERIFIED | proof job passes; see ws/ci-proofs proofs/RESULTS.md; not yet applied to the Cadence app |
| 13 | Windows doctor, presence, Claude hook paths | PARTLY VERIFIED, counted as NOT VERIFIED | run 47473917673, port/cli 89dcbbf: with cadence.exe in ~/.local/bin, `setup claude-code --apply` then `doctor` reads hooks ok; doctor and Task Scheduler line work. NOT done: presence backfill has no Windows reader (needs the macOS power log), and the Git Bash call of the plain hook path printed the overview instead of the version, which is unexplained. |
| 14 | Task Scheduler startup | VERIFIED | run 47471254278, port/cli 292eaf0: `cadence setup startup-task --apply` registered a logon task, doctor read it back as ok, `schtasks /Query` showed Ready with the right command, `--remove` removed it. NOT shown: the task actually firing at a real sign-in. |
| 15 | Packaging, free signing route | NOT VERIFIED | not started |
| 16 | Full app runs end to end on Windows | NOT VERIFIED | not started |

Item 6 caveat: `doctor` on Windows does not check folder ACLs yet (it says so), and the file-permission and symlink behaviour behind the 33 skips has no Windows test. Item 2 needs a full Linux run recorded with an id.
