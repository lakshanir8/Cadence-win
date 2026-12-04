//! CadenceWin shell: tray icon, global hotkey, startup entry, balloon toast and sound.
//! Plain Win32 through `windows-sys`. No network code. Not yet run on Windows.

#[cfg(not(windows))]
fn main() {
    eprintln!("cadencewin-shell only runs on Windows. (Portable logic is tested with `cargo test`.)");
    std::process::exit(2);
}

#[cfg(windows)]
fn main() {
    win::run();
}

#[cfg(windows)]
mod win {
    use cadencewin_shell::*;
    use std::os::windows::ffi::OsStrExt;
    use std::path::PathBuf;
    use std::ptr::{null, null_mut};
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::sync::OnceLock;
    use windows_sys::Win32::Foundation::*;
    use windows_sys::Win32::System::Diagnostics::Debug::MessageBeep;
    use windows_sys::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows_sys::Win32::System::Registry::*;
    use windows_sys::Win32::System::Threading::CreateMutexW;
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::*;
    use windows_sys::Win32::UI::Shell::*;
    use windows_sys::Win32::UI::WindowsAndMessaging::*;

    const WM_TRAY: u32 = WM_APP + 1;
    const ID_OPEN: usize = 1001;
    const ID_SOUND: usize = 1002;
    const ID_STARTUP: usize = 1003;
    const ID_QUIT: usize = 1004;
    const TIMER_POLL: usize = 1;
    const HOTKEY_ID: i32 = 1;
    const RUN_KEY: &str = "Software\\Microsoft\\Windows\\CurrentVersion\\Run";
    const RUN_NAME: &str = "CadenceWin Shell";

    static SOUND: AtomicBool = AtomicBool::new(true);
    static DIRS: OnceLock<Dirs> = OnceLock::new();
    static CONFIG: OnceLock<Config> = OnceLock::new();
    static TASKBAR_CREATED: OnceLock<u32> = OnceLock::new();

    struct Dirs {
        shell: PathBuf,
    }

    fn w(s: &str) -> Vec<u16> {
        std::ffi::OsStr::new(s).encode_wide().chain(Some(0)).collect()
    }

    fn startup_enabled() -> bool {
        unsafe { RegGetValueW(HKEY_CURRENT_USER, w(RUN_KEY).as_ptr(), w(RUN_NAME).as_ptr(), RRF_RT_REG_SZ, null_mut(), null_mut(), null_mut()) == 0 }
    }

    fn set_startup(on: bool) -> bool {
        unsafe {
            if on {
                let exe = match std::env::current_exe() {
                    Ok(e) => e,
                    Err(_) => return false,
                };
                let val = w(&format!("\"{}\"", exe.display()));
                let mut key: HKEY = null_mut();
                if RegCreateKeyExW(HKEY_CURRENT_USER, w(RUN_KEY).as_ptr(), 0, null(), 0, KEY_SET_VALUE, null(), &mut key, null_mut()) != 0 {
                    return false;
                }
                let rc = RegSetValueExW(key, w(RUN_NAME).as_ptr(), 0, REG_SZ, val.as_ptr() as *const u8, (val.len() * 2) as u32);
                RegCloseKey(key);
                rc == 0
            } else {
                let rc = RegDeleteKeyValueW(HKEY_CURRENT_USER, w(RUN_KEY).as_ptr(), w(RUN_NAME).as_ptr());
                rc == 0 || rc == ERROR_FILE_NOT_FOUND
            }
        }
    }

    fn nid(hwnd: HWND) -> NOTIFYICONDATAW {
        let mut n: NOTIFYICONDATAW = unsafe { std::mem::zeroed() };
        n.cbSize = std::mem::size_of::<NOTIFYICONDATAW>() as u32;
        n.hWnd = hwnd;
        n.uID = 1;
        n
    }

    fn add_tray(hwnd: HWND) {
        unsafe {
            let mut n = nid(hwnd);
            n.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP;
            n.uCallbackMessage = WM_TRAY;
            n.hIcon = LoadIconW(null_mut(), IDI_APPLICATION);
            fill_utf16(&mut n.szTip, "Cadence (unofficial Windows port)");
            Shell_NotifyIconW(NIM_ADD, &n);
        }
    }

