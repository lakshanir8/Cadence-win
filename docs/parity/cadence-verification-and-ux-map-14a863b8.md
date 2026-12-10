# Cadence for macOS: feature check and UI/UX map for the Windows build

Source of truth for "what it should do": the original repo https://github.com/ashwingopalsamy/Cadence at commit b720f22 (README.md, docs/SPEC.md sections 4, 5, 6 and the Sources/ tree). The app was built from that commit with a two-file compile patch (Xcode 26.6).
Source of "what it did": GitHub Actions runs on a free macos-26 runner in https://github.com/Lakinstinct/cadence-mac-run. Main evidence: run 47630345039 (screenshots, two mp4s, proof.txt, cli.txt, final CLI state). Earlier probe 47624341233 for the discreet mark.

Status words used:
- PROVEN: seen on screen in a runner screenshot or confirmed in the store by the CLI.
- CODE ONLY: read in the source or spec, not seen running.
- NOT PROVEN: tried, no clear result.
- NOT TESTABLE: cannot be done on the runner, reason given.

Runner facts that limit the test: the runner clock said Sunday 6 Dec 2026, so the app was in its **weekend** state all run. Data was the seeded ACME October demo plus whatever the run added. No GitHub login, no Claude Code, notifications denied, no audio.

---

## Part 1. Feature check against the original code

### 1.1 Menu-bar mark and its menu

| Feature | What the code or spec says | What the run showed | Status |
|---|---|---|---|
| Mark in menu bar | One circle, 18 pt status item (AppKit NSStatusItem), state by shape and colour (SPEC 4.1) | A faint dashed ring at the right of the menu bar, matching "Weekend: dashed faint ring" | PROVEN |
| Left click opens panel | Click opens or closes the panel | Panel opened under the mark (needed a retry once in the script) | PROVEN |
| Right-click native menu | Log something Ctrl+Opt+L, next step, Open Cadence Cmd+O, Pause capture, Not working today, Settings Cmd+comma, Quit Cmd+Q; items that do not apply are left out | Menu showed: Log something, Open Cadence, "Pause capture until 10:00", Settings..., Quit Cadence. No next-step item and no Not working today (a weekend, so omitted) | PROVEN for what showed. The omitted items are NOT PROVEN |
| Discreet mode Ctrl+Opt+D | Ring only, no water or colour; hides titles and Tempo | The screen changed after D and returned to the identical launch image after the second D (pixel-identical). In the probe run the mark changed from a dashed ring to a plain ring. The effect on panel or window titles was not looked at | PROVEN for the toggle and mark. Titles hidden: NOT PROVEN |
| All other mark states (planned, wrap-up notch, sealed disc, on call, paused, source behind, store problem) | Table of 24 states in SPEC 4.1 | A red disc with "!" appeared with an empty store (see first run). No other state was reached | Store-problem look PROVEN once. Rest CODE ONLY |
| Mark animation, hover tooltip, VoiceOver | 450 ms crossfade, breathing amber, tooltip sentence | Not looked at | NOT PROVEN |

### 1.2 Panel

| Feature | Code or spec | Run | Status |
|---|---|---|---|
| Layout | 340 pt glass panel: header with Tempo and headline, note, Today's plan (up to 6), log field, one action, footer Open Cadence / Insights / Recap / Day off | Panel showed header "It is the weekend. Nothing expected today.", "Today's plan 0 of 1", one task, "Log something" field with the Ctrl+Opt+L hint, footer Open Cadence, Insights, Recap. No Day off menu (spec hides it on days off) | PROVEN |
| Typing logs a line | Log field is focused on open, Return saves | Typed "Reviewed ACME-4821 retry PR for Sam @16:00", Return. Log tab then lists it at 4:00 PM, origin "self" | PROVEN |
| Down then Space ticks a task | Up/Down move, Space ticks and logs | Store afterwards says plan "1 of 1 done" for the task added by `cadence plan add`. Panel screenshots did not repaint, so the tick itself was not seen | PROVEN in the store, NOT PROVEN visually |
| Plan task added by CLI shows in panel | One shared SQLite file | The task "Draft the idempotency ADR" appeared in the panel | PROVEN |
| Cmd+Return action, wrap-up and morning plan sheets, D / M / X | Action only when the day needs one (Plan your day, Wrap up) | On a weekend no action exists, so no sheet opened | NOT TESTABLE on this date. Needs a workday clock |
| Cmd+O, Esc | Open Cadence, close | Main window was opened through the right-click menu instead | Cmd+O NOT PROVEN |
| Undo within 4 s, Capture paused note, source-behind note | Spec | Not reached | CODE ONLY |

