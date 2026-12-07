# Mac CadenceUITests to Playwright, coverage by file

Source: ashwingopalsamy/Cadence at b720f22, `Tests/CadenceUITests` (40 Swift files plus `Snapshots/`).
Windows: `web/e2e/*.spec.ts`, run in Chromium on windows-latest by `.github/workflows/web-e2e.yml`.

Status words: **ported** = the intent is asserted in Playwright. **partial** = only the part the web UI has. **blocked** = the Mac test checks Swift app logic that has no Windows code yet (an unported row), so there is nothing in the web UI to drive. A blocked file is not counted as covered.

| Mac test file | Status | Where in Playwright / what blocks it |
|---|---|---|
| AppStateTests | ported (Swift on Windows CI) | Ported to CadenceLogicTests as well as the Playwright coverage above; passes on Windows CI, run 47896834289 (5057720). |
| AppWriterTests | ported (Swift on Windows CI) | Swift Mac test ported to Sources/CadenceLogic and Tests/CadenceLogicTests; passes on Windows CI (logic-app-ci run 47896834289 (5057720)). |
| AppLogTests | blocked | Needs the Logging row (CadenceUI/Logging). |
| BudgetTests | ported (Swift on Windows CI) | Ported to CadenceLogicTests; passes on Windows CI with `CADENCE_BUDGET_SLACK=2` (runner is slower than the spec machine; every number is printed). Windows read: day context 51 ms median, Recap build 181 ms best (gate 300 ms), memory about +1.3 MB for a loaded model (budget 60 MB), idle presence 0.037% of a core. The memory figure is the test process via WinSDK `K32GetProcessMemoryInfo`. run 47896834289 (5057720). |
| CLIWriteLatencyTests | ported (Swift on Windows CI) | Ported: the real `cadence.exe` writes, the observer polls (250 ms, no Darwin notification on Windows), the model updates. Measured 252 ms on Windows CI (gate 1 s). Found and fixed a CadenceCore bug on the way: a store with no WAL sidecars was read as immutable, so polling never saw a CLI write. run 47896834289 (5057720). |
| CadenceSoundTests | partial | screens.spec Sound: Subtle default, agent sound off until its switch, Off plays nothing, level and agent persist. Not testable in a browser: output device mute and volume reads. |
| CaptureTests | partial | capture-log.spec: chips for time, duration, tag, ticket, count; empty line warning; Return saves and clears; kind follows words; origin self. Not in web UI: kind chip cycling, chip removal by Backspace, Tab between chips, Cmd+Return keep open, Up to recall, shortcut registration. |
| ChartTests | partial | screens.spec Insights: ranges switch, every chart has a Show table twin, forming state. Figure-level checks (share per week, baselines) are not asserted. |
| DayBrowserTests | ported (Swift on Windows CI) | Ported to CadenceLogicTests (including the TodayInput tests); passes on Windows CI, run 47896834289 (5057720). The web UI still has no earlier-day browser, so the Playwright side is not covered. |
| DayClockTests | ported (Swift on Windows CI) | Ported; the Windows shell must post `DayClockSignal.didWake`, `timeZoneDidChange`, `clockDidChange` and `calendarDayChanged`. Logic passes on Windows CI, run 47896834289 (5057720). The shell posting those signals is not proven. |
| DayModelTests | ported (Swift on Windows CI) | Ported; passes on Windows CI, run 47896834289 (5057720). |
| DayStateTests | partial | today.spec derived values (delivery count, no invented values), 23 day states render. |
| DayStoreLoaderTests | ported (Swift on Windows CI) | Ported; passes on Windows CI, run 47896834289 (5057720). A Windows folder has no execute bit, which the loader now handles. |
| FaultInjectionTests | blocked | Needs the housekeeping and writer rows; needs a real Windows store with locks. |
| FirstRunTests | partial | screens.spec First run: six headings in order, only optional steps skip, GitHub shows the exact command, copy buttons. Not asserted: permissions closures, flag set on Finish. |
| HousekeepingTests | ported (Swift on Windows CI) | Lead's port (ws/win-app-logic c7d57f8) passes in logic-app-ci run 47896834289. |
| InboxTests | ported | capture-log.spec Inbox: why each proposal is here, accept, dismiss, accept all, edit keeps origin, empty state, note. Not in web UI: discreet-mode field words, refused decision. |
| InsightsTests | partial | screens.spec Insights and static page. Month chapter order and copy rules are not asserted. |
| KeyboardMapTests | partial | panel.spec: Down, Up, Space, typing returns to the field, Ctrl+Enter seals. Global Ctrl+Alt hotkeys are covered by the shell CI run, not by Playwright. |
| LogLineTests | partial | capture-log.spec (kind from words, origin). Link chips and discreet naming are not in the web UI. |
| LogTests | partial | capture-log.spec Log: day groups, kind and origin filters, search, nothing matches, detail, edit title, empty title refused, late tag. Not in web UI: history events, links, kind change, pending search. |
| LoginItemControllerTests | blocked | Windows startup task is covered by a shell CI step, not Playwright. |
| MarkTests | partial | screens.spec Marks: all state names listed, panel and Today states render. Pixel and breath timing checks are not asserted. |
| NotificationHorizonTests | ported (Swift on Windows CI) | Ported; passes on Windows CI, run 47896834289 (5057720). Delivering the notifications is not covered. |
| NotificationPlanTests | ported (Swift on Windows CI) | Ported; passes on Windows CI, run 47896834289 (5057720). Delivering the notifications is not covered. |
| PanelTests | ported | panel.spec: rows in plan order, six rows then "n more", no more row, tick, undo, action label, sealed read-only, log field, pause, day off, twelve static states. |
| PresencePipelineTests | ported (Swift on Windows CI) | Lead's port (ws/win-app-logic c7d57f8) passes in logic-app-ci run 47896834289; the Presence UI is not covered. |
| ProofTests | partial | screens.spec Proof: actions present, preset radios. Real export and check run in the shell CI. |
| RecapTests | partial | screens.spec Recap: hub, open, step, close, Copy as text. |
| SettingsTests | partial | screens.spec Settings: eight panes open, switch persists after reload, sound radios. |
| SheetTests | ported | today.spec (wrap-up sheet, seal, undo) and screens.spec Sheets (morning plan, wrap-up steps, grace window). |
| SoakTests | partial | panel.spec: 50 ticks and 20 logs, no errors. A long-run soak is not done. |
| SoundFilesTests | ported | screens.spec: the six sound files are served and are not empty. |
| StoreLocationTests | ported (Swift on Windows CI) | Ported; passes on Windows CI, run 47896834289 (5057720), with the default home checked as %LOCALAPPDATA% rather than Application Support. |
| StoreRig | n/a | Swift test helper. |
| StreakRoadTests | ported (Swift on Windows CI) | Figures and milestone tracker ported; pass on Windows CI, run 47896834289 (5057720). The road geometry test (SwiftUI path) is not ported; the road is not in the web UI. |
| StringCatalogTests | partial | screens.spec: no em or en dash in the copy of any of the 18 screens, light and dark. Catalog key checks do not apply. |
| TempoTests | partial | screens.spec: all 49 poses render. Gesture and motion timing not asserted. |
| TodayTests | ported | today.spec: plan, tick, undo, add, wrap-up, seal, 23 states at full and compact. |
| TokenTests | partial | screens.spec: token sheet renders, light and dark differ. Token values are not compared with the Mac. |
| UISmokeTests | ported | screens.spec: every screen opens in light and dark with no page error. |
