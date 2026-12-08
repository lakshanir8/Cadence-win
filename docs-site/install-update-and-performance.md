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

Neither app has a built-in updater. A search of the repository found no Sparkle, appcast,
update check or self-update code. The privacy documents promise "no update checks", and the
app has no network permission, so an updater would first need a design decision.

To update on Windows, run a newer `cadence-setup.exe`. Updating over an existing install has not
been tested in CI. On macOS, rebuild and run `scripts/install.sh` again.

## Performance: a known gap

The spec target for Insights and Recap is 100 ms. In CI (logic-app-ci run 48010258920, commit
4131396) they pass only with the timing gates relaxed to 2x: Insights best 192 ms against a gate of
200, Recap best 258 ms against a gate of 300. Against the 100 ms target both are **missed**.
This is a real gap and is not fixed.
