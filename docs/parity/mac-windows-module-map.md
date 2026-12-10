# Mac to Windows module map: the 12 ported-but-untested rows

Purpose: one section per parity.csv row whose status is "ported untested", so the Mac original and the Windows
counterpart can be mapped and tested one to one. Lakshan reviews this before any test work starts.

Sources, measured:
- Mac: upstream checkout at ~/w/up, HEAD b720f22 ("T4.17, T4.18: tick"). Line counts from wc on 2026-12-08.
- Windows: lakshanir8/Cadence-win, branch ws/win-app, HEAD 33f7b80. Line counts from wc on 2026-12-08.
- SPEC refs are docs/SPEC.md in the Mac repo.

Existing proof machinery this document refers to:
- The page test: windows-shell/src/e2e.js, run in CI job "Windows app on the real cadence.exe store". It drives the
  real shell against a real cadence.exe store and prints SMOKE-OK with named boolean checks.
- The tray selftest: windows-shell/src/selftest.js (tray click, menu, failure copy).
- The mark-state CI step: "Mark state from real store data" in .github/workflows/core-app-ci.yml, table in
  out/e2e-mark-states.txt.
- The pixel-diff harness: docs/parity, web mean 88.1% over 64 comparisons (last measured).

---

## 1. CadenceUI/Charts

Mac files (1,699 lines):
- Sources/CadenceUI/Charts/ChartSupport.swift (337): what every chart shares: a VoiceOver sentence, a table twin
  with the same figures, sizes and type roles from the tokens, hatching of partial weeks, words for dates.
- Sources/CadenceUI/Charts/WeekBars.swift (149): week bars on one shared baseline; Plan weeks prints plan share,
  Reviews prints count; partial weeks hatched; unknown figure prints "-".
- Sources/CadenceUI/Charts/RhythmBand.swift (289): items per counted workday against the usual range, each point
  read against the range as it stood that day, median as the line between the band's two tones.
- Sources/CadenceUI/Charts/ConsistencyCalendar.swift (178), DayShapeChart.swift (130), StreakRoad.swift (164),
  CountTiles.swift (70), SlipReasons.swift (86), SplitBar.swift (127), Strata.swift (79).

SPEC: 5.4 (Insights), 5.1 (usual range), 6.4, 6.5, 6.6, 6.7 (design tokens, components, copy, accessibility).

Windows files:
- web/src/screens/insights/index.tsx (197), data.ts (102), real.ts (46): the Insights screen.
- web/src/recap/Story.tsx (171), model.ts (244), Recap.tsx (56), Hub.tsx (216), real.ts (110): recap charts.
- web/src/proof/Proof.tsx (350): proof view figures.

What proves parity:
- A page-test check per chart that its figures equal `cadence summary --range week|month|cycle --json` on a real
  store (the pattern already exists: recap_week_figure_matches_cli, recap_delivered_count_matches_cli).
- A pixel-diff row per chart against the Mac rendering. Today only the Insights week page and Recap figures are
  proven on real data.

## 2. CadenceUI/Inbox

Mac files (472 lines):
- Sources/CadenceUI/Inbox/InboxModel.swift (159): inbox state, published on the main actor.
- Sources/CadenceUI/Inbox/InboxView.swift (230): every proposed entry with work colour, title, day, why it is here,
  origin; Edit, Dismiss, Accept, Accept all; Edit turns the title into a field in place; empty state is Tempo
  sweeping up.
- Sources/CadenceUI/Inbox/InboxContent.swift (83).

SPEC: 4.6 (the window).

Windows files:
- web/src/log/Log.tsx (158): the inbox section with accept and dismiss.
- web/src/store.ts (243): the CLI bridge (inbox list, accept, dismiss through cadence.exe).

Already proven: inbox_proposal_shown, edit_input_found, inbox_dismiss_clicked, inbox_dismiss_gone,
inbox_dismiss_cli_not_listed, inbox_accept_clicked, accepted_row_in_log in CI run 47925369480 (page test).
Still needed: Accept-all click; the edited title saved back to the entry (edit_title_button_found is seen, the
save is not asserted).

## 3. CadenceUI/Mark (24 tray states)

Mac files (571 lines):
- Sources/CadenceUI/Mark/MarkForm.swift (239): the mark as a pure description: one circle read through five
  channels (water, ring, arcs, centre, solid disc); every day state has its own form.
- Sources/CadenceUI/Mark/MarkRenderer.swift (271): draws a MarkForm into the 18 pt status item; the image carries
  its own colour (not a template); neutral parts use the bar text colour, accents the OKLCH palette.
- Sources/CadenceUI/Mark/MarkSpecimen.swift (61).

SPEC: 4.1 (the menu-bar mark), 5.2 (day states).

Windows files:
- web/src/panel/trayMark.ts (88): ALL_STATES, DayFacts.named, STORY_TO_MARK, storyMark; the test hook draws all
  24 states by name.
