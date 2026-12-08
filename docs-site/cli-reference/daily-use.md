---
title: Daily use
layout: default
parent: CLI reference
nav_order: 1
---

# Daily use

## log, parse

| Command | What it does |
|---|---|
| `cadence log "text" [--kind work.done] [--json]` | Parse one line and record it. |
| `cadence parse "text"` | Show how a capture line is read, without saving it. |

## plan

| Command | What it does |
|---|---|
| `cadence plan add "title"` | Add a task to a day's plan. |
| `cadence plan list` | List a day's plan. |
| `cadence plan edit` | Change an open task's title or estimate. |
| `cadence plan move` | Move an open task to the next workday. It slips with the reason and is carried over. |
| `cadence plan done` | Mark a task done. |
| `cadence plan drop` | Mark a task dropped. |
| `cadence plan slip` | Mark a task slipped. A reason is required. |

The original Mac app has no un-tick or reopen for tasks, so there is no such command.

## day

| Command | What it does |
|---|---|
| `cadence day start` / `cadence day end` | Record when the day started or ended. |
| `cadence day leave DATE [--unplanned --label sick]` | Mark a day as leave. With `--unplanned --label sick` it reads as sick. |
| `cadence day holiday DATE` | Mark a day as a holiday. |
| `cadence day note` | Note a fact about a day, such as on call. A flag left out stays unchanged. |
| `cadence day seal` | Wrap up a day: carry open tasks to the next workday and seal it. |
| `cadence day reopen` | Reopen a sealed day. |
| `cadence day history` | Show when a day was wrapped up and reopened. |
| `cadence day show` | Show one day. |

## today, query, streak, standup

| Command | What it does |
|---|---|
| `cadence today [--json]` | Today's plan, entries and presence. `day.date` in the JSON is the Cadence day, which rolls over at 04:00, not at midnight. |
| `cadence query [--search text] [--json]` | Entries in a range, as a table, JSON or NDJSON. |
| `cadence streak` | Consecutive workdays that are wrapped up. |
| `cadence standup` | Print the stand-up text, ending in a witness code. |

## inbox, entry

| Command | What it does |
|---|---|
| `cadence inbox list` | List proposed entries from agents, dictation and backfill. |
| `cadence inbox accept` / `dismiss` | Accept or dismiss a proposal. |
| `cadence entry edit` | Give an entry a new title. The history keeps the old one. |

## mark

`cadence mark [--json]` says which of the [24 mark states](../mark-states) applies now,
with the numbers behind it. It does not return `first_sync` or `source_behind`.
