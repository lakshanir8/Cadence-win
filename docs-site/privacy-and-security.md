---
title: Privacy and security
layout: default
nav_order: 6
---

<!-- prettier-ignore-start -->
# Privacy and security
{: .no_toc }
<!-- prettier-ignore-end -->

<p class="fs-6 fw-300">
What Cadence keeps, what it never reads, and which safety claims are proven on Windows.
</p>

<!-- prettier-ignore -->
1. TOC
{:toc}

## What it keeps

Counts, timestamps and titles that you can see and edit.

## What it never collects

These come from `docs/PRIVACY.md` and SPEC section 13.

- Keystrokes, key counts and mouse movement. Presence uses idle seconds only.
- App names, window titles, URLs, browser history and screenshots.
- Message or email content from any tool.
- Prompts, AI responses, code, diffs and PR bodies. Working folders become project aliases.
- Other people's names or logins.

## Permissions on Windows

| Permission | Needed |
|---|---|
| Admin rights | No, for normal use |
| Notifications | Yes, for the wrap-up reminder toast |
| Start at login | Only if you tick it. Off by default |
| Network | The app should have none. See below |

## No network: what is and is not proven

The Mac app is sandboxed with no network entitlement. The Windows plan is an
AppContainer without the `internetClient` capability.

> This is **not proven** for this app. ARCHITECTURE section 4 excludes WebView2
> because of an AppContainer problem, and a test must pass before the claim is made.
> Until then, do not rely on "nothing leaves your machine" for the Windows app.
{: .unproven }

The helper that runs `gh` and other collectors has network access by design, as it
does upstream.

The one other network use is the **optional update check** (off by default, tray menu "Check for
updates"). It is a single plain GET to the GitHub releases API at most once a day, made by the system
`curl.exe`, notify only. See [Install, updates and performance](install-update-and-performance).

## Secrets

Collector tokens go in Windows Credential Manager through `cadence secret`. A fixed
set of names is used, and `--value` can be left out so the secret is read from
standard input and stays out of the process list.

> Save, read back, overwrite and delete on a real Credential Manager passed in CI
> run 47941294028.
{: .proven }

## Unsigned builds

The executables are not code signed, and no installer is notarized or signed.
Windows SmartScreen will warn. Check the SHA256 hashes in
[Getting started](getting-started#check-the-files) before you run a build.

## Reporting a problem

See `SECURITY.md` in the repository.