### 1.3 Capture bar and quick note

| Feature | Code or spec | Run | Status |
|---|---|---|---|
| Ctrl+Opt+L opens bar over any app | Global hotkey via RegisterEventHotKey, floating glass bar | Bar opened over the Today window, centered, about 620 by 117 px on a 1024 by 768 screen | PROVEN |
| Parser turns text into chips live | kind, ticket, time, duration, tag | "Wrote ADR draft ACME-482913 2h #design @11:00" gave chips: kind Doc, ticket ACME-482913 assigned, duration 2h, tag #design, time 11:00 | PROVEN |
| Empty placeholder and hint | "What did you do? Try: merged ACME-4821 retry fix @14:30", footer "Tab moves between chips. Click a chip to change it. Saved as logged by you." | Seen exactly | PROVEN |
| Tab moves between chips | Tab / Shift+Tab | Focus ring moved onto the "kind" chip after Tab | PROVEN (Tab). Shift+Tab not looked at |
| Cmd+Return saves and keeps open | Spec | Entry "Wrote ADR draft ACME-482913 2h" at 11:00 is in the store; bar stayed open for the next line | PROVEN |
| Delete | Backspace edits text; on empty removes last chip | Text lost its last character ("second lin") | Text delete PROVEN. Chip removal on empty NOT PROVEN |
| Up edits the last entry | Spec | Pressed while text was present; nothing visible happened | NOT PROVEN |
| Esc closes | Spec | Bar closed | PROVEN |
| Ctrl+Opt+N quick note | Capture bar with kind Note | Bar opened with only the chip "kind Note"; typed text plus Return saved a `note` entry at 14:34 (store) | PROVEN |
| Duplicate detection "Link them / Log separately" | Spec 4.3 | Not triggered | CODE ONLY |
| On-device refinement, sounds | Apple Intelligence, capture.saved sound | No audio, no model | NOT TESTABLE |

### 1.4 Main window

