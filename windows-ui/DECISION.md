# UI toolkit decision (workstream ws/ui)

Date: 5 December 2026. Status: provisional. **Nothing below has run on Windows, and nothing has run inside an AppContainer.** Every claim carries a label.

Labels: **TESTED-LINUX** = I ran it on Linux and saw the result. **CHECKED-WIN-TARGET** = it type-checks for `x86_64-pc-windows-gnu`, not linked, not run. **UNTESTED** = not run anywhere by me. **CLAIMED** = a statement from docs or memory that I did not verify.

## What the UI has to do

Today panel (plan, log, seal day) and a capture bar. It reads and writes only through the `cadence` CLI JSON output (`cadence today --json`, `log`, `plan add|done|slip|drop`, `day seal`). It runs in a no-network AppContainer. WebView2 is excluded (ARCHITECTURE.md section 4).

## Candidates

| | SwiftCrossUI | egui (eframe) | iced | Avalonia |
|---|---|---|---|---|
| Licence (CLAIMED) | MIT | MIT or Apache-2.0 | MIT | MIT |
| Language | Swift, same as core | Rust | Rust | C# / .NET |
| Built here | UNTESTED (no Swift toolchain in this workstream's box) | **TESTED-LINUX**: eframe 0.38 built, window rendered, clicks and typing worked | UNTESTED | UNTESTED (no .NET installed) |
| Type-checks for Windows | UNTESTED | **CHECKED-WIN-TARGET** | UNTESTED | UNTESTED |
| Runs on Windows | UNTESTED | UNTESTED | UNTESTED | UNTESTED |
| Runs in AppContainer | UNTESTED | UNTESTED | UNTESTED | UNTESTED |
| Needs GPU API | CLAIMED: uses Win32/WinUI-style backends, not checked | wgpu (DX12/Vulkan/GL) by default. Under Xvfb it rendered, so a software path exists on Linux; Windows AppContainer GPU access UNTESTED | wgpu by default, same question; CLAIMED has a software renderer (tiny-skia) | Skia; CLAIMED has software rendering fallback |
| Spawn `cadence` child | Swift Foundation `Process` | **TESTED-LINUX** `std::process::Command`; Windows spawn flag CREATE_NO_WINDOW is CHECKED-WIN-TARGET | would work the same as egui | .NET Process |
| Fit with repo | Same language as core, but the Windows backend maturity is unknown to me | Separate Rust crate beside the Swift package | Same | Extra .NET runtime to ship |

## What I actually tested (egui only)

1. `cargo test` in `windows-ui/`: 4 integration tests drive the UI's CLI client against a mock `cadence` (`mock/cadence-mock.py`): plan add, log, done, slip, seal, error exit code 4, missing binary, quotes and unicode in titles, text starting with a dash. All passed on Linux. The mock copies the JSON shape from upstream `DayRendering.swift` and `PlanTask.swift`; it is not the real CLI.
2. The GUI was started under Xvfb with the mock as `CADENCE_CLI`. Clicking Done changed the task to done in the mock store; typing in the capture bar and pressing Enter added an entry; the Seal day button shows a confirmation row. Screenshot: `proof-linux-xvfb-capture.png`.
3. `cargo check --target x86_64-pc-windows-gnu` passes for the whole crate including `eframe`.

## Added 5 December 2026, second pass (what ran)

- **Windows runner (GitHub windows-latest, run 47413734430 and 47415251323): `cargo test` and `cargo build --release` of the egui crate succeeded.** The crate compiles and links with MSVC. Not the same as running it.
- **iced spike**: built for Windows on the runner (release, 4m27s). Built and ran on Linux under Xvfb (window opened, wrote SMOKE-OK). Not run on Windows or in an AppContainer.
- **Avalonia spike**: first Windows publish FAILED (missing `System`/implicit usings in my code, my bug). Fix pushed, result not yet seen. Not run anywhere.
- **egui under Xvfb on Linux with `--smoke`**: window opened, 31 frames, adapter was llvmpipe (software Vulkan), `cadence today` read from the mock.
- **AppContainer window test (run 47416955585, commit 20b0708, windows-latest): ran.** Each toolkit opened a window and wrote SMOKE-OK inside an AppContainer with no capabilities, and also as a normal process:
  - egui: default backend PASS in the container (31 frames). Adapter reported: "Microsoft Basic Render Driver", Dx12, device type Cpu. `WGPU_BACKEND=dx12` PASS. `vulkan` and `gl` FAIL (no surface or no adapter), in the normal process too, so that is the runner, not the container.
  - iced: default, dx12, vulkan, gl all PASS in the container (window opened, exit via timer).
  - Avalonia (self-contained win-x64 publish): default, dx12, vulkan, gl all PASS in the container.
  - **Caveat: the runner has no physical GPU.** egui ran on Microsoft's software renderer (WARP). So this shows windows open in an AppContainer and that the DX12 software path works. It does not show that a real GPU driver is usable from an AppContainer on a user's PC. iced and Avalonia adapter names were not recorded.
  - **Bug found by the test (egui UI, fixed in code, not yet re-verified on Windows):** inside the container, starting the CLI child failed with "failed to open NUL device for child stdin: Access is denied (os error 5)". Cause: `Stdio::null()`. The code now uses `Stdio::piped()`. **Re-run (run 47419911599, commit 4f04058, windows-latest) confirmed the fix:** inside the AppContainer the UI now starts the child (`cmd.exe` as a stand-in for the CLI) and reports "bad JSON from cadence", i.e. the process ran and returned non-JSON, as expected for a stand-in. The egui, iced and Avalonia window tests passed again. A real `cadence.exe` has still not been run in the container.
  - Not tested: the container reading a real data folder through a real `cadence.exe`.
- JSON field names: the port/core code for the day view, plan task, entry and day JSON is identical to upstream, which is what the UI parses. Not run against a built `cadence` binary.

## Not tested, and why it matters

- Whether egui's wgpu or glow backend can create a device inside an AppContainer. This is the deciding risk for every candidate that uses a GPU API. The test: run the built `cadence-ui.exe` under an AppContainer token (for example through a small launcher using `CreateProcess` with `PROC_THREAD_ATTRIBUTE_SECURITY_CAPABILITIES`) and see whether a window opens. It needs a Windows machine or a Windows CI runner. It has not been done.
- Whether the real `cadence.exe` produces the JSON the UI parses.
- Whether the container may start `cadence.exe` at all (it needs execute rights on that file and read/write on the data folder only).

## Decision (provisional)

Build the first panel with **egui** (provisional; iced and Avalonia passed the same window test, so the choice rests on the points below, not on AppContainer results), it has a small dependency set for one window, and it keeps the UI as a plain client of the CLI. This is a choice made on what I could run, not a finding that egui is best in an AppContainer. If the AppContainer test fails on the GPU path, the next steps in order are: try egui's glow (OpenGL) backend, then a software renderer; then re-run the same test for iced and Avalonia. SwiftCrossUI stays a candidate if a Swift Windows UI proves stable, but I have not tested it.

## Reproduce

```
cd windows-ui
cargo test
cargo build
CADENCE_CLI=/path/to/cadence ./target/debug/cadence-ui     # real CLI
cargo check --target x86_64-pc-windows-gnu
```
