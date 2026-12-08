---
title: End-to-end testing
layout: default
parent: Testing
nav_order: 2
---

<!-- prettier-ignore-start -->
# End-to-end testing, A to Z
{: .no_toc }
<!-- prettier-ignore-end -->

<p class="fs-6 fw-300">
Every journey from install to cleanup, with steps and expected results. Written
for someone who has never seen the app.
</p>

<!-- prettier-ignore -->
1. TOC
{:toc}

## How to use this page

- Do the tests in order the first time. Tests 0 and 1 are needed by everything else.
- Each test has **Goal**, **Steps**, **Expected** and **If it fails**. "Expected" is what the code and CI say should happen. Where CI has not run a test, it says so.
- All command tests use a throwaway store, so your real data is safe.
- A difference from "Expected" is a finding. Note the test number, the exact text on screen, and the output of `.\cadence.exe mark --json`.

Words you need:

- **Tray**: the icons at the bottom right of the screen. Click `^` if Cadence is hidden.
- **PowerShell**: press the Windows key, type `PowerShell`, press Enter.
- **Store**: the folder where Cadence keeps its data, chosen by `CADENCE_HOME`.
- **Cadence day**: the day rolls over at 04:00, not midnight. Between midnight and 04:00 you are still in yesterday's Cadence day.

## Test 0: Prepare

**Goal.** Get the files and a helper that makes a clean store each time.

**Steps.**

1. Follow [Getting started](../getting-started): download the artifact, unzip to `C:\Cadence`, check the hashes.
2. In PowerShell, paste this helper. It makes a fresh store folder and points Cadence at it:

```powershell
cd C:\Cadence
function New-Store($name) {
  $p = "C:\Cadence\stores\$name"
  Remove-Item -Recurse -Force $p -ErrorAction SilentlyContinue
  New-Item -ItemType Directory -Force $p | Out-Null
  $env:CADENCE_HOME = $p
  Write-Host "CADENCE_HOME = $p"
}
```

**Expected.** Typing `New-Store a` prints `CADENCE_HOME = C:\Cadence\stores\a`.

**If it fails.** If PowerShell refuses to run scripts, you only pasted lines, so this should not apply. If `cd` fails, the folder name is wrong.

Keep the same PowerShell window open for the whole page. Closing it forgets `CADENCE_HOME`.

## Test 1: The files are the tested files

**Goal.** Make sure you run what CI tested.

**Steps.**

```powershell
Get-FileHash .\CadenceApp.exe, .\cadence.exe -Algorithm SHA256 | Format-Table Hash, Path
.\cadence.exe --version
```

**Expected.** Both hashes match `SHA256.txt` from the zip. `--version` prints a version without an error. CI checks `--version` in the step "Put cadence.exe beside the shell".

**If it fails.** Hash mismatch: stop and get the artifact again. Windows blocks the file: choose More info, then Run anyway.

## Test 2: Core smoke

**Goal.** The core starts, seeds demo data and reads it back.

**Steps.**

```powershell
New-Store smoke
.\cadence.exe demo seed
.\cadence.exe today --json
.\cadence.exe doctor
```

**Expected.** `demo seed` ends without an error. `today --json` prints JSON with a `day.date`. `doctor` reports on the store, the chain, the config and file modes. CI proves `demo seed` and `today --json` (step "Put cadence.exe beside the shell").

**If it fails.** Copy the error text. A store error here means the exe cannot write to the folder you chose.

## Test 3: Log a line and find it

**Goal.** A line you log is stored and searchable.

**Steps.**

```powershell
New-Store log
.\cadence.exe parse "fixed login bug ACME-142"
.\cadence.exe log "fixed login bug ACME-142" --kind work.done --json
.\cadence.exe query --search "login bug" --json
```

**Expected.** `parse` shows how the line is read (kind, title, chips) and saves nothing. `log` records it. `query` returns that entry.

**If it fails.** If `query` returns nothing, run `.\cadence.exe today --json` and look for the entry there. The Cadence day may differ from the date on your clock after midnight.

Proven by CI through the page and the CLI (real-store click-through).

## Test 4: Plan a task and finish it