| Feature | Code or spec | Run | Status |
|---|---|---|---|
| Window opens (Open Cadence) | Window with toolbar | Opened from right-click menu. Size on screen: about 1022 by 674 | PROVEN |
| Toolbar | Segmented Today / Log / Insights / Recap / Proof, Inbox button, Settings gear; tooltip "Today, Log, Insights, Recap and Proof: Cmd+1 to Cmd+5" | All seen. Tooltip text seen | PROVEN |
| Cmd+1..5, Cmd+, Cmd+E, arrow keys | Hidden buttons carry the key equivalents (WindowRoot.swift) | Screenshots after these keys were identical to the screen before them, so no effect could be shown. Clicking the tabs worked. A first run sent these keys while Finder had focus; later runs clicked the window first | NOT PROVEN (likely keyboard focus on the runner, not an app fault; unconfirmed) |
| Today | Hero in the day's colour world, rhythm band, cards, log field. Weekend variant | Mint green hero: "Sunday, Dec 6 / It is the weekend. / Anything you log shows as a small mark, and it never counts toward your workdays." Tempo mascot at right. Cards: "This week: You sealed 0 of 5 workdays. Days off are never counted against you" and "If something came up: Log it, and it is marked as a day-off entry" with a field and Log button | PROVEN (weekend variant only) |
| Banner | Notifications denied card | "Notifications are off for Cadence. The menu-bar mark still shows when a wrap-up is due." with Open System Settings and Not now | PROVEN |
| Log | Newest first, grouped by day, search, filter chips, origin | Groups "Today", "Thu, Oct 29", ...; rows with time, kind dot, title, origin (self / collected), link icon on linked items. Filter chips: All, Delivery, Review, Initiative, Ownership, Leadership, AI, then Observed, Collected, Agent, Self. Search "Search titles, tickets, notes". Typing ACME narrowed the list to ACME entries | PROVEN. Entry detail with version history NOT PROVEN |
| Cmd+F | Focus search | Search was reached by click, not by Cmd+F | NOT PROVEN |
| Insights | Week / Month / Cycle, chapters Plan, Streak, Consistency, Delivery, Reviews, Beyond the plan, Slipped, Day shape, AI, each with Show table | Seen: Week / Month / Cycle control, headline "You merged 0 PRs, reviewed 1 and raised 0 discussions.", chapter "Plan" ("Nothing was planned this month.") and "Streak" (0, "Workdays sealed in a row. Days off never break it.", Show table button). The other chapters were below the fold | PROVEN for Plan and Streak. Rest NOT PROVEN |
| Proof | Range presets, coverage, "What your manager sees", Export and check, codes copied, what leaves this Mac, Check a file | Seen: "Your December, ready to hand over.", presets This week / This month / This cycle / Custom, coverage rows (titles and keys 2 items, notes 0, excluded 0, private notes hashes only, AI sessions included), "What your manager sees: Planned done on counted days", Export and check, Check a file. Lower cards were cut off | PROVEN (top half). Export button NOT clicked |
| Inbox | Proposed entries with Accept / Edit / Dismiss, empty "Nothing to review." | Empty state seen: "All clear. Nothing to review. Entries from agents, dictation and backfill wait here for your yes." | Empty state PROVEN. Populated inbox NOT PROVEN |
| Settings | Sidebar General, Reminders, Capture, Sources, Tickets, Privacy, Data, About | Sidebar and General pane seen. General rows: Open Cadence at login (off), Show Tempo (on), Show my streak (on), Discreet mode (off, "Press Ctrl+Opt+D"), Sound Off / Subtle / Full (Subtle chosen), Sound when an agent logs work (off), Menu-bar icon (Icon only) | General PROVEN. Other 7 panes NOT PROVEN |
| Recap | Cards for week, month, cycle, since last 1:1, earlier recaps, each opens a 5-frame story paged by arrows | Only the header "Recap / Your work, told back to you." appeared, nothing else, even 12 s later. See 1.6 | NOT PROVEN, see below |

### 1.5 First run, CLI, data

| Feature | Code or spec | Run | Status |
|---|---|---|---|
| First run, 6 steps (Welcome, Your data, GitHub, Claude Code, History, Permissions) | FirstRunView.swift: step titles "Hello. I keep time for your work.", "Your log lives here.", "Bring in your GitHub work?", "Log your Claude Code sessions?", "Start with some history?", "Two small permissions."; buttons Back, Skip for now, primary (Get started ... Finish) with Cmd+Return. It lives in the Today screen when the first-run model is active | Never shown. With an empty temp store the mark showed a red disc with "!" (per SPEC the store-problem state), and the window I opened showed Settings (my menu click probably hit "Settings..." because a first-run menu has a different item order). Cmd+Return then did nothing visible | NOT PROVEN. My guess: the empty folder was outside the app's sandbox container so the store failed to open. Unconfirmed |
| `cadence doctor` | Checks store, FileVault, agent, hooks, MCP | Exit 0. Ledger chain verified over 399 events. Warnings: FileVault off, MCP not registered, hooks missing, skill not installed, agent not loaded, cleanupPeriodDays unset | PROVEN |
| `cadence today` | Ring, plan, entries | Works, shows plan and entries, matches the app | PROVEN |
| `cadence log "..."` | Parses one line | "Merged ACME-482913 retry fix @14:30" saved as pr.merged at 14:30 | PROVEN |
| `cadence plan add "..."` | Adds task | Task appeared in the panel | PROVEN |
| `cadence standup` | Stand-up text with witness code | Printed "*Sun 6 Dec* Done ... Blockers: none, cadence c261d3a905a644f3" (on an empty day) | PROVEN |
| `cadence export proof` | Proof JSON | Wrote file: 400 events, 94 items, 19 witness codes, 9 private events as hashes | PROVEN. The in-file verifier was NOT run |
| Shared store between app and CLI | One SQLite file | Entries typed in the capture bar, note and panel all show in `cadence today`; CLI entries show in the app | PROVEN |
| Collectors: GitHub via gh, Claude Code transcripts, usage endpoint, import | SPEC 10 | Need accounts and tools | NOT TESTABLE |
| MCP server, hooks, skill | SPEC 9 | Need Claude Code | NOT TESTABLE |
| Notifications, sounds, haptics, login item, widget, App Intents | SPEC 4.7, 5.6, 4.9 | No user session for these, no audio | NOT TESTABLE |
| Wrap-up and plan sheets, sealing, streak milestone, day states other than weekend | SPEC 4.4, 4.5, 5.2 | Needs a workday date and time | NOT TESTABLE as run. A fake-clock run was not tried |

