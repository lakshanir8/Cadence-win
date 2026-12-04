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

## Build of `port/core` (32279443): FAIL, in progress

- Run 47412931217: `swift build` stops in swift-crypto (`CCryptoBoringSSL`): `STL1000: Unexpected compiler version, expected Clang 22 or newer`. The runner has Visual Studio 18 with MSVC 14.52 and Swift 6.4.3's clang is older.
- Workaround in the workflow: `-Xcc -D_ALLOW_COMPILER_AND_STL_VERSION_MISMATCH`.
- Run 47413900302 with the workaround: swift-crypto compiles; `CadenceCore` fails with real source errors:
  - `Integration/ClaudeCodeIntegration.swift` lines 279 (twice) and 307: `cannot find type 'mode_t' in scope`
  - `Support/PlatformFS.swift:122`: `|` cannot be applied to `UInt32` and `Int32`
- `cadence` CLI build and `swift test`: not reached, no result.

Newer builds are listed in `WORKLOG.md` and appended below.