**Goal.** Plan commands change the store the way the UI shows.

**Steps.**

```powershell
New-Store plan
.\cadence.exe plan add "write the report" --json
.\cadence.exe plan list
.\cadence.exe mark --json
```

Note the task id printed by `plan add` or `plan list`, then see the options for finishing it:

```powershell
.\cadence.exe plan done --help
.\cadence.exe plan edit --help
.\cadence.exe plan move --help
```

Use the id as the help text shows to mark it done, then run `mark --json` again.

**Expected.** `plan list` shows the task. `mark --json` shows `planned` of 1 and a state such as `learning` (a new store has no counted workdays; on a weekend it says `weekend`). After `plan done`, `resolved` goes up. `plan edit` and `plan move` are proven by CI run 47638388966.

**If it fails.** If a command asks for an id and you have none, run `plan list` first.

## Test 5: Wrap up, then add a late entry

**Goal.** A sealed day stays sealed; late entries are flagged.

**Steps.**

```powershell
New-Store seal
.\cadence.exe plan add "seal probe" --json
.\cadence.exe day seal --json
.\cadence.exe mark --json
.\cadence.exe log "late entry after the wrap-up" --json
.\cadence.exe mark --json
```

**Expected.** First `mark`: state `sealed`. Second `mark`: state `edited_after_wrap_up`. Proven by CI (mark scenarios, run 47966079107).

**If it fails.** If `seal` complains, run `.\cadence.exe day show` to see the day it targets.

## Test 6: Days off

**Goal.** Leave, holiday and sick days show up as their own states.

**Steps.** Run each in a fresh store. First read the Cadence day:

```powershell
New-Store off
$d = (.\cadence.exe today --json | ConvertFrom-Json).day.date
.\cadence.exe day leave $d --json
.\cadence.exe mark --json

New-Store off2
$d = (.\cadence.exe today --json | ConvertFrom-Json).day.date
.\cadence.exe day holiday $d --json
.\cadence.exe mark --json

New-Store off3
$d = (.\cadence.exe today --json | ConvertFrom-Json).day.date
.\cadence.exe day leave $d --unplanned --label sick --json
.\cadence.exe mark --json
```

**Expected.** States `leave`, `holiday`, and `sick` (CI accepts `leave` for the sick case). Proven by CI.

**If it fails.** If you get a different day-off state, send the date and its weekday along with the `mark --json` output.

## Test 7: Pause capture

**Goal.** Pausing shows the paused state.

**Steps (file method, as CI does).**

```powershell
New-Store pause
.\cadence.exe plan add "pause probe" --json
New-Item -ItemType Directory -Force "$env:CADENCE_HOME\state" | Out-Null
$until = (Get-Date).ToUniversalTime().AddHours(2).ToString("yyyy-MM-dd'T'HH:mm:ss'Z'")
Set-Content "$env:CADENCE_HOME\state\capture-paused.json" ('{"until":"' + $until + '"}') -Encoding ascii -NoNewline
.\cadence.exe mark --json
```

**Expected.** State `paused`. Proven by CI.

**Steps (app method).** Start the app on this store (Test 10), right click the tray icon, choose **Pause or resume capture**.

**Expected (app method).** The tray mark changes to the paused look; choosing it again resumes. Not covered by CI, so this is new evidence.

## Test 8: First run and learning

**Goal.** A store with nothing is "first run"; a new store with a plan is "learning".

**Steps.**

```powershell
New-Store first
.\cadence.exe mark --json

New-Store learn
.\cadence.exe plan add "learning probe" --json
.\cadence.exe mark --json
```

**Expected.** `first_run`, then `learning` (or `weekend` on a weekend). Proven by CI.

## Test 9: The store cannot be read

**Goal.** A damaged store gives a clear card with safe actions (SPEC 4.6).

**Steps.**

1. Quit Cadence if it is running.
2. Make a damaged store and start the app:

```powershell
New-Store damaged
[IO.File]::WriteAllBytes("$env:CADENCE_HOME\cadence.db", [byte[]](1..200 | % { $_ % 251 }))
.\cadence.exe mark --json
.\CadenceApp.exe
```