### 1.6 The Recap blank screen: what the code says

RecapView.swift draws the heading, then `if let hub = model.hub` shows the cards, `else if let failure = model.failure` shows a failure sentence. With neither, it draws nothing more. On appear it calls `model.reload()`, which starts an async read and sets `hub` or `failure` when it finishes. On the runner both stayed empty for at least 12 s, so the read had not finished and had not failed. The code does not say why. Earlier, when later steps came after Recap, the app also stopped reacting to keys, which fits a stuck or very slow read, but I did not capture a sample or a log to prove it. Verdict: unresolved, and it is a good thing to retest on a Windows build with a seeded store.

---

## Part 2. UI/UX map (for the Windows implementation)

Everything below is taken from the spec and source, and the items marked "seen" were also confirmed in runner screenshots. Windows ideas are labelled as suggestions: they are mine, not from the repo, and not tested.

### 2.1 Product model in one paragraph

A local work log with five surfaces: a menu-bar **mark**, a **panel** under it, a global **capture bar**, a **window** with five sections plus Inbox and Settings, and **sheets** for plan and wrap-up. The CLI and the app share one SQLite file. Entries have one origin that never changes: observed, collected, agent, self. Nothing leaves the machine.

### 2.2 Global shortcuts and key map

| Where | Keys |
|---|---|
| Anywhere | Ctrl+Opt+L capture, Ctrl+Opt+N quick note (capture bar with kind Note), Ctrl+Opt+D discreet mode. Configurable, with a clash message "Ctrl+Opt+L is already used by another app." |
| Panel | typing logs, Up/Down move between log field and tasks, Space ticks, Cmd+Return runs the action, Cmd+O opens Cadence, Esc or click outside closes |
| Capture bar | Return save, Cmd+Return save and keep open, Tab / Shift+Tab move between chips, Backspace on empty removes last chip, Up edits last entry, Esc close |
| Sheets | Cmd+Return primary, Esc close; wrap-up adds D done, M move to tomorrow, X drop |
| Window | Cmd+1..5 sections, Cmd+, Settings, Left/Right previous or next day (or page a recap), Cmd+F search log, Cmd+E export proof, Cmd+O from panel |
| Windows suggestion | Map Cmd to Ctrl, Option to Alt (Ctrl+Alt+L may clash with some layouts; make it configurable as the spec already requires), use RegisterHotKey for globals |

### 2.3 The mark (tray icon)

- 18 pt circle. Five channels: water (resolved over planned tasks), ring style (plain 1.2 pt, thick 1.7 pt, dashed, dotted, faint 45%, open top, broken), arcs (notch top = wrap-up, ears = on call, left half = yesterday), centre (dot = needs you, hollow = nothing logged), solid disc (sealed; hollow cut = late addition; "!" cut = problem).
- State to look (SPEC 4.1): first run faint ring lilac dot; first sync dotted lilac; still learning faint ring lilac water; morning not planned ring amber dot; planned thick blue ring; in rhythm ring coral water; more than usual thick ring coral; fewer than usual soft sage water; plan settled blue-green water; wrap-up due coral water with amber notch; sealed solid blue-green; edited after wrap-up solid with hollow cut; yesterday open ring with amber left half; closed unsealed dashed amber half; on call teal with ears; leave dashed ink; sick dashed with hollow centre; holiday dashed rose dot; weekend dashed faint ink (seen); paused ring open at top, water 40%; source behind broken ring; nothing logged hollow centre amber; store problem red solid "!" (seen); discreet ring only ink (seen).
- State priority (SPEC 5.2): store problem, paused, sealed, yesterday open, leave/weekend, first run / learning, source behind, on call, wrap-up due, nothing logged, plan settled, planned, more/usual/fewer.
- Interactions: click toggles the panel; right-click shows the native menu (items listed in 1.1); hover lifts ring from 55% to 90% and shows a one-sentence tooltip; tick animates water over 300 ms; state crossfade 450 ms; seal closes into a disc over 600 ms; attention breathes 3 times (1.6 s each) then holds. Reduce Motion makes all of it instant.
- Windows suggestion: a tray icon (Shell_NotifyIcon) has no right-click and click symmetry problems, but 16 px icons need a simplified drawing. Draw the mark from a pure state description, as the original does, so each state can be snapshot tested. Animated states must be redrawn by a timer.

