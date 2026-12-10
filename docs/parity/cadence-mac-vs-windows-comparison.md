# Cadence: macOS app vs our Windows build (cadence-win)

Compared: the macOS verification and UX map (runner run 47630345039, probe 47624341233, repo ashwingopalsamy/Cadence b720f22) against lakshanir8/Cadence-win at HEAD f97ca72, release windows-v13, CI run 47623324273 (green), plus the demo UI.

Status words: **match** = same behavior, **partial** = some of it, **missing** = not built, **different** = built another way.
Proof words: CI = seen in CI run 47623324273 evidence (branch ci-evidence). CODE = read in source only. DEMO = works in the web demo with fake data only. NOT VERIFIED = I did not run it.

## The one big fact first

The Windows UI is a faithful front end on **demo data**. It stores to browser localStorage (web/src/store.ts, key cadence-demo-v1) with seeded ACME data. It is **not** wired to the real Cadence core: no SQLite store, no `cadence` CLI, no collectors, no MCP, no hooks. windows-shell/README.md says "Not wired to the cadence CLI yet". Release assets contain no cadence.exe, and CI logged `bridge cli-not-found`. docs/PORTING.md: the Swift core builds on Linux only (1,166 tests, 1 failure); no Windows build of the core was run. So every "match" below means look, layout and in-app behavior, not real data.

## 1. Menu-bar mark (tray icon)

| Item | Mac | Windows | Status | Proof |
|---|---|---|---|---|
| Mark in tray | NSStatusItem circle, state by shape and colour, 24 states | tray-icon, drawn icon from `Mark` enum in windows-shell/src/main.rs. Only 6 shell states (Open, Inbox, Paused, Sealed, Ready, Discreet) | partial | CI tray-selftest.txt: marks Open, Inbox, Paused, Sealed, Ready cycled |
| 24 mark states | planned, wrap-up notch, sealed disc, on call, source behind, store problem etc. | All 24 drawn as specimens in the web page (screens/marks) but the live tray only shows 6 | partial | DEMO. Tray: CI. 24 in tray: missing |
| Mark follows the day | Yes | Yes, panel posts `state|...` to the shell, mark changes | match (demo data) | CI: "mark Sealed (page state)" |
| Left click opens panel | yes | yes, toggles the 340 px panel, positioned from tray rect | match | CI: tray-click-left, panel-shown. Two-phase click because Server 2025 hides the icon in overflow |
| Right-click menu | Log something, next step, Open Cadence, Pause, Not working today, Settings, Quit | Open panel, Open Cadence, Insights, Recap, Pause or resume capture, Start at login, Quit | different | CODE (main.rs 466-476). No Settings, no Not working today, no next step |
| Menu shortcuts (Cmd+O, Cmd+comma, Cmd+Q) | yes | none | missing | CODE |
| Mark animation (450 ms crossfade, breathing) | spec | not in shell | missing | CODE |
| Hover tooltip sentence | spec | static tooltip "Cadence" | missing | CODE |
| Discreet mode toggle | Ctrl+Opt+D, ring only | Ctrl+Alt+D, ring only (`set_discreet`) | match | CI: hotkey registered; tray-discreet.png. Toggle press itself in CI: NOT VERIFIED beyond the screenshot |
| Dismiss on click-away or Esc | yes | yes | match | CI: panel-hidden |

## 2. Panel (340 px popup)

