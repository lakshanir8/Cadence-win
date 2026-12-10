---
title: Getting Started
layout: default
nav_order: 2
---

<!-- prettier-ignore-start -->
# Getting Started
{: .no_toc }
<!-- prettier-ignore-end -->

<p class="fs-6 fw-300">
Install Cadence for Windows from a CI build, start it on a safe test store, and
check that it works.
</p>

<!-- prettier-ignore -->
1. TOC
{:toc}

## Requirements

- Windows 10 version 1809 or later, 64-bit. Windows 11 is recommended.
- WebView2 runtime. It ships with Windows 10 and 11.
- GitHub CLI (`gh`) with your own login, only if you want the GitHub collector.
- No admin rights for normal use. No paid tools. No account beyond your own.

## Get the build

There is no release yet. Builds, including an unsigned `cadence-setup.exe`, come from GitHub Actions.

1. Open the latest green run of `core-app-ci` on branch `ws/win-app` at
   <https://github.com/lakshanir8/Cadence-win/actions>.
2. Under **Artifacts**, download `cadence-app-windows-<commit>`. You need to be signed in to GitHub.
3. Unzip it into a folder you control, for example `C:\Cadence`. You get
   `CadenceApp.exe`, `cadence.exe` and `SHA256.txt`.

> A run before commit 848040e produced a wrong artifact (the shell was overwritten
> by the CLI because of a file name clash). Use run 47976589133 or later.
{: .alternative }

### Check the files

```powershell
cd C:\Cadence
Get-FileHash CadenceApp.exe, cadence.exe -Algorithm SHA256 | Format-Table Hash, Path
```

The hashes must match `SHA256.txt` in the zip. For run 47976589133 they are:

```text
CadenceApp.exe  1A575762D34A55251B1FB8921B1B7524FCD3CDDDF34F4BB59D928D4C5340EECD
cadence.exe     A6CC61C56163B326AF381FFD65FAB1F658E8C76C848583FBAD69A193DCF63E4F
```

### SmartScreen

The files are not code signed, so Windows may say "Windows protected your PC".
Choose **More info**, then **Run anyway**. This is expected until signing exists.

## First run on a throwaway store

Cadence keeps its data in the folder named by `CADENCE_HOME`. Point it at a test
folder first so your real data is untouched:

```powershell
$env:CADENCE_HOME = "C:\Cadence\store-demo"
New-Item -ItemType Directory -Force $env:CADENCE_HOME | Out-Null
.\cadence.exe demo seed
.\cadence.exe mark --json
.\CadenceApp.exe
```

- `demo seed` fills an empty store with synthetic ACME data.
- `mark --json` prints which of the [24 mark states](mark-states) applies now.
- `CadenceApp.exe` starts the tray app. The variable lasts only for that PowerShell window.

Find the tray icon (click the `^` arrow if hidden). Left click opens the panel.
Right click opens the menu.

## Use your real store

Open a new PowerShell window (so `CADENCE_HOME` is not set) and run
`.\cadence.exe config path` to see where the default store and `config.json` live.
Then start `CadenceApp.exe`. Turn on **Start at login** from the tray menu only
if you want it; it is off by default.

## Next steps

- Learn the shortcuts and tray menu: [Using the app](using-the-app).
- Confirm everything works on your machine: [End-to-end testing](testing/end-to-end).
