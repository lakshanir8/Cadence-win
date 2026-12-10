---
title: About
layout: about
nav_order: 1
---

<h1 class="fs-9">A work log that fills itself, on Windows</h1>

<p class="fs-6 fw-300">Cadence for Windows is an unofficial port of Cadence by Ashwin Gopalsamy
(Apache-2.0). It keeps a local log of your workday, asks you only for judgment,
and turns each day into evidence that can be checked.</p>

[Get started now](getting-started){: .btn .btn-primary .btn-blue .fs-5 .mb-4 .mb-md-0 .mr-2 }
[View it on GitHub](https://github.com/lakshanir8/Cadence-win){: .btn .fs-5 .mb-4 .mb-md-0 }

> **Status.** The port is in progress and partly proven. This site separates what a
> CI run has shown on a Windows runner from what is only written. A skipped test is
> not a passed test. See [Parity and proof](parity).
{: .unproven }

# What it is

Cadence sits in the Windows tray (the notification area). It records what you did
from sources you already use, such as your own `gh` login and Claude Code
transcripts, and it lets you log a line or plan a task with one shortcut. At the
end of the day you wrap up, which seals the day. A sealed day can be exported as a
proof file and checked later with `cadence verify`.

## The three promises

| Promise | How the Windows port keeps it |
|---|---|
| Nothing leaves the machine | The app is meant to run in an AppContainer without the `internetClient` capability. This is **not tested yet** for this app. |
| Every claim carries its source | Unchanged. The proof format and verifier come from upstream. |
| Under a minute a day | Same collectors, run by a small helper outside the app. |

## The parts

| Part | What it is |
|---|---|
| `cadence.exe` | The core command line tool, written in Swift. It owns the store and every rule. |
| `CadenceApp.exe` | The Windows shell, written in Rust: tray icon, hotkeys, toasts, startup, and a WebView2 window that shows the web UI. |
| Web UI | The screens (capture, today, log, inbox, insights, recap, settings), embedded in the shell. It reads and writes only through `cadence.exe`. |
| The store | One SQLite database plus a few state files in the Cadence home folder. |

Keep `CadenceApp.exe` and `cadence.exe` in the same folder. The app looks for
`cadence.exe` beside itself.

## Where to go next

- New here: [Getting started](getting-started).
- Day to day: [Using the app](using-the-app).
- Scripting: [CLI reference](cli-reference).
- What the tray mark means: [The 24 mark states](mark-states).
- Proving it works: [Testing](testing), and its [end-to-end page](testing/end-to-end).