    fn toast(hwnd: HWND, title: &str, msg: &str) {
        unsafe {
            let mut n = nid(hwnd);
            n.uFlags = NIF_INFO;
            n.dwInfoFlags = NIIF_INFO;
            fill_utf16(&mut n.szInfoTitle, title);
            fill_utf16(&mut n.szInfo, msg);
            Shell_NotifyIconW(NIM_MODIFY, &n);
        }
        if SOUND.load(Ordering::Relaxed) {
            unsafe { MessageBeep(MB_ICONASTERISK) };
        }
    }

    fn open_app() {
        let d = DIRS.get().unwrap();
        let ms = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis()).unwrap_or(0);
        let ev = d.shell.join("events");
        let _ = std::fs::create_dir_all(&ev);
        let _ = std::fs::write(ev.join(format!("hotkey-{ms}.txt")), "open-panel\n");
        let exe = &CONFIG.get().unwrap().app_exe;
        if !exe.is_empty() {
            let _ = std::process::Command::new(exe).spawn();
        }
    }

    fn poll_notices(hwnd: HWND) {
        let dir = DIRS.get().unwrap().shell.join("notify");
        let Ok(rd) = std::fs::read_dir(&dir) else { return };
        let mut files: Vec<_> = rd.flatten().map(|e| e.path()).filter(|p| p.extension().map_or(false, |x| x == "txt")).collect();
        files.sort();
        for p in files.into_iter().take(5) {
            if let Ok(text) = std::fs::read_to_string(&p) {
                if let Some(n) = parse_notice(&text) {
                    toast(hwnd, &n.title, &n.message);
                }
            }
            let _ = std::fs::remove_file(&p);
        }
    }

    unsafe fn show_menu(hwnd: HWND) {
        let menu = CreatePopupMenu();
        let hk = &CONFIG.get().unwrap().hotkey;
        AppendMenuW(menu, MF_STRING, ID_OPEN, w(&format!("Open Cadence\t{hk}")).as_ptr());
        let sflag = if SOUND.load(Ordering::Relaxed) { MF_CHECKED } else { MF_UNCHECKED };
        AppendMenuW(menu, MF_STRING | sflag, ID_SOUND, w("Sound").as_ptr());
        let tflag = if startup_enabled() { MF_CHECKED } else { MF_UNCHECKED };
        AppendMenuW(menu, MF_STRING | tflag, ID_STARTUP, w("Start at login").as_ptr());
        AppendMenuW(menu, MF_SEPARATOR, 0, null());
        AppendMenuW(menu, MF_STRING, ID_QUIT, w("Quit").as_ptr());
        let mut pt = POINT { x: 0, y: 0 };
        GetCursorPos(&mut pt);
        SetForegroundWindow(hwnd);
        TrackPopupMenu(menu, TPM_RIGHTBUTTON, pt.x, pt.y, 0, hwnd, null());
        DestroyMenu(menu);
    }

    unsafe extern "system" fn wndproc(hwnd: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
        match msg {
            WM_HOTKEY if wp as i32 == HOTKEY_ID => {
                open_app();
                0
            }
            WM_TRAY => {
                let ev = (lp as u32) & 0xFFFF;
                if ev == WM_RBUTTONUP || ev == WM_CONTEXTMENU {
                    show_menu(hwnd);
                } else if ev == WM_LBUTTONDBLCLK {
                    open_app();
                }
                0
            }
            WM_COMMAND => {
                match wp & 0xFFFF {
                    ID_OPEN => open_app(),
                    ID_SOUND => SOUND.store(!SOUND.load(Ordering::Relaxed), Ordering::Relaxed),
                    ID_STARTUP => {
                        let want = !startup_enabled();
                        if !set_startup(want) {
                            toast(hwnd, "Cadence", "Could not change the startup entry.");
                        }
                    }
                    ID_QUIT => {
                        DestroyWindow(hwnd);
                    }
                    _ => {}
                }
                0
            }
            WM_TIMER if wp == TIMER_POLL => {
                poll_notices(hwnd);
                0
            }
            WM_DESTROY => {
                let n = nid(hwnd);
                Shell_NotifyIconW(NIM_DELETE, &n);
                UnregisterHotKey(hwnd, HOTKEY_ID);
                PostQuitMessage(0);
                0
            }
            m if Some(&m) == TASKBAR_CREATED.get() => {
                add_tray(hwnd);
                0
            }
            _ => DefWindowProcW(hwnd, msg, wp, lp),
        }
    }

    pub fn run() {
        let args: Vec<String> = std::env::args().skip(1).collect();
        let base = match data_dir(|k| std::env::var(k).ok()) {
            Some(b) => b,
            None => {
                eprintln!("LOCALAPPDATA is not set");
                std::process::exit(1);
            }
        };
        let shell = base.join("shell");
        let _ = std::fs::create_dir_all(shell.join("notify"));
        let cfg_path = shell.join("config.txt");
        let cfg = match std::fs::read_to_string(&cfg_path) {
            Ok(t) => parse_config(&t),
            Err(_) => {
                let c = Config::default();
                let _ = std::fs::write(&cfg_path, render_config(&c));
                c
            }
        };
        match args.first().map(String::as_str) {
            Some("--install-startup") => {
                println!("{}", if set_startup(true) { "startup entry added" } else { "failed to add startup entry" });
                return;
            }
            Some("--remove-startup") => {
                println!("{}", if set_startup(false) { "startup entry removed" } else { "failed to remove startup entry" });
                return;
            }
            Some("--help") => {
                println!("cadencewin-shell [--install-startup | --remove-startup]\nSettings: {}", cfg_path.display());
                return;
            }
            _ => {}
        }
        SOUND.store(cfg.sound, Ordering::Relaxed);
        let hk = parse_hotkey(&cfg.hotkey);
        let _ = DIRS.set(Dirs { shell });
        let _ = CONFIG.set(cfg);

        unsafe {
            let mutex = CreateMutexW(null(), 0, w("Local\\CadenceWinShell").as_ptr());
            if mutex.is_null() || GetLastError() == ERROR_ALREADY_EXISTS {
                return; // already running
            }
            let hinst = GetModuleHandleW(null());
            let class = w("CadenceWinShellWindow");
            let mut wc: WNDCLASSEXW = std::mem::zeroed();
            wc.cbSize = std::mem::size_of::<WNDCLASSEXW>() as u32;
            wc.lpfnWndProc = Some(wndproc);
            wc.hInstance = hinst;
            wc.lpszClassName = class.as_ptr();
            if RegisterClassExW(&wc) == 0 {
                std::process::exit(1);
            }
            let tc = RegisterWindowMessageW(w("TaskbarCreated").as_ptr());
            let _ = TASKBAR_CREATED.set(tc);
            let hwnd = CreateWindowExW(0, class.as_ptr(), w("CadenceWin Shell").as_ptr(), 0, 0, 0, 0, 0, HWND_MESSAGE, null_mut(), hinst, null());
            if hwnd.is_null() {
                std::process::exit(1);
            }
            add_tray(hwnd);
            match hk {
                Ok(h) => {
                    if RegisterHotKey(hwnd, HOTKEY_ID, h.modifiers | MOD_NOREPEAT, h.vk) == 0 {
                        toast(hwnd, "Cadence", &format!("Hotkey {} is already used by another program.", CONFIG.get().unwrap().hotkey));
                    }
                }
                Err(e) => toast(hwnd, "Cadence", &format!("Hotkey not set: {e}")),
            }
            SetTimer(hwnd, TIMER_POLL, 2000, None);
            let mut msg: MSG = std::mem::zeroed();
            while GetMessageW(&mut msg, null_mut(), 0, 0) > 0 {
                TranslateMessage(&msg);
                DispatchMessageW(&msg);
            }
        }
    }
}