### 2.4 Panel (seen)

340 pt wide glass panel under the mark, built at launch and kept warm (under 100 ms). Non-activating, so the user's editor keeps focus.
Top to bottom: header (Tempo 44 pt, headline, one line such as "Nothing expected today." or "7 items logged since 09:41."); optional note ("Capture paused until 15:00." with Resume); "Today's plan" with count ("0 of 1"), up to 6 tasks and "N more in Today"; log field with the Ctrl+Opt+L hint; one action when needed with Cmd+Return; footer buttons Open Cadence, Insights, Recap, and a Day off menu (Leave, Sick, Holiday), hidden on days off, sealed days and errors.
Rules: done tasks stay in place dimmed so no row moves; ticking logs the task and the count reads "Logged, 3 of 5" with Undo for 4 s inside the count so height never changes.
Action by day: first run "Finish setting up"; morning no plan "Plan your day"; yesterday open "Plan today"; wrap-up due "Wrap up" or "Wrap up, 2 open"; nothing logged "Seal as empty"; sealed "See last week's recap"; days off none (Working after all link); paused Resume above plan; source behind last sync note; store problem log field disabled with reason.

### 2.5 Capture bar (seen)

Floating glass bar like Spotlight, centered, ~620 by 117 px at 1024 by 768. App icon at left, one text field, a return glyph button at right. Under it a row of chips and a hint line.
- Empty: placeholder "What did you do? Try: merged ACME-4821 retry fix @14:30", one chip "kind Note", hint "Tab moves between chips. Click a chip to change it. Saved as logged by you."
- Typed: chips appear live: kind (coloured dot plus name), ticket (key plus "assigned" or "self-initiated"), duration, tag, time, link, quantity.
- Parser tokens (deterministic): ticket regex `\b[A-Z][A-Z0-9]{1,9}-\d{3,8}\b` (self-initiated when digits are all zero); PR or ticket URL becomes a link chip; kind verbs (reviewed, merged, shipped, opened a PR, fixed, raised, challenged, led, attended, helped, paged, prototyped, wrote/drafted/RFC/ADR ...); time `@10:30`, `at 3pm`, `yesterday`, `mon`, `27 oct` (past days marked backfilled); duration `~2h`, `45m`, `for 1h30`; count `3 reviews`; tag `#word`. Empty save says "Write a few words first, and I will work out the rest."
- Saves as origin "self". Duplicate of a collector entry offers Link them or Log separately.
- Windows suggestion: a topmost layered window with acrylic or Mica backdrop; implement the parser as a pure module (the original runs it on Linux CI) and share test cases.

### 2.6 Sheets (code only)

One width 540 and one top edge. Morning plan: "What matters today?", three groups (carried over ticked by default, suggested from sources with reason, added by you), add field, note "You usually plan 3 to 5", Later / Start the day (Cmd+Return). Wrap-up has a step bar: (1) each open task: Done D, Move to tomorrow M (reason chip: Reprioritised, Blocked, Too big, Waiting on someone), Drop it X; (2) "Anything else today?" tiles (Led a meeting, Challenged a decision, Mentored someone, Handled an incident), tap counts, press and hold adds a note, unset shows "-"; (3) "Ready to close": "4 of 5 done, and 9 items logged", stand-up preview, "Copy stand-up and seal" (default) or "Seal only". "Not yet" closes at any step and keeps answers. Seal plays a 1.4 s sweep, "Sealed. Everything is accounted for.", the ring.closed sound and a haptic. Stand-up text ends with a witness code `cadence <16 hex>`.

