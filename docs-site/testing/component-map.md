---
title: Component map and how to check it
layout: default
parent: Testing
nav_order: 4
---

# Component map and how to check it

The macOS build has 234 named UI items under `Sources/CadenceUI`. This page says which of them the Windows build has, and how to check each one. The full list is `docs/parity/components-map.csv` in the repo (one row per Mac item, with the Windows file when there is one).

## What the status words mean

- **Covered**: a Windows component with the same name or a clear counterpart exists in `web/src`. Matched by name and by hand, not by a render comparison.
- **Ported, not wired**: the component exists in `web/src` with the Mac name, but no screen uses it yet.
- **Probable**: the look is drawn inline inside a bigger component, not as its own component.
- **Style type**: a Mac ButtonStyle, ToggleStyle, Layout, Shape or ViewModifier. These become CSS on Windows. They are not counted as components and are not checked one by one.
- **No counterpart seen**: no Windows component found by name. It may live inside a larger one, or it may be missing. Not yet checked.

"Covered" does not mean "looks the same". Looks are measured only by the pixel-diff harness (`web/parity/`).

| Mac group | Items | Covered | Ported, not wired | Probable | Style type | No counterpart seen |
|---|---|---|---|---|---|---|
| CadenceApp | 2 | 2 | 0 | 0 | 0 | 0 |
| CadenceTokenSheet | 9 | 9 | 0 | 0 | 0 | 0 |
| Sheets | 24 | 6 | 0 | 0 | 4 | 14 |
| Insights | 12 | 3 | 0 | 0 | 2 | 7 |
| Charts | 16 | 3 | 0 | 3 | 2 | 8 |
| Panel | 12 | 3 | 0 | 0 | 3 | 6 |
| Tempo | 5 | 3 | 0 | 0 | 1 | 1 |
| Log | 31 | 20 | 3 | 0 | 7 | 1 |
| Tokens | 5 | 2 | 0 | 0 | 2 | 1 |
| Window | 45 | 25 | 0 | 0 | 3 | 17 |
| Capture | 8 | 3 | 0 | 0 | 3 | 2 |
| Settings | 25 | 4 | 0 | 0 | 6 | 15 |
| FirstRun | 5 | 3 | 0 | 0 | 0 | 2 |
| Proof | 20 | 2 | 0 | 0 | 4 | 14 |
| Inbox | 3 | 2 | 0 | 0 | 0 | 1 |
| Recap | 12 | 7 | 0 | 0 | 3 | 2 |
| **All** | **234** | **97** | **3** | **3** | **40** | **91** |

Counted this way the Windows web code has 118 components with a lowercase name (an upper bound), against 234 Mac items.

## How to check one component

1. Find its row in `components-map.csv`. Note the Windows file.
2. Open the matching screen in the demo build: `?screen=<name>` for full screens, `?screen=sheet&kind=plan` or `kind=wrap` for sheets. The names are in `web/src/main.tsx`.
3. Run the pixel harness for that screen: `python web/parity/diff.py`. It compares against the Mac render and writes a report under `docs/parity/`. Read the per-screen number, not the mean.
4. Check states by hand using [Manual state tests](manual-state-tests).
5. Check motion: durations and curves come from the `--m-*` and `--ease` variables in `web/src/tokens.css`. Open the Token Sheet screen and compare each token with the Mac values listed there. With Windows "Show animations" turned off, nothing should animate.
6. Check the tray mark: change the day state and watch the tray icon fade for about 0.45 s. The shell log (`CADENCE_LOG`) shows `crossfade-start` and `crossfade-done frames=15`.

## What cannot match

Mac uses SF Symbols and SF Pro. Windows uses its own SVG redraws and Inter, Nunito and Geist Mono. Window chrome, vibrancy and the menu bar are Windows equivalents, not copies.