3. Wait five seconds, then left click the tray icon.

**Expected.**

| Step | Result |
|---|---|
| `mark --json` | state `store_problem` |
| Panel | Headline **The store cannot be read.** and the line "Your log is not lost; Cadence cannot open it. Nothing below writes to the store." |
| Buttons | Show the store folder, Show the damaged file, Copy "cadence doctor", Update steps, Restore a backup, Try again, Quit Cadence |
| Click Copy "cadence doctor" | A message "cadence doctor is copied." appears |
| Paste in Notepad (Ctrl+V) | The doctor command text. **Not checked by CI** |
| Click OK | The message closes |
| Click Show the store folder | Explorer opens the store folder. **The folder opening is not checked by CI** |
| Show the damaged file | Explorer opens with `cadence.db` selected. Not checked by CI |
| Try again | The same card returns (the file is still damaged) |
| Restore a backup | Settings opens at Data |
| Quit Cadence | The app exits |

> CI run 47966079107 proved the first six rows' controls: card shown, buttons listed,
> doctor button clicked, explain shown, explain dismissed, show folder clicked (6 of 6).
{: .proven }

**If it fails.** If the panel shows normal content, the file was not damaged: check that `cadence.db` in the store folder is 200 bytes.

## Test 10: Tray icon, panel and menu

**Goal.** The tray icon exists and the menu works.

**Steps.**

```powershell
New-Store app
.\cadence.exe demo seed
.\CadenceApp.exe
```

1. Find the Cadence icon in the tray. 2. Left click it. 3. Right click it and read the menu.

**Expected.** No big window opens at start. Left click opens a small panel near the icon. Right click shows: Open panel, Log something (Ctrl+Alt+L), Open Cadence, Insights, Recap, Pause or resume capture, Not working today, Settings, Plan the day, Wrap up the day, Start at login. CI proves the tray, the panel click path and 24 of 24 mark images; reading the menu by eye is new evidence.

**If it fails.** No icon: check hidden icons (`^`). Nothing at all: check Task Manager for `CadenceApp.exe` and that `cadence.exe` is in the same folder.

## Test 11: Keyboard shortcuts

**Goal.** The three global shortcuts work.

**Steps.** With the app running: press **Ctrl+Alt+L**; close the bar; press **Ctrl+Alt+N**; close it; press **Ctrl+Alt+D** twice.

**Expected.** Ctrl+Alt+L opens the capture bar. Ctrl+Alt+N opens it as a note. Ctrl+Alt+D switches the tray mark to discreet mode, and the second press switches it back. CI proves the registration line only, not a person pressing keys.

**If it fails.** Another program may own the shortcut. Close other tools that use global hotkeys and restart the app.

## Test 12: Log from the capture bar, check the store

**Goal.** What you type in the UI ends up in the store (UI to core and back).

**Steps.**

1. Press Ctrl+Alt+L. Type `capture bar probe ACME-7` and press Enter.
2. In PowerShell: `.\cadence.exe query --search "capture bar probe" --json`

**Expected.** The query returns the entry. Proven in CI by the click-through test that makes an entry in the page and finds it in SQLite.

## Test 13: Plan sheet and wrap-up sheet

**Goal.** The two sheets work from the tray menu.

**Steps.** Right click the tray icon. Choose **Plan the day**, add a task, close. Choose **Wrap up the day** and finish it. Then run `.\cadence.exe mark --json`.

**Expected.** The task appears in `plan list`. After wrapping up, `mark` says `sealed`. CI proves the plan and wrap-up sheet window (run 47894487931); doing it by hand adds the tray route.

## Test 14: Inbox

**Goal.** Proposals can be accepted or dismissed.

**Steps.** In the demo store run `.\cadence.exe inbox list`. Open the app window (Open Cadence), find the Inbox, accept one proposal and dismiss another. Run `inbox list` again.

**Expected.** The accepted one becomes a log entry. The dismissed one no longer appears in `inbox list`. Proven by CI through the page; the CLI is the ground truth.

## Test 15: Insights and Recap

**Goal.** The numbers on screen match the CLI.

