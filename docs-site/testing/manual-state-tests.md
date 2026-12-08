---
title: Manual state tests
layout: default
parent: Testing
nav_order: 3
---

<!-- prettier-ignore-start -->
# Manual state tests
{: .no_toc }
<!-- prettier-ignore-end -->

<p class="fs-6 fw-300">
The eight mark states that CI has not shown from real data, and how to try each.
</p>

<!-- prettier-ignore -->
1. TOC
{:toc}

Always read `.\cadence.exe mark --json` first. It prints the state and the numbers
that explain it. Use a fresh store each time (`New-Store`, from [Test 0](end-to-end#test-0-prepare)).
Quit the app before changing the store.

| State | Testable now | How |
|---|---|---|
| `first_sync` | No | Missing feature |
| `source_behind` | No | Missing feature |
| `wrap_up_due` | Yes | Test D |
| `nothing_logged` | Yes | Test D |
| `in_rhythm` | Yes | Test E |
| `fewer_than_usual` | Yes | Test E |
| `closed_unsealed` | Slowly | Test F |
| Discreet mode | Yes | Test C |

## Test C: Discreet mode

**Steps.** Start the app on the demo store, press Ctrl+Alt+D, look at the tray icon,
press Ctrl+Alt+D again.

**Expected.** The mark switches to the discreet look and back.

## Test D: Wrap-up due, and nothing logged

**Needs.** A weekday, after the wrap-up reminder (17:30 by default, in your configured time zone), and 10 or more counted workdays. The demo seed provides history.

```powershell
New-Store wrap
.\cadence.exe demo seed
.\cadence.exe mark --json
```

**Expected.** With nothing planned and nothing logged today: `nothing_logged`. Then:

```powershell
.\cadence.exe plan add "test item" --json
.\cadence.exe mark --json
```

**Expected.** `wrap_up_due`. Start `CadenceApp.exe` and check the tray mark matches.

**Other results and what they mean.**

| You see | Why |
|---|---|
| `learning` | `counted_workdays` is under 10. Send the number. |
| `yesterday_open` or `closed_unsealed` | A previous workday is unsealed. That rule comes first. |
| `morning` or `planned` | It is before 17:30. This is correct. |
| `weekend`, `holiday`, `leave`, `sick` | Today is a day off. |

## Test E: In rhythm and fewer than usual

**Needs.** The afternoon of a workday, before 17:30, on the demo store.

1. Run `mark --json`. Note `usual_low`, `usual_high` and `items`.
2. If `items` is below `usual_low` and `usual_low` is at least 2, the state should be `fewer_than_usual`.
3. Log items until `items` is between the two numbers:

```powershell
.\cadence.exe log "probe 1" --kind work.done --json
.\cadence.exe log "probe 2" --kind work.done --json
.\cadence.exe mark --json
```

**Expected.** `in_rhythm`. Keep logging past `usual_high` and the state becomes `more_than_usual` (already proven).

If `usual_low` and `usual_high` are both 0, the range is not available yet. Try later in the day. That is the reason CI, which runs in the early morning in UTC, could not show these states.

Only entries of a counted kind raise `items` (notes and presence do not count).

## Test F: A day closed unsealed

**Needs.** An earlier workday left un-wrapped for about two days.

Seed the demo store, log something, and do not wrap up for two workdays. Then run `mark --json`.

**Expected.** `closed_unsealed`. Within about two days of the open day the state is `yesterday_open` instead. There is no shortcut that does not edit dates, and editing dates would not be real data.

## first_sync and source_behind

`cadence mark` does not read history-import progress or collector freshness, so it
never returns these two states. The tray can draw their images (proven), but the
core cannot choose them yet. Building that is a separate task.