| Item | Mac | Windows | Status | Proof |
|---|---|---|---|---|
| Layout: Tempo, headline, note, up to 6 plan items, log field, action, footer | yes | Same layout (panel/LivePanel.tsx, 84 lines); "N more in Today" link | match | CI panel-test: width 340, tick works, line "Sealed, 3 items logged." |
| Type then Enter logs a line | yes | yes, to local demo store | match (demo data) | CI smoke: entry_saved true |
| Tick a task, undo within 4 s | Down + Space ticks | Mouse tick and undo work; Up/Down + Space keyboard moves not found in code | partial | CI smoke: tick, untick, undo_untick true. Keyboard: missing (CODE) |
| Cmd+Return primary action | yes | Ctrl+Enter handled | match | CODE (LivePanel.tsx line 24). NOT VERIFIED running |
| Pause, day off, wrap up | D / M / X keys, buttons | Buttons present (pause, day off, wrap up). D, M, X keys not found | partial | CODE |
| Plan-added-by-CLI shows in panel | yes, shared SQLite | impossible, no CLI link | missing | CI: cli-not-found |
| Panel states | 15 or so | 15 panel states rendered from panel/data.ts | match (look) | harness parity |
| Footer opens Today, Insights, Recap | yes | yes, each in its own 1100x800 window | match | CI: window-opened insights |

## 3. Capture bar

| Item | Mac | Windows | Status | Proof |
|---|---|---|---|---|
| Global hotkey | Ctrl+Opt+L | Ctrl+Alt+L, Ctrl+Alt+N for note | match | CI: hotkey-pressed capture, capture-shown (hotkey) |
| Saves on Enter | yes | yes | match (demo data) | CI: capture-saved, toast ok |
| Parser chips | full parser: time, duration, tag, ticket, count, more | Small regex set in capture/LiveCapture.tsx (lines 9-15): @HH:MM, ~30m, #tag, ABC-123, "N PRs". Not a port of the Swift parser | partial | CODE. CI smoke: chips_appear true. No parser unit tests |
| Tab to accept, Cmd+Return, duplicate and nothing-to-log states | yes | 4 static states drawn (empty, parsed, duplicate, nothing); live bar does not do Tab or duplicate detection | partial | CODE |
| Toast on save | notification | WinRT toast | match | CI: "toast ok" |
| Esc hides | yes | yes | match | CODE (App.tsx) |

## 4. Sheets (plan, wrap-up, sealing)

| Item | Mac | Windows | Status | Proof |
|---|---|---|---|---|
| Morning plan sheet | pick carry-over, add tasks | screens/sheets PlanSheet, interactive in demo | partial | DEMO. Real carry-over from store: missing |
| Wrap-up sheet | review, seal day | screen present; "seal_day" works in panel | partial | CI smoke: seal_day true |
| Sealing animation | yes | specimen drawn; motion tokens coded | partial | NOT VERIFIED running |
| Mac proof here | NOT PROVEN (runner Sunday) | n/a | n/a | n/a |

## 5. Window sections

| Section | Mac | Windows | Status | Proof |
|---|---|---|---|---|
| Today | 23 day states, add task, log | today/LiveToday.tsx, today-states (23 states), compact 680 view | match (look) | harness parity 88.1% mean over 64 comparisons (web/parity report-v13) |
| Log: filters and search | yes (PROVEN) | filter by family, origin, search box; edit entries in place | match (demo data) | CODE (Log.tsx 101); tab "log" ok in CI smoke |
| Inbox: accept, dismiss | yes (empty on runner) | works on seeded inbox | match (demo data) | CI smoke: inbox_accept, inbox_dismiss |
| Insights: Plan, Streak, Week/Cycle | PROVEN | Insights month and forming states, Week and Cycle screen | match (look) | parity; data is invented |
| Recap story | Mac: blank on runner, cause unknown | Hub plus Story, arrows and Esc | different | CODE. Mac recap not proven so no baseline |
| Proof: export and check | `cadence export proof`, real cadence.proof/1 with hash chain | Page builds a cadence.proof/1 JSON from invented data, re-runs digest, sequence and event-hash checks, Ctrl+E exports | partial | CODE (Proof.tsx). Cannot check a real Mac export: NOT VERIFIED |
| Settings, 8 panes | yes | 8 panes drawn, toggles hold state in page only, nothing persists to the shell | partial | DEMO |

## 6. First run