### 2.7 Window

Frame: rounded window about 1022 by 674 in the run, toolbar at top with traffic-light buttons at left, centred segmented control (Today, Log, Insights, Recap, Proof; active segment filled grey), at right an Inbox button (badge shows count) and a gear for Settings. Tooltip on the control: "Today, Log, Insights, Recap and Proof: Cmd+1 to Cmd+5". Layouts: full, 900, 680 wide, compact under 480 (text wraps, Tempo steps aside). All sections start at the same left and right edge and the scrollbar gutter is always reserved so nothing shifts when switching.
Banner under the toolbar when notifications are denied (seen): title, one line, buttons Open System Settings and Not now.

**Today (seen weekend variant).** Hero card, 24 pt radius, coloured by day state (mint for weekend), with date label, large headline, two-line sentence, Tempo mascot at right. Below: two cards in a row, "This week / You sealed / 0 of 5 workdays / Days off are never counted against you" and "If something came up / Log it, and it is marked as a day-off entry" with a text field and Log button. Workday variant (code only): rhythm band, plan card with tickable rows and the day's action, Delivery, Reviews, Day length, Beyond the plan, Found today, Log something; still-learning progress dots toward 10 workdays and 20 for first sync; "Wrap up Wednesday" card when yesterday is open.

**Log (seen).** Title "Everything, in order.", search field top right, filter chips in two groups (kind: All, Delivery, Review, Initiative, Ownership, Leadership, AI; origin: Observed, Collected, Agent, Self). Day group headings ("Today", "Thu, Oct 29"). Rows 40 pt, one line: monospace time, coloured kind dot, title, right-aligned origin label, link icon when linked, ticket pill in mono. Entry opens a detail with origin and every version with time and actor (edits add versions). "Nothing matches." offers Clear filters.

**Insights (seen top).** Segmented Week / Month / Cycle, headline sentence, then chapter cards each with: label, big number, claim, comparison, picture, "Show table" twin. Chapters: Plan (plan weeks bars), Streak (road), Consistency (calendar), Delivery (split bar), Reviews (week bars), Beyond the plan (strata), Slipped (reason bars), Day shape (usual start and end), AI (tiles). Under 15 workdays it says "Your patterns are still forming." No trend from fewer than three points; unknown prints "-", never 0.

**Recap (code only).** Cards for last full week, this month, cycle, "Since my last 1:1" with a date picker, plus earlier recaps; each opens a story pager of about 5 frames on deep colour worlds with a Tempo pose per frame, paged with arrow keys or Back and Next, copy as plain text or Markdown. Frame sentences are computed from templates and thresholds. Optional on-device smoothing of wording where Apple Intelligence exists.

**Proof (seen top).** Title "Your December, ready to hand over."; "Check a file" button top right; left card "Coverage: This file covers 0 sealed workdays", range presets, rows by export policy; right card "What your manager sees" preview list with "Export and check" button and a caveat line; below (not seen): codes you copied, what leaves this Mac.

**Inbox (seen empty).** Heading "Inbox", centred mascot, "All clear. Nothing to review." and the line about agents, dictation and backfill. Populated: each proposal shows origin and why, with Accept, Edit, Dismiss, Accept all; proposals count for nothing until accepted.

**Settings (seen General).** Left list of 8 panes (General, Reminders, Capture, Sources, Tickets, Privacy, Data, About), right a card of 44 pt rows with toggles and a segmented control. General rows as listed in 1.4. Reminders: time chips 16:00, 17:30, 18:00 and an Add time picker (code). Sources: each collector with its exact command, last run, Approve / Run now / Details (code). About shows the app's entitlements and "Network calls by this app: None" (code).

### 2.8 First run (code only)

