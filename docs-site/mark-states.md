---
title: The 24 mark states
layout: default
nav_order: 4
---

<!-- prettier-ignore-start -->
# The 24 mark states
{: .no_toc }
<!-- prettier-ignore-end -->

<p class="fs-6 fw-300">
What each tray look means, how the core chooses it, and how much of that is proven.
</p>

<!-- prettier-ignore -->
1. TOC
{:toc}

## How a state is chosen

The core picks the state with one pure function, `DayStory` (SPEC section 5.2),
using what the store and the state folder say. `cadence mark --json` prints the
result and the numbers behind it (`items`, `planned`, `resolved`,
`counted_workdays`, `usual_low`, `usual_high`). The tray reads that command.

The first matching rule wins, in this order:

1. Store problem
2. Paused
3. Sealed (or edited after wrap-up if entries arrived after the seal)
4. A previous workday left open (yesterday still open, or closed unsealed)
5. A day off: leave, sick, holiday, weekend
6. First run
7. First sync running
8. Still learning (fewer than 10 counted workdays)
9. A source is behind
10. On call
11. Past the wrap-up reminder: wrap-up due (something planned or logged) or nothing logged
12. Plan settled (every planned task resolved)
13. Morning, not planned, or planned, not started (nothing logged yet)
14. With items logged: more than usual, fewer than usual, or in rhythm, judged against the "usual by now" range

"Usual by now" needs at least 10 counted workdays and grows through the day, so it is
0 to 0 in the early morning.

## The states

| # | Tray look | `mark` state | Chosen from real data in CI |
|---|---|---|---|
| 1 | First run | `first_run` | Yes |
| 2 | First sync running | `first_sync` | No. `cadence mark` never returns it. |
| 3 | Still learning | `learning` | Yes |
| 4 | Morning, not planned | `morning` | Yes |
| 5 | Planned, not started | `planned` | Yes |
| 6 | In rhythm | `in_rhythm` | No |
| 7 | More than usual | `more_than_usual` | Yes |
| 8 | Fewer than usual | `fewer_than_usual` | No |
| 9 | Plan settled | `plan_settled` | Yes |
| 10 | Wrap-up due | `wrap_up_due` | No |
| 11 | Sealed | `sealed` | Yes |
| 12 | Edited after wrap-up | `edited_after_wrap_up` | Yes |
| 13 | Yesterday still open | `yesterday_open` | Yes |
| 14 | A day closed unsealed | `closed_unsealed` | No |
| 15 | On call | `on_call` | Yes |
| 16 | On leave | `leave` | Yes |
| 17 | Off sick | `sick` | Yes |
| 18 | Holiday | `holiday` | Yes |
| 19 | Weekend | `weekend` | Yes (forced Saturday scenario) |
| 20 | Capture paused | `paused` | Yes |
| 21 | A source is behind | `source_behind` | No. `cadence mark` never returns it. |
| 22 | Nothing logged by wrap-up | `nothing_logged` | No |
| 23 | Store problem | `store_problem` | Yes |
| 24 | Discreet mode | (a display mode, not a day state) | No |

> All 24 images reach the real tray (CI run 47966079107). Sixteen states are chosen
> from real store data (runs 47955288084 and 47966079107). The other eight are not.
{: .proven }

> `first_sync` and `source_behind` are a missing feature: the command does not read
> import progress or source freshness yet. The other six need the right time of day
> or history, which the CI runner does not have. Steps to try them are in
> [Manual state tests](testing/manual-state-tests).
{: .unproven }
