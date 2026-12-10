---
title: Testing
layout: default
nav_order: 8
has_children: true
---

# Testing

Three layers, from most to least automatic.

| Layer | What it is | Where |
|---|---|---|
| Automated CI | Swift unit and CLI tests, then a Windows runner starts the real app on a real store and checks it. | [Automated CI](automated-ci) |
| End-to-end by hand | You run the same journeys on your own machine with a throwaway store. A to Z, with expected results. | [End-to-end testing](end-to-end) |
| Manual state tests | The tray states CI could not reach. | [Manual state tests](manual-state-tests) |

## What "proven" means here

Proven means a green GitHub Actions run on a Windows runner, named by its run id. A
skipped test is not a passed test. A feature that is written but not run is called
not proven. No one has yet watched a person run the app on a real desktop, so your
runs add evidence CI cannot.

The latest full green run is 47976589133 (commit 848040e). See [Parity and proof](../parity).
