---
title: Building from source
layout: default
nav_order: 7
has_children: true
---

<!-- prettier-ignore-start -->
# Building from source
{: .no_toc }
<!-- prettier-ignore-end -->

<!-- prettier-ignore -->
1. TOC
{:toc}

Everything here is free and open source. The repository is a monorepo: the Swift
core and CLI, the web UI, and the Rust shell.

## Repository layout

| Folder | What is in it |
|---|---|
| `Sources/` | CadenceCore, CadenceIngest, CadenceMCP and the `cadence` CLI (Swift). |
| `Tests/` | Swift tests. |
| `web/` | The web UI (TypeScript, built with `npm`). |
| `windows-shell/` | The Windows shell (Rust: wry, tao, tray-icon, global-hotkey). |
| `windows-ui/` | Earlier UI spike and its notes. |
| `docs/` | Design and proof documents: SPEC, ARCHITECTURE, PRIVACY, parity tables. |
| `docs-site/` | This documentation site. |
| `integrations/`, `packaging/`, `scripts/` | Claude Code integration, Windows packaging, helper scripts. |

## Prerequisites

- Swift 6.2 or later for Windows, with the Visual Studio build tools.
- Node 22 and npm.
- Rust (stable) with the MSVC toolchain.
- WebView2 runtime.

## Build the core

```powershell
swift build -c release --product cadence --static-swift-stdlib
```

CI builds `cadence.exe` this way and runs `swift test`. The workflow retries with weaker
settings if the first build fails, and logs which one it used (`BUILD VARIANT USED`).
Run 47976589133 used `release -static-stdlib`, the first and best variant.

## Build the shell

```powershell
cd web
npm ci
npm run build
cd ..\windows-shell
cargo build --release
```

The web files are embedded in the exe. The result is `target\release\cadence-shell.exe`;
the CI artifact renames it `CadenceApp.exe`. Do not name it `Cadence.exe`: Windows
treats that as the same file name as `cadence.exe`, and one overwrites the other.

Swift cannot be compiled on the machines used for most of this work, so only CI
proves the Swift build.

## Installer

`windows-shell/installer.nsi` is an NSIS script (free) that makes `cadence-setup.exe`.
It packages `CadenceApp.exe` and `cadence.exe` together, adds Start menu and desktop
shortcuts, and writes an uninstaller. It is unsigned, so Windows SmartScreen will warn.

**Proven in CI** (core-app-ci run 48010258933, commit 4131396): NSIS builds the setup
(35,514,081 bytes), a silent install (`/S`) exits 0 with every file present, the installed
`cadence.exe --version` answers, and a silent uninstall leaves no app files behind.

**Not proven:** the interactive wizard pages (CI only runs the silent path), upgrading over an
existing install, and behaviour under SmartScreen.
