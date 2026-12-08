---
title: Parity and proof
layout: default
nav_order: 9
---

<!-- prettier-ignore-start -->
# Parity and proof
{: .no_toc }
<!-- prettier-ignore-end -->

<p class="fs-6 fw-300">
What matches the Mac app, what is proven, and what is not.
</p>

<!-- prettier-ignore -->
1. TOC
{:toc}

The full table is `docs/parity/parity.csv` (64 rows), with the module map in
`docs/parity/mac-windows-module-map.md` and the report in `docs/PROOF-REPORT.md`.

## Proven in CI

| Claim | Run |
|---|---|
| Both jobs green, standalone app artifact verified | 47976589133 |
| 24 of 24 tray mark images reach the tray | 47966079107 |
| 16 of 24 states chosen from real store data | 47955288084, 47966079107 |
| Failure surface on a damaged store, 6 of 6 checks | 47966079107 |
| Credential Manager secret round trip | 47941294028 |
| Real-store click-through (page to cadence.exe to SQLite and back) | 47966079107 |
| `plan edit` and `plan move` | 47638388966 |
| Presence from the System event log | 47665257372 |

## Not proven

- Eight mark states from real data: see [The 24 mark states](mark-states).
- The no-network guarantee (AppContainer). See [Privacy and security](privacy-and-security).
- The NSIS installer, code signing, and any run by a person on a real desktop.
- 27 Swift tests are skipped on Windows (`docs/WINDOWS-SKIPPED-TESTS.md`).
- Some modules live on sibling branches and are not merged into `ws/win-app`: the housekeeping UI, the presence pipeline UI, the logic module and the UI tests.

## Pixel parity

Measured only by the pixel-diff harness: web mean 88.1% over 64 comparisons (report
`docs/parity/pixel-report-2026-12-07.txt`). Fonts differ (SF Pro cannot be used on
Windows), so 100% is not reachable.

## Replaced by design

| macOS | Windows |
|---|---|
| Keychain | Windows Credential Manager |
| pmset power log | System event log |
| launchd agent | Task Scheduler task |
| FileVault check | BitLocker line |
| SheetController | The web sheets, documented in the module map |
