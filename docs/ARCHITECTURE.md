# Architecture

Status: design plus facts measured from the upstream source (commit b720f224, 3 November 2026). Nothing on this page has been run on Windows.

## 1. Upstream shape (measured)

Upstream Cadence is a Swift package with seven targets and 437 Swift files.

| Target | Files | Role | Platform |
|---|---|---|---|
| CadenceCore | 101 | Day rules, streaks, model, parsing, journal, hashing, proof export and verify, canonical JSON, presence engine, spool, ledger, config, SQLite store | Foundation only in 71 files; Linux-safe |
| CadenceIngest | 1 | Envelope ingest | Linux-safe |
| CadenceMCP | 7 | Local MCP server over stdio | Linux-safe |
| cadence (CLI) | 24 | Command line, hooks, collectors entry | Linux-safe |
| CadenceUI | 123 | SwiftUI views, charts, panel, sheets | macOS only |
| CadenceApp | 16 | Menu bar, panel controller, hotkeys, login item, notifications | macOS only |
| CadenceTokenSheet | 11 | Token sheet | macOS only |

This port keeps the four Linux-safe targets and replaces the three macOS-only ones.

## 2. Windows design

Three processes, so that only one of them can touch the network.

```
 +-----------------------------+      +--------------------------+
 | Container app (AppContainer)|      | Shell (outside container)|
 | no internetClient           |      | tray, hotkeys, toasts,   |
 | UI + SQLite store + proof   |<---->| startup, sounds          |
 +--------------+--------------+      | no network (firewall rule)|
                |  reads/writes        +--------------------------+
                v  one data folder
 +-----------------------------+
 | Helper (outside container)  |
 | runs gh, reads Claude Code  |
 | transcripts; only network   |
 | user; writes to the folder  |
 +-----------------------------+
```

- Container app: all screens, the plan, the log, the SQLite file and proof export. Same flow as upstream. The AppContainer security identifier gets access to one data folder only.
- Helper: the only part with network, and only through `gh`. This matches upstream, where the CLI and collectors already run outside the sandbox.
- Shell: tray icon, global hotkeys, startup entry, toasts, sounds. It lives outside the container because tray icons are documented to need a full-trust process (Microsoft discussion, 2021; not re-verified, to be tested).

## 3. What changes in the shared code

| Area | Upstream (macOS/POSIX) | Windows |
|---|---|---|
| Process runner | posix_spawn, process groups, kill, fcntl | Foundation `Process` or CreateProcess |
| Private files | O_NOFOLLOW, fchmod 0600, uid checks | NTFS ACL limited to the current user |
| Data folder | ~/Library/Application Support/Cadence | %LOCALAPPDATA% under the app folder |
| SQLite | system SQLite | vendored public-domain amalgamation (`Sources/CSQLite`) |
| Hashing | CryptoKit | swift-crypto |
| Store change signal | Darwin notifications | polling, optionally a file watcher |
| Presence | `pmset -g log` | Windows event log (sleep, wake, lock, unlock) |
| Doctor checks | launchctl, FileVault | Task Scheduler, BitLocker status |
| Clipboard | pbcopy | clip.exe |
| Scheduler | launchd agent | Task Scheduler entry |

## 4. UI

SwiftUI, AppKit and Swift Charts do not exist on Windows. The UI is rewritten with a native toolkit that does not use WebView2, because WebView2 has an open bug inside AppContainer (MicrosoftEdge/WebView2Feedback #5320). Candidates, all free: SwiftCrossUI (MIT), swift-win32 (BSD-3-Clause), egui (Apache-2.0), iced (MIT), Avalonia (MIT). The choice is made by testing inside the container. Charts are redrawn from the upstream designs, so they will be similar and not identical.

## 5. One-place app name

The display name, the data folder name, the executable name and the toast title will come from one file (`Sources/CadenceCore/Support/AppIdentity.swift`, added with the code). Renaming the app is one edit there plus the package name.

## 6. Parity count (design, not measured)

33 items: 3 reusable targets, 9 core fixes, 4 hooks and collectors, 11 app-layer items, 2 sandbox and security, 4 build and packaging. By design 32 have a free Windows route; the no-network container with tray split is unproven. Strict look parity is 31 of 33 because the SwiftUI views and charts are redrawn. Measured parity today: 0 items implemented and tested on Windows.

## 7. Distribution and signing

Free options only. Self-signed MSIX works on the owner's PC. Microsoft Store MSIX re-signs for free but is unchecked for this project. Azure Artifact Signing is not available in India and costs about $9.99 a month. SignPath Foundation needs a project that owns its code and has reputation, so it is unlikely. Public installs may show SmartScreen warnings.

## 8. Testing plan

1. Swift builds the core and CLI on a Windows runner.
2. An AppContainer process without `internetClient` fails a connection attempt.
3. The chosen UI toolkit opens a window inside the container and reads the helper folder.
4. The upstream test vectors pass on Windows.

None of these has run.
