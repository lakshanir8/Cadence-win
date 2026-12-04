# Repository structure

Status marks:

- **[main]** exists on `main` now.
- **[port/core]** exists on the branch `port/core`, not on main. Taken from upstream Cadence and edited for Windows where noted.
- **[planned]** does not exist yet. Folder names marked "proposed" are working names and can change.

Nothing here has run on Windows yet. See `PORTING.md` for measured results.

## Tree

```
Cadence-win/
  README.md                      [main]   what this is, status, promises, not-parity list
  LICENSE                        [main]   Apache-2.0, unchanged from upstream
  NOTICE                         [main]   upstream credit and third-party notices
  docs/
    ARCHITECTURE.md              [main]   upstream shape, 3-process Windows design, parity count
    PORTING.md                   [main]   measured porting log, newest first
    REPO-STRUCTURE.md            [main]   this file
    SPEC.md, PLAN.md, COLLECTORS.md, MCP.md,
    PRIVACY.md, PROOF-FORMAT.md, SPIKES.md,
    decisions/                   [port/core]  upstream docs (snapshots/ left out, 105 MB of macOS screenshots), to be reviewed for macOS-only wording before they are published
  Package.swift                  [port/core]  Swift package; SQLite and a glibc shim added; macOS UI targets removed
  Sources/
    CadenceCore/                 [port/core]  day rules, model, journal, proof, store, collectors (from upstream)
      Support/PlatformFS.swift   [port/core]  new: file operations split into POSIX and Windows branches
      Support/AppIdentity.swift  [port/core]  new: the one place the app name lives
      Support/SystemProcessRunner+Posix.swift    [port/core]  upstream runner, moved
      Support/SystemProcessRunner+Windows.swift  [port/core]  new, not compiled yet
    CadenceIngest/               [port/core]  envelope ingest (from upstream)
    CadenceMCP/                  [port/core]  MCP server over stdio (from upstream)
    cadence/                     [port/core]  command line tool (from upstream)
    CSQLite/                     [port/core]  new: vendored public-domain SQLite amalgamation
    CCadenceShim/                [port/core]  new: tiny C shim for one glibc function, Linux only
    windows-ui/                  [planned, proposed]  panel and window, native toolkit without WebView2
    windows-shell/               [planned, proposed]  tray icon, hotkeys, startup entry, toasts, sounds
    windows-helper/              [planned, proposed]  runs gh and reads Claude Code transcripts; the only part with network
  Tests/
    CadenceCoreTests/, CadenceIngestTests/,
    CadenceMCPTests/, CadenceCLITests/,
    Vectors/                     [port/core]  upstream tests and shared test vectors
  tools/                         [port/core]  upstream helper scripts (several are bash and macOS specific, to be reviewed)
  scripts/                       [port/core]  upstream install scripts (macOS), to be replaced with Windows ones
  integrations/claude-code/      [port/core]  upstream Claude Code hook files; Windows paths still to be handled
  examples/                      [port/core]  upstream example config and collectors, synthetic data only
  .github/workflows/             [planned]  a Windows CI job (upstream has none)
  proofs/                        [planned, proposed]  the AppContainer no-network test and the Windows build test
  installer/                     [planned, proposed]  MSIX or Inno Setup packaging, free tools only
```

## Folder purposes

| Folder | Purpose |
|---|---|
| `Sources/CadenceCore` | All logic that does not draw anything: days, streaks, parsing, journal, hashing, proof export and verify, SQLite store, collectors, config. |
| `Sources/CadenceIngest`, `CadenceMCP`, `cadence` | Envelope ingest, the stdio MCP server and the command line, as upstream. |
| `Sources/CSQLite` | SQLite compiled in, so Windows needs no system library. |
| `Sources/CCadenceShim` | One C function for Linux builds. Not used on Windows. |
| `windows-ui` | The container app screens. Replaces upstream CadenceUI (123 files) and CadenceApp (16 files). |
| `windows-shell` | Things a container cannot do: tray icon, global hotkeys, startup, toasts. |
| `windows-helper` | The only process with network access, and only through `gh`. |
| `Tests` | Upstream tests. On Linux before the `PlatformFS` change, 1,166 tests ran and 1 failed because it reads a macOS file that the port removed (see `PORTING.md`). |
| `proofs` | The four proofs from the test plan in `ARCHITECTURE.md`. |
| `installer` | Packaging and signing steps, free options only. |

## What this file does not claim

The planned folders are a design, not code. No Windows build, AppContainer test, UI or installer exists.
