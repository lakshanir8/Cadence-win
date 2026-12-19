---
title: Install, updates and performance
layout: default
nav_order: 10
---

# Install, updates and performance
{: .no_toc }

## Windows and macOS install compared

| | Windows | macOS |
|---|---|---|
| Install | Run `cadence-setup.exe` (NSIS). Silent install is proven in CI. | `make app`, then `scripts/install.sh`. No DMG or pkg. |
| Where it goes | The folder chosen in the installer (silent: `/D=`), with Start menu and desktop shortcuts | `~/Applications/Cadence.app` and a link at `~/.local/bin/cadence` |
| Admin rights | Not needed in the CI test | None |
| Options asked | Wizard pages exist but were not tested; silent mode asks nothing | None. No flags, no wizard |
| Uninstall | The uninstaller. Silent uninstall proven in CI | `scripts/uninstall.sh`: removes the login item, the app and the link. Your data stays |
| Repair | No repair feature | No repair feature. Re-running `install.sh` replaces the app and keeps the old one if the copy fails |
| Signing | Unsigned. SmartScreen warns | Ad-hoc signed, not notarized |

The macOS scripts were read from the repository. They were not run in this project, because
there is no macOS runner here.

## Updates

Neither app installs updates for you. Windows has an **opt-in update check**; macOS has nothing.

**Windows (new, opt-in, off by default).** In the tray menu, tick "Check for updates". Until you do,
Cadence makes no update request at all. Once on, it asks GitHub's public releases API
(`api.github.com/repos/lakshanir8/Cadence-win/releases/latest`) at most once a day. If the latest
published release is newer than your build, the tray menu gets an "Update available" item that opens
the release page in your browser, and one notification appears. Nothing is downloaded or installed.
The request carries no identifier, only a plain GET. Untick the box to turn it off. The request is
made by the system `curl.exe`, so the app's web view stays offline.

Command line twin: `CadenceApp.exe --update-check print|on|off|now`.

What is proven in CI: the version and release parsing (unit tests), that the default is off, that
`now` makes no request while off, and one check against a local feed file (newer, same, unreadable).
What is not proven: a real request to GitHub (the repository has no published release yet, and may be
private, in which case the check finds nothing), and the tray checkbox clicked by a person.

To update by hand, run a newer `cadence-setup.exe`. Updating over an existing install has not been
tested in CI.

**macOS.** No updater. A search of the repository found no Sparkle, appcast or update-check code. Rebuild
and run `scripts/install.sh` again. The Mac privacy documents still say "no update checks".

## Performance: a known gap

The spec target for Insights and Recap is 100 ms. In CI (logic-app-ci run 48010258920, commit
4131396) they pass only with the timing gates relaxed to 2x: Insights best 192 ms against a gate of
200, Recap best 258 ms against a gate of 300. Against the 100 ms target both are **missed**.
This is a real gap and is not fixed.
