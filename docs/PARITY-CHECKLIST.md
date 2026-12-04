# Parity checklist

Item count, not effort. Verified means a run was read, with its id. Updated 5 December 2026, 3:20 AM IST.

Formula: verified / total = 7 / 16 = 43.75%. Items are unequal in size; items 6 and 11 to 16 are much larger than the rest.

| # | Item | State | Evidence |
|---|---|---|---|
| 1 | Linux core and CLI build | VERIFIED | local run, no CI id |
| 2 | Linux tests all pass | NOT VERIFIED | 1,166 ran, 1 failed (removed macOS file); not re-run |
| 3 | Swift toolchain installs on Windows CI | VERIFIED | run 47418397095 and others |
| 4 | CadenceCore builds on Windows | VERIFIED | run 47418397095 (2f5d661), run 47426508948 (d739761) |
| 5 | `cadence` CLI builds on Windows | VERIFIED | run 47426508948, port/cli d739761: Build CadenceCore and Build cadence CLI steps passed |
| 6 | Tests pass on Windows | NOT VERIFIED | same run: 107 + 1 pass, 949-test run 218 issues (101 functions), CLI tests crash |
| 7 | Rust shell builds on Windows | VERIFIED | shell-helper run 47412193978 |
| 8 | Rust helper builds on Windows | VERIFIED | same run |
| 9 | Shell and helper wired to the app | NOT VERIFIED | not written |
| 10 | Windows UI (egui) builds and tests | VERIFIED | windows-ui-ci run 47419911599 |
| 11 | UI runs inside an AppContainer | NOT VERIFIED | no run |
| 12 | AppContainer no-network proof read and agreed | NOT VERIFIED | proof job passes; see ws/ci-proofs proofs/RESULTS.md; not yet applied to the Cadence app |
| 13 | Windows doctor, presence, Claude hook paths | NOT VERIFIED | not written |
| 14 | Task Scheduler startup | NOT VERIFIED | not written |
| 15 | Packaging, free signing route | NOT VERIFIED | not started |
| 16 | Full app runs end to end on Windows | NOT VERIFIED | not started |

Blocked on tests (item 6): see the open issues labelled `tests` for each failure cluster.
