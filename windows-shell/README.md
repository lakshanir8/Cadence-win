# windows-shell

A native Windows window around WebView2. The Cadence web UI (`web/dist`) is embedded in the exe and served from a
custom protocol, so the app loads nothing from the network. Free: wry and tao are MIT/Apache-2.0, WebView2 ships with Windows 10/11.

Build: `cd web && npm ci && npm run build`, then `cd windows-shell && cargo build --release`.
`cadence-shell.exe --smoke FILE` writes FILE once the page has loaded, then exits (used by CI).

Status: type-checks for x86_64-pc-windows-gnu. Run result comes from the windows-shell-ci workflow. Not wired to the cadence CLI yet.
Open question: ARCHITECTURE.md section 4 excludes WebView2 because of an AppContainer bug; the CI job runs the AppContainer probe to measure it.
