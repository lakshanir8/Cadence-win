# windows-shell

Tray icon, global hotkey, startup entry, balloon notification and sound for the unofficial Cadence Windows port. Rust, plain Win32 through `windows-sys` (MIT or Apache-2.0). No network code.

## Status (honest)

| Item | State |
|---|---|
| Portable logic (hotkey parser, config, notice files, data folder) | Unit tests pass on Linux (7 tests) |
| Win32 code (tray, hotkey, registry startup, balloon, beep) | Type-checks with `cargo check --target x86_64-pc-windows-gnu` on Linux. **Compiles and builds on a Windows runner; behaviour never seen on a desktop.** |
| Windows CI (windows-latest) | Run 47411931320: unit tests, release build and `cadencewin-shell.exe --help` succeeded. The tray, hotkey, startup entry and toast were **not exercised** (no interactive desktop in CI). Untested by hand. |

## Behaviour

- Tray icon with a menu: Open Cadence, Sound (toggle), Start at login (toggle), Quit. Double-click opens the app. The icon is the stock Windows application icon for now.
- Global hotkey, default `Ctrl+Alt+L` (as upstream). It writes `shell\events\hotkey-<ms>.txt` and, when `app_exe` is set, starts that program. If another program owns the hotkey a balloon says so.
- Startup entry: `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`, value `CadenceWin Shell`. Command line: `--install-startup`, `--remove-startup`, or the tray toggle. No admin rights.
- Toast: any other process (the container app or the helper) drops a text file `shell\notify\*.txt` into the data folder: first line is the title, the rest is the message. The shell polls every 2 seconds, shows a balloon notification, plays the system sound and deletes the file. A balloon is used (not WinRT toast) so that no registration or packaging is needed; Windows 10/11 shows it as a toast.
- Settings file `shell\config.txt`: `hotkey=`, `sound=on|off`, `app_exe=`.
- One instance only (named mutex).

Data folder: `%LOCALAPPDATA%\CadenceWin`, override with `CADENCEWIN_DATA`.

## Build

```
cd windows-shell
cargo test                                   # portable logic, any OS
cargo check --target x86_64-pc-windows-gnu   # type-check from Linux
cargo build --release                        # on Windows
```

## Not done

- Custom icon and `.ico` resource.
- Toast action buttons (needs WinRT and an app identity).
- Reading the hotkey change without a restart.