Six steps on the lilac world, each with a Tempo pose, each useful without optional parts: Welcome ("Get started"); Your data (where the log lives and FileVault state: on, off, unknown); GitHub (approve the exact command or skip); Claude Code (run `cadence setup claude-code --apply` or skip); History (import earlier data labelled backfilled, or skip); Permissions (open at login, reminders; primary "Finish"). Controls: Back, Skip for now, primary with Cmd+Return.

### 2.9 Failure states (code, SPEC 4.6)

Each failure says what happened, what is safe, one primary action: store busy (Try again, Copy my text); sandbox denied (Show the folder, Run cadence doctor); newer schema (See update steps, Quit); disk full (Try again, Copy my text); corrupt or broken chain (Restore from backup, Show the damaged file); collector failing (Run it now, Open Sources); notifications denied (seen). Store problem uses the red disc mark.

### 2.10 Design tokens to carry over

- Materials: floating chrome is glass (solid when Reduce Transparency); hero is full-bleed colour world in a 24 pt card; content is matte cards on canvas with no shadows; buttons are capsules (primary ink on canvas, quiet on track).
- Colour: OKLCH accents at one lightness (0.56 light, 0.80 dark; contrast modes 0.49 and 0.87): coral, sage, blue, green, amber, teal, lilac, rose, red. Red only for real problems; quieter days are never amber or red.
- Type: rounded heavy numerals (58, 44, 38, 28, 22), body 14 or 15, labels 11 caps tracked, monospace 12 for tickets and times. Sizes only from 11, 12, 13, 14, 15, 18, 22, 28, 34, 38, 44, 58, 68. Windows suggestion: Segoe UI Variable (rounded numerals need a bundled rounded font; the original bundles Geist Mono for tickets).
- Space 4 pt grid (2 4 6 8 12 16 20 24 32 40 48); radii 24, 16, 12, 8, full; control heights 40 / 32 / 28 / 24 / 20; rows 40 (tasks, log), 44 (settings), 36 (found items); sheets 540 wide.
- Copy: sentence case, no dashes in the interface, unknown is "-", never "score" or "missed", "Behind" only for data sources, weeks start Monday.
- Motion: press 120 ms, panel and sheet open 180 ms, colour world 450 ms, task tick 220 ms spring, entry 420 ms spring, seal 1400 ms, recap tiles 360 ms staggered. Reduce Motion: end states only.
- Sounds (D major pentatonic, under 700 ms): day.start, capture.saved, plan.committed, ring.closed, streak.milestone (5, 10, 20, 50, 100, 200), agent.logged. Levels Off, Subtle (default, 9 dB under Full), Full. Muted Mac plays nothing.
- Accessibility: every mark state has a spoken line; identity never by colour alone; charts have table twins; Increase Contrast, Reduce Transparency, Reduce Motion, Differentiate Without Colour are all designed.

### 2.11 Notifications (code)

Counts, never titles, by default (titles opt-in). Plan reminder (day start plus 2 min; Plan now, In 30 min, Skip today), wrap-up reminder (default 17:30; Wrap up, In 30 min), inbox, and source-behind ("GitHub has not synced for 3 hours. Everything else keeps working." Open Sources). Never mention the streak. Windows suggestion: toast notifications with the same actions.

---

## Part 3. What is not verified (short list)

1. Recap content and why it stayed blank.
2. First-run six steps (never reached; red store-problem mark with an empty store).
3. Wrap-up and plan sheets, sealing, workday day states, panel actions (the runner clock was a weekend).
4. Keyboard shortcuts Cmd+1..5, Cmd+, Cmd+E, Cmd+F, arrows, Cmd+O, Shift+Tab, Up-to-edit, chip removal.
5. Insights chapters below Plan and Streak, Proof lower half and the export button, Inbox with items, entry detail and history.
6. Settings panes other than General.
7. Discreet mode effect on titles, tooltips, animations, hover.
8. Collectors, MCP, hooks, notifications, sound, login item, widget, App Intents.

Suggested next test run if wanted: set a workday date (for example with a fake-clock tool) so the plan and wrap-up sheets appear, scroll Insights and Proof, open every Settings pane, and capture the Recap read with the app log to see why it stalls.

Evidence files: run 47630345039 artifact (shots 01 to 46, proof.txt, cli.txt, screen.mp4, cadence-window.mp4, 11-cli-today-after.txt).
