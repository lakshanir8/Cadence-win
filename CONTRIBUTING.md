# Contributing

This is a Windows-only port of Cadence (Apache-2.0). Contributions follow the same licence.

## Ground rules
- Say what is verified. A result counts only when it ran, on the platform named. Windows CI is the source for Windows results. Write "written, not run" for the rest.
- Free and open-source tools only. No paid services, no telemetry, no network calls from the app container.
- Keep the app name in one place: `Sources/CadenceCore/Support/AppIdentity.swift`.
- Small commits. Subject line says what changed and where. Body says how it was checked.
- No secrets in the tree. Scan before every push.
- Update `docs/PORTING.md` and `docs/WORKLOG.md` with every verified fact.

## Branches
See `docs/REPO-STRUCTURE.md`. Work areas live on their own branches (`port/*`, `ws/*`) and come in through pull requests into `integration`, then `main`.

## Checks
- Linux: `swift build --product cadence -j 1`, then `swift test`.
- Windows: the `windows-ci` workflow (`ws/ci-proofs`).