**Steps.** In the demo store open Insights and Recap from the tray menu. Run `.\cadence.exe summary` and compare the week figure.

**Expected.** The Recap week figure matches the CLI figure. Proven by CI (`recap_week_figure_matches_cli`).

## Test 16: Export a proof file and verify it

**Goal.** A proof file checks out.

**Steps.**

```powershell
$from = (Get-Date).AddDays(-14).ToString("yyyy-MM-dd")
$to = (Get-Date).ToString("yyyy-MM-dd")
.\cadence.exe export proof --from $from --to $to -o .\proof.json
.\cadence.exe verify .\proof.json --json
```

**Expected.** `verify` prints `{passed, fails, warns}` with no fails. Proof export and verify passed in CI run 47665257372.

**If it fails.** If export complains about an empty range, use the demo store from Test 2.

## Test 17: Backup, list and rebuild

**Goal.** Backups can be made and checked, and projections can be rebuilt.

**Steps.**

```powershell
.\cadence.exe backup
.\cadence.exe backup list --verify
.\cadence.exe rebuild
.\cadence.exe today --json
```

**Expected.** A backup is created; `list --verify` shows it and exits 0 (exit 2 would mean a damaged backup). `rebuild` finishes and `today` reads the same data. Not specifically proven by a named CI step.

## Test 18: Settings

**Goal.** Reading and changing one setting works.

**Steps.**

```powershell
.\cadence.exe config path
.\cadence.exe config get tickets.titleWindow
```

Then open **Settings** from the tray menu and change the sound level.

**Expected.** `config path` prints a path to `config.json`. `config get` prints the value. The sound level change saves (CI proves it through the page).

## Test 19: Secrets in Credential Manager

**Goal.** A secret can be saved, read, replaced and deleted.

**Steps.**

```powershell
"probe-value-1" | .\cadence.exe secret set collectors/usage-token
.\cadence.exe secret get collectors/usage-token
"probe-value-2" | .\cadence.exe secret set collectors/usage-token
.\cadence.exe secret get collectors/usage-token
.\cadence.exe secret delete collectors/usage-token
```

**Expected.** The first `get` prints `probe-value-1`, the second `probe-value-2`, and after `delete` a `get` fails. Optionally open **Credential Manager** from the Start menu and look under Windows Credentials. Proven by CI run 47941294028 (`SecretStoreTests`). The exact `get` output format has not been shown here.

## Test 20: Start at login and the startup task

**Goal.** Autostart is off by default and can be turned on and off.

**Steps.**

1. Right click the tray icon. The **Start at login** box should be unticked.
2. Tick it. Run `reg query HKCU\Software\Microsoft\Windows\CurrentVersion\Run`.
3. Untick it and query again.
4. Preview the collector task: `.\cadence.exe setup startup-task --print`

**Expected.** A `Cadence` value appears in the Run key when ticked and disappears when unticked. `--print` shows the Task Scheduler task and changes nothing. CI proves the first run setup path (`first_run_startup_task_ok`); the tray box by hand is new evidence.

**If it fails.** Do not use `--apply` until `--print` looks right. `--remove` undoes it.

## Test 21: Presence from the event log

**Goal.** Presence can be read from the Windows System event log.

**Steps.** `.\cadence.exe presence backfill --since 2026-12-01 --dry-run` (use a date a few days ago).

**Expected.** It lists days and spans and writes nothing. Proven on the CI runner by run 47665257372 (two spans).

## Test 22: The states CI could not reach

**Goal.** Try the eight [mark states](../mark-states) not proven from real data.

**Steps.** Follow [Manual state tests](manual-state-tests).

## Test 23: Clean up

**Steps.** Quit the app from Task Manager or the menu. Untick **Start at login** if you ticked it. Delete `C:\Cadence\stores` and, if you want, `C:\Cadence`. Remove the Task Scheduler task only if you ran `startup-task --apply` (`--remove`).

**Expected.** No Cadence icon in the tray. The Run key value is gone.

## Report your results

For each test send: pass or fail, and for a fail the exact text on screen, the output of `.\cadence.exe mark --json`, and a screenshot. That turns "not covered by CI" into evidence.
