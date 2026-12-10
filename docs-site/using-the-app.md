---
title: Using the app
layout: default
nav_order: 3
---

<!-- prettier-ignore-start -->
# Using the app
{: .no_toc }
<!-- prettier-ignore-end -->

<p class="fs-6 fw-300">
The tray icon, the panel, the shortcuts, and the daily rhythm.
</p>

<!-- prettier-ignore -->
1. TOC
{:toc}

## The tray icon

Cadence lives in the notification area. The icon is a small mark that follows the
state of your day. There are 24 looks; see [The 24 mark states](mark-states).

- **Left click**: opens the panel, a small window near the icon.
- **Right click**: opens the menu.

## The tray menu

| Item | What it does |
|---|---|
| Open panel | Same as left click. |
| Log something (Ctrl+Alt+L) | Opens the floating capture bar. |
| Open Cadence | Opens the full window. |
| Insights | Opens the insights view built from `cadence summary`. |
| Recap | Opens the recap hub (week figures, one on one frames). |
| Pause or resume capture | Writes or removes the pause file, so collectors skip. The tray mark shows "paused". |
| Not working today | Marks today as a day off. |
| Settings | Opens settings (sound level, data, and more). |
| Plan the day | Opens the plan sheet. |
| Wrap up the day | Opens the wrap-up sheet, which carries open tasks forward and seals the day. |
| Start at login | A check box. Registers the app to start when you sign in. Off by default. |

## Keyboard shortcuts

These follow the Mac original.

| Keys | Action |
|---|---|
| Ctrl+Alt+L | Open the capture bar to log a line. |
| Ctrl+Alt+N | Open the capture bar as a note. |
| Ctrl+Alt+D | Toggle discreet mode. |

If another program already owns a shortcut, Windows will not register it. The app
writes a note at startup saying whether each shortcut registered.

## Logging a line

Type a plain sentence in the capture bar. Cadence reads it into a kind, a title and
chips (for example a ticket id). To see how a line is read without saving it, run:

```powershell
.\cadence.exe parse "fixed login bug ACME-142"
```

To record one from the command line:

```powershell
.\cadence.exe log "fixed login bug ACME-142" --kind work.done --json
```

## The daily rhythm

1. **Morning.** Plan the day (`Plan the day`, or `cadence plan add "title"`). Carried
   tasks from the last workday show before you plan.
2. **During the day.** Log lines as things happen. Collectors add proposals to the
   **Inbox**; accept or dismiss each one.
3. **Evening.** At the wrap-up reminder (17:30 by default) wrap up. Open tasks move
   to the next workday and the day is sealed. Entries added after the seal show as
   "edited after wrap-up" and never change sealed numbers.
4. **Anytime.** Insights and Recap show the week. `cadence export proof` writes a
   proof file for a date range; `cadence verify` checks it.

## When the store cannot be read

If the database is damaged, the panel shows **The store cannot be read.** and these
buttons: Show the store folder, Show the damaged file, Copy "cadence doctor",
Update steps, Restore a backup, Try again, Quit Cadence. Nothing on that card writes
to the store. See [the failure surface test](testing/end-to-end#test-9-the-store-cannot-be-read).

## Presence

Presence (when you were at the machine) comes from the Windows System event log, not
from keystrokes or screenshots. Backfill past days with
`cadence presence backfill --since YYYY-MM-DD` (add `--dry-run` to preview).
