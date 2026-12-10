---
title: Troubleshooting
layout: default
nav_order: 10
---

<!-- prettier-ignore-start -->
# Troubleshooting
{: .no_toc }
<!-- prettier-ignore-end -->

<!-- prettier-ignore -->
1. TOC
{:toc}

## Windows will not run the file

SmartScreen says "Windows protected your PC". Choose **More info**, then **Run anyway**.
The files are unsigned. Check the SHA256 hashes first.

## No tray icon

Click the `^` arrow in the tray. Check Task Manager for `CadenceApp.exe`. Confirm
`cadence.exe` sits in the same folder.

## The panel says "The store cannot be read."

The database cannot be opened. Use the buttons: Show the store folder, Show the damaged
file, Copy "cadence doctor". Restore a backup from Settings, Data. Nothing on the card
writes to the store.

## The state is not what I expected

Run `.\cadence.exe mark --json`. Compare `items`, `planned`, `resolved`,
`counted_workdays`, `usual_low` and `usual_high` with the rules in
[The 24 mark states](mark-states). Common causes: fewer than 10 counted workdays
(`learning`), an earlier workday still unsealed, a day off, or the time of day.

## Entries show on the wrong day

The Cadence day rolls over at 04:00. Between midnight and 04:00 you are still in
yesterday. Read `day.date` from `cadence today --json`.

## A shortcut does nothing

Another program may own it. Close tools that register global hotkeys and restart the app.

## The app and CLI disagree

They should not: the app only reads through `cadence.exe`. Check that the app is
using the store you think it is (`CADENCE_HOME` is read when the app starts).

## Report a bug

Open an issue at <https://github.com/lakshanir8/Cadence-win/issues> with the test
number, the exact text on screen, `cadence mark --json` output and the build hash.