| Item | Mac | Windows | Status | Proof |
|---|---|---|---|---|
| 6 steps | never reached on runner | 6 steps in firstrun/FirstRun.tsx, Ctrl+Enter advance | match (look) | firstrun.test.mjs exists; I did not run it. Result: NOT VERIFIED |
| Permissions / collector setup | Mac asks for access | no collectors exist | missing | CODE |

## 7. CLI, data and integrations

| Item | Mac | Windows | Status |
|---|---|---|---|
| SQLite shared store | yes | no, localStorage | missing |
| `cadence` CLI (doctor, today, log, plan add, standup, export proof) | PROVEN | none. Shell can call a cadence.exe if placed beside it, none shipped | missing |
| Collectors (git, calendar, etc.) | CODE ONLY on Mac too | none | missing |
| MCP server, hooks | yes (not testable on runner) | none | missing |
| Proof verify of real file | yes | no | missing |

## 8. Notifications, sound, tokens, system

| Item | Mac | Windows | Status | Proof |
|---|---|---|---|---|
| Notifications | UNUserNotification | WinRT toast on capture save only. Other triggers (wrap-up reminder, source behind): not found | partial | CI: toast ok |
| Sound | 6 sounds | web/src/sound.ts with 6 mp3, setting persisted in localStorage | match | CODE. Playback NOT VERIFIED |
| Tempo | 49 poses, 11 motion tokens | 49 poses; 34 moving, 15 held; motion tokens in the demo (preview build) | match (look) | DEMO. In the preview build 45 of 49 poses seen in place; ponder and lantern not frame-checked |
| Design tokens | SF Pro, system | Inter and Nunito (SF Pro is not usable on Windows). Token sheet screen | different | pixel parity capped at about 88%, 100% not reachable |
| Dark mode | yes | yes | match | CI smoke: dark_mode_switch true |
| Login item | yes | Registry Run key, menu check item | match | CI login-item.txt: applied, read, removed |
| Rounded panel corners | native | shell rounds corners | partial | CI corner-check.txt: transparency distance 0 at corner, so the corner is NOT transparent (round look not proven) |
| Installer | .app | NSIS cadence-setup.exe | match | CI artifact built |
| AppContainer | n/a | informational step only | NOT VERIFIED as pass |

## 9. Tests: what exists

- CI run 47623324273 (green): web build, shell build, in-page click-through (9 checks true, 11 tabs open, 0 JS errors), tray run with real hotkey, typing and clicks, login-item round trip, NSIS build, screenshot.
- Unit tests: only web/src/firstrun/firstrun.test.mjs. package.json has no test script. No parser tests, no store tests.
- Not passed or skipped: AppContainer step is informational. Real-store tests: none exist.
- Separate old line windows-ui/ (egui, mock CLI): not run on Windows against the real cadence per its README. Not part of v13.

## 10. Fix list, priority order

1. **Real store and CLI.** Build the Cadence core for Windows (Swift for Windows or port) and ship cadence.exe next to the shell so the existing bridge works; replace store.ts with bridge calls. Without this, nothing is "real".
2. **Port the capture parser** with the Mac test cases; replace the regex set; add Tab and duplicate detection.
3. **Panel keyboard**: Up/Down/Space tick and D/M/X keys.
4. **Right-click menu**: add Log something, next step, Not working today, Settings; add shortcuts.
5. **Live tray states**: draw the remaining marks in the shell and add the crossfade and tooltip sentence.
6. **Settings persistence** and a Settings window entry.
7. **Collectors, hooks, MCP, notification triggers** (wrap-up reminders, source behind).
8. **Proof**: verify a real Mac or CLI export.
9. **Tests**: add a test script, run firstrun test in CI, add parser and store tests; make AppContainer a real gate or drop it.
10. Polish (sealing motion, panel scale transition, fades): lowest, paused as asked.

## Not verified by me for this file
I read code and CI evidence; I did not run a new CI. Items marked CODE or NOT VERIFIED have no run behind them. Mac "NOT PROVEN" items have no baseline to compare. No deploys were done.