- web/src/screens/marks/index.tsx (64), mark.tsx (157): the marks specimen screen.
- Sources/cadence/MarkCommand.swift: `cadence mark --json`, the same DayStory as the Mac.
- windows-shell/src/main.rs (840): receives the mark image and sets it on the tray.

Already proven: all 24 images reach the real tray (run 47904371798); 14 states chosen from real store data
(run 47915840563). In flight: on_call, yesterday_open/closed_unsealed, weekend, in_rhythm, fewer/more_than_usual
scenarios in 33f7b80 (CI pending). Not wireable yet: first sync (no import-progress source), source behind
(waits on Housekeeping's CollectorSource, ws/win-app-logic), discreet mode (shell toggle), the panel pause button
(local only, does not write capture-paused.json).
Still needed: pixel-compare each of the 24 forms against the Mac MarkSpecimen rendering.

## 4. CadenceUI/Panel

Mac files (1,303 lines + controllers):
- Sources/CadenceUI/Panel/PanelView.swift (480): plan first, a log field, only the one action the day needs.
- Sources/CadenceUI/Panel/PanelContent.swift (256), PanelParts.swift (210), PanelStyle.swift (86),
  PanelActions.swift (63), PanelSpecimens.swift (99).
- Sources/CadenceUI/Panel/CapturePause.swift (51): pause capture until a time; the panel says "Capture paused
  until 15:00" and capture resumes on its own.
- Sources/CadenceUI/Panel/StatusMenuModel.swift (58): the right-click menu as data: Log something, the day's next
  step, Open Cadence, Pause or Resume capture, Not working today, Settings, Quit; items that do not apply are
  left out.
- Sources/CadenceApp/PanelController.swift (140): non-activating NSPanel kept warm, opens under 100 ms, takes
  typing without pulling the editor out of focus.
- Sources/CadenceApp/Hotkeys.swift (97): global shortcuts via Carbon RegisterEventHotKey, sandbox-safe, no
  Accessibility permission.

SPEC: 4.2 (the panel), 4.1 (pause, menu), 4.8 (keyboard).

Windows files:
- web/src/panel/LivePanel.tsx (125), Panel.tsx (49), data.ts (29): the panel; reads `cadence mark` every minute
  and on day change.
- web/src/sheets/LiveSheets.tsx: the wrap and plan sheets inside the panel flow.
- windows-shell/src/main.rs: tray click opens the panel; menu items; hotkeys Ctrl+Alt+L capture bar,
  Ctrl+Alt+N note, Ctrl+Alt+D discreet (registration logged at startup).

Already proven: tray click path (panel_test.js), wrap and plan sheets on a real store (run 47894487931).
Still needed: hotkey test (SendInput Ctrl+Alt+L/N/D, assert capture bar, note bar, discreet toggle); pause button
writes state/capture-paused.json and the mark flips to paused; menu shows only the items that apply (per
StatusMenuModel).

## 5. CadenceUI/Settings

Mac files (2,105 lines):
- Sources/CadenceUI/Settings/SettingsView.swift (453): eight panes in a side list, each a matte card of 44-point
  rows; every row drawn from SettingsRows so VoiceOver and tests see what the pane shows.
- Sources/CadenceUI/Settings/SettingsRows.swift (504), SettingsModel.swift (253): config edits validated, saved
  through ConfigStore with mode 0600 and read back; the ledger is never touched; preferences go to UserDefaults.
- Sources/CadenceUI/Settings/SettingsStyle.swift (224), SettingsSheets.swift (190), SettingsActions.swift (118),
  AppPreferences.swift (100), SettingsSpecimens.swift (82), EntitlementReader.swift (71).

SPEC: 4.6 (the window), 4.8 and 5.6 for AppPreferences.

Windows files:
- web/src/screens/settings/index.tsx (151): the settings screen; sounds and notification titles save to real
  config through the CLI; other toggles are still in localStorage.

Still needed: every toggle read from and written to `cadence config` (none left in localStorage); a click test
per row asserting config.json afterwards; the eight-pane structure mapped against SettingsRows.

## 6. CadenceUI/Sound

Mac files (178 lines):
- Sources/CadenceUI/Sound/CadenceSound.swift: six short sounds at Off, Subtle or Full, never on a muted output.
  The spec says never when a Focus mode asks for silence; the Mac cannot read Focus without an entitlement the
  app must not add, so muted output is the guard.

SPEC: 5.6 (sound).

Windows files:
- web/src/sound.ts (19): the web audio player.

Still needed: a CI-checkable play path (a stub counter the page test can read) and the Off/Subtle/Full mapping
asserted against config; muted-output rule documented for Windows (no Focus equivalent).

## 7. CadenceUI/Window other sections

Mac files (514 lines + the Today subfolder):
- Sources/CadenceUI/Window/WindowRoot.swift (325): one toolbar, Today/Log/Insights/Recap/Proof as a segmented
  control on Cmd-1 to Cmd-5, an Inbox button with its count, Settings on Cmd-comma.
- Sources/CadenceUI/Window/WindowSections.swift (30), IssueBanner.swift (58), and one small file per section
  (Inbox/Insights/Log/Proof/Recap/Settings, 16 to 18 lines each), plus the Today subfolder.

SPEC: 4.6 (the window), 4.8 (keyboard).

Windows files:
- web/src/App.tsx: the router; screens auto-route via the plugin glob.
- web/src/screens/*: insights (197), today-states (335 model + 257 view), today-compact (220 + 178 data),
  tokensheet (127), sheets (174), marks (64 + 157), settings (151).
- web/src/today/LiveToday.tsx (83), web/src/log/Log.tsx (158), web/src/insights/Insights.tsx (102),
  web/src/proof/Proof.tsx (350), web/src/recap/Hub.tsx (216).

Already proven: tokensheet_rendered and tokensheet_has_sections (run 47925369480).
Still needed: a render check per screen (the tokensheet pattern) and the Cmd-1..5 / Cmd-comma equivalents mapped
to Windows keys or documented as tray-click only.

## 8. CadenceApp/LoginItems

Mac files (49 lines):
- Sources/CadenceApp/LoginItems.swift: the login item and the collector agent through SMAppService, registered by
  the app itself from ~/Applications; no LaunchAgent fallback.

SPEC: 8.1 (processes), 8.3 (sandbox, entitlements, signing).

Windows files:
- Sources/cadence/SetupCommands.swift: `cadence setup startup-task --print|--apply|--remove` registers two Task
  Scheduler tasks (`collect run --due` at sign-in and on a schedule).

Already proven: Task Scheduler task starts as a standard user (realworld demo run 47895268185; needed the
batch-logon grant). A real console sign-in is not provable on CI.
Still needed: a CI step asserting `--print` output and `--apply`/`--remove` round-trip on the runner.

## 9. CadenceApp/SettingsWiring

Mac files (129 lines):
- Sources/CadenceApp/SettingsWiring.swift: settings and first run wired to the services they control. Approving a
  collector's exact plan writes only state/approvals.json; nothing runs at approval time and the journal stays
  read-only.

SPEC: 4.6, 10.2 (the runner), tasks T3.16 and T4.12.

Windows files:
- web/src/screens/settings/index.tsx (151) -> web/src/store.ts -> `cadence config set`.

Still needed: the collector-approval flow: approve from settings, assert state/approvals.json written and the
journal untouched. Status today: partial.

## 10. CadenceApp/SoundCues

Mac files (45 lines):
- Sources/CadenceApp/SoundCues.swift: sounds for moments the store reports, not buttons: the day starting and an
  agent logging work; each plays once per moment, never for what was already there when the app opened.

SPEC: 5.6 (sound).

Windows files:
- web/src/sound.ts (19) with cue call sites in the live screens.

Still needed: in the page test, seed a day-start and an agent-logged entry and assert exactly one cue each
(through the same stub counter as module 6).

## 11. CadenceApp/StatusItemController

Mac files (401 lines):
- Sources/CadenceApp/StatusItemController.swift: an AppKit status item of fixed length (not MenuBarExtra, which
  cannot do right-click menus or custom animation); the mark drawn from the day's story; a display link runs only
  while a motion plays, so an idle mark costs nothing; click toggles the panel, right-click or Control-click
  shows the menu.

SPEC: 4.1 (the menu-bar mark).

Windows files:
- windows-shell/src/main.rs (840): tray-icon crate, click opens the panel, menu, failure-copy action.
- web/src/panel/trayMark.ts (88): the mark image source.

Already proven: tray exists and clicks (selftest), 24 of 24 mark images reach it (run 47904371798), failure copy
reaches the shell (run 47925369480).
Still needed: nothing CI-provable for the animation itself; idle-cost claim is not measurable on the runner.
Static mark parity is module 3.

## 12. CadenceApp/Surfaces, WindowController, SystemClock, main

Mac files (35 + 7 lines, plus the app entry):
- Sources/CadenceApp/Surfaces.swift (28): where each surface is opened from; panel, status menu, notifications
  and the window all call through here.
- Sources/CadenceApp/SystemClock.swift (7): the wall clock created once at launch, handed to Core and the view
  models as a Clock.

SPEC: 4.2, 4.6, 4.7 (surfaces).

Windows files:
- windows-shell/src/main.rs (840): the wry window, tray, menu, hotkeys, CLI bridge.
- windows-shell/src/e2e.js (170), selftest.js (72), panel_test.js (20).

By design this row is never file-for-file: the Mac app entry and window controller are replaced by the Rust
shell. Parity means the surfaces open and behave, not that the files correspond.
Already proven: window opens, e2e and selftest pass (run 47925369480).
Still needed: nothing beyond the rows above; keep as "replaced by design".
