// Cadence Windows shell. The real app is a tray (notification area) app, like the macOS menu-bar app:
//   * a tray icon whose mark follows the day state (open, inbox, paused, sealed, discreet)
//   * left click toggles the 340 px panel above it, right click opens a menu
//   * Ctrl+Alt+L opens the floating capture bar, Ctrl+Alt+N opens it as a note, Ctrl+Alt+D toggles discreet mode
//     (same mapping as the original macOS app: docs/SPEC.md section 4.8)
//   * the panel's footer buttons open the full screens (Today, Insights, Recap) in their own windows
//   * clicking away or Esc hides the panel or the capture bar
//   * "Start at login" writes the Registry Run key; captures and pauses raise a toast notification
// The UI is the React app (web/dist) embedded in the exe, served from a custom protocol (no network). The page talks
// to Rust through window.ipc.postMessage. If a cadence.exe CLI sits next to this exe, bridge| requests are run
// against it and the answer is posted back to the page.
//
// Flags:
//   --demo                 the old gallery window (1100x800, demo tabs), no tray
//   --e2e FILE             same window with the real-store test (e2e.js); needs cadence.exe beside the exe
//   --smoke FILE           demo window plus the in-page click-through (selftest.js); writes SMOKE-OK or SMOKE-FAIL and exits
//   --selftest FILE        tray mode plus a timed script (panel, marks, bridge, login item), logging each step to
//                          FILE with epoch-ms stamps; real keys and clicks are sent from outside (CI does it)
//   --login-item MODE      print | apply | remove the Registry Run entry, then exit
use global_hotkey::{hotkey::{Code, HotKey, Modifiers}, GlobalHotKeyEvent, GlobalHotKeyManager, HotKeyState};
use include_dir::{include_dir, Dir};
use std::borrow::Cow;
use std::io::Write;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tao::{
    dpi::{LogicalSize, PhysicalPosition},
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoop, EventLoopBuilder, EventLoopProxy, EventLoopWindowTarget},
    window::{Window, WindowBuilder, WindowId},
};
#[cfg(windows)]
use tao::platform::windows::{WindowBuilderExtWindows, WindowExtWindows};
use tray_icon::{
    menu::{CheckMenuItem, Menu, MenuEvent, MenuItem, PredefinedMenuItem},
    Icon, MouseButton, MouseButtonState, TrayIcon, TrayIconBuilder, TrayIconEvent,
};
use wry::{
    http::{header::CONTENT_TYPE, Response},
    WebView, WebViewBuilder,
};

mod update_check;

static UI: Dir<'static> = include_dir!("$CARGO_MANIFEST_DIR/../web/dist");

const PANEL_W: f64 = 340.0;
const PANEL_H: f64 = 580.0;
const CAPTURE_W: f64 = 668.0; // 620 bar + shadow margin
const CAPTURE_H: f64 = 320.0;

#[cfg(windows)]
mod win {
    pub type Hwnd = *mut core::ffi::c_void;
    pub type Hrgn = *mut core::ffi::c_void;
    #[link(name = "user32")]
    extern "system" {
        pub fn SetWindowRgn(hWnd: Hwnd, hRgn: Hrgn, bRedraw: i32) -> i32;
    }
    #[link(name = "gdi32")]
    extern "system" {
        pub fn CreateRoundRectRgn(x1: i32, y1: i32, x2: i32, y2: i32, w: i32, h: i32) -> Hrgn;
    }
    #[link(name = "dwmapi")]
    extern "system" {
        pub fn DwmSetWindowAttribute(hwnd: Hwnd, attr: u32, pv: *const core::ffi::c_void, cb: u32) -> i32;
    }
}

/// Round the window's corners: DWM corner preference where it exists (Windows 11+), plus a rounded region as a
/// clip on every version. The page itself draws a 24 px radius card on a transparent background.
#[cfg(windows)]
fn round_corners(window: &Window) {
    let hwnd = window.hwnd() as *mut core::ffi::c_void;
    let size = window.outer_size();
    let (w, h) = (size.width as i32, size.height as i32);
    unsafe {
        let pref: u32 = 2; // DWMWCP_ROUND
        let _ = win::DwmSetWindowAttribute(hwnd, 33, &pref as *const u32 as *const core::ffi::c_void, 4);
        let rgn = win::CreateRoundRectRgn(0, 0, w + 1, h + 1, 48, 48);
        if !rgn.is_null() {
            let _ = win::SetWindowRgn(hwnd, rgn, 1); // the system owns the region after this call
        }
    }
}
#[cfg(not(windows))]
fn round_corners(_window: &Window) {}

#[cfg(windows)]
fn toast(title: &str, body: &str) -> Result<(), String> {
    use winrt_notification::{Duration as TDuration, Toast};
    Toast::new(Toast::POWERSHELL_APP_ID)
        .title(title)
        .text1(body)
        .duration(TDuration::Short)
        .show()
        .map_err(|e| e.to_string())
}
#[cfg(not(windows))]
fn toast(_title: &str, _body: &str) -> Result<(), String> { Err("not windows".into()) }

#[cfg(windows)]
fn login_item_get() -> bool {
    winreg::RegKey::predef(winreg::enums::HKEY_CURRENT_USER)
        .open_subkey("Software\\Microsoft\\Windows\\CurrentVersion\\Run")
        .and_then(|k| k.get_value::<String, _>("Cadence"))
        .is_ok()
}
#[cfg(not(windows))]
fn login_item_get() -> bool { false }

#[cfg(windows)]
fn login_item_set(on: bool) -> Result<(), String> {
    use winreg::enums::HKEY_CURRENT_USER;
    let hkcu = winreg::RegKey::predef(HKEY_CURRENT_USER);
    let (k, _) = hkcu.create_subkey("Software\\Microsoft\\Windows\\CurrentVersion\\Run").map_err(|e| e.to_string())?;
    if on {
        let exe = std::env::current_exe().map_err(|e| e.to_string())?;
        k.set_value("Cadence", &exe.to_string_lossy().to_string()).map_err(|e| e.to_string())
    } else {
        k.delete_value("Cadence").map_err(|e| e.to_string())
    }
}
#[cfg(not(windows))]
fn login_item_set(_on: bool) -> Result<(), String> { Err("not windows".into()) }

/// The tray mark, following the day state the panel reports.
#[derive(Clone, Copy, Debug, PartialEq)]
enum Mark {
    Ready,
    Open,
    Inbox,
    Paused,
    Sealed,
    Discreet,
}

#[derive(Debug)]
enum Ev {
    Tray(TrayIconEvent),
    Menu(MenuEvent),
    Hotkey(GlobalHotKeyEvent),
    TogglePanel,
    HideCapture,
    CycleMark(Mark),
    CopyDiag,
    BridgeTest,
    LoginPrint,
    LogTrayRect(&'static str),
    Script(&'static str),
    Ipc(String),
    MarkFrame(u64, Mark, Mark, u32, u32),
    Update(String, String),
    Quit,
}

fn mime(path: &str) -> &'static str {
    match path.rsplit('.').next().unwrap_or("") {
        "html" => "text/html; charset=utf-8",
        "js" => "text/javascript",
        "css" => "text/css",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "mp3" => "audio/mpeg",
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "ttf" => "font/ttf",
        "json" => "application/json",
        _ => "application/octet-stream",
    }
}

fn serve(path: &str) -> Response<Cow<'static, [u8]>> {
    let mut path = path.trim_start_matches('/').to_string();
    if path.is_empty() {
        path = "index.html".into();
    }
    // The built UI lives under /cadence-ui/ on the demo site; accept both.
    let path = path.strip_prefix("cadence-ui/").unwrap_or(&path).to_string();
    match UI.get_file(&path) {
        Some(f) => Response::builder().header(CONTENT_TYPE, mime(&path)).body(Cow::Borrowed(f.contents())).unwrap(),
        None => Response::builder().status(404).body(Cow::Borrowed(&b"not found"[..])).unwrap(),
    }
}

/// The real store: the page POSTs a JSON array of arguments to /__cli, this runs the cadence.exe that sits next to
/// the shell (or the one named by CADENCE_CLI) with argv only and answers {"code":..,"out":..,"err":..}.

fn run_cli(args: &[&str]) -> Option<serde_json::Value> {
    let exe = std::env::var("CADENCE_CLI").ok().map(std::path::PathBuf::from)
        .or_else(|| std::env::current_exe().ok().and_then(|p| p.parent().map(|d| d.join("cadence.exe"))))
        .filter(|p| p.exists())?;
    let mut cmd = std::process::Command::new(exe);
    cmd.args(args);
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; cmd.creation_flags(0x0800_0000); }
    let o = cmd.output().ok()?;
    if !o.status.success() { return None; }
    serde_json::from_slice(&o.stdout).ok()
}

/// A helper tool that ships beside the shell (cadence-presence.exe, applog.exe), or None when it is not there.
fn sibling_tool(name: &str) -> Option<std::path::PathBuf> {
    std::env::current_exe().ok().and_then(|p| p.parent().map(|d| d.join(name))).filter(|p| p.exists())
}

fn tool_command(path: &std::path::Path) -> std::process::Command {
    let mut cmd = std::process::Command::new(path);
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; cmd.creation_flags(0x0800_0000); }
    cmd
}

/// Start the presence sampler (presence-win, the twin of the Mac PresencePipeline). Returns the log line.
fn presence_start() -> String {
    let Some(exe) = sibling_tool("cadence-presence.exe") else { return "presence-start skipped: cadence-presence.exe not beside the app".into() };
    let mut cmd = tool_command(&exe);
    cmd.arg("run");
    if let Ok(home) = std::env::var("CADENCE_HOME") { cmd.args(["--root", &home]); }
    match cmd.spawn() {
        Ok(c) => format!("presence-start ok pid={}", c.id()),
        Err(e) => format!("presence-start FAILED {e}"),
    }
}

fn presence_stop() -> String {
    let Some(exe) = sibling_tool("cadence-presence.exe") else { return "presence-stop skipped".into() };
    let mut cmd = tool_command(&exe);
    cmd.arg("stop");
    if let Ok(home) = std::env::var("CADENCE_HOME") { cmd.args(["--root", &home]); }
    match cmd.status() {
        Ok(s) => format!("presence-stop exit={}", s.code().unwrap_or(-1)),
        Err(e) => format!("presence-stop FAILED {e}"),
    }
}

/// Copy diagnostics: the last 200 lines of the app log (applog-win, the twin of the Mac AppLog) to the clipboard.
/// The log holds categories, operations, outcomes and timings only, never titles, notes or paths.
fn copy_diagnostics() -> String {
    let Some(exe) = sibling_tool("applog.exe") else { return "diagnostics skipped: applog.exe not beside the app".into() };
    let out = match tool_command(&exe).args(["diagnostics", "200"]).output() {
        Ok(o) if o.status.success() => o.stdout,
        Ok(o) => return format!("diagnostics FAILED exit={}", o.status.code().unwrap_or(-1)),
        Err(e) => return format!("diagnostics FAILED {e}"),
    };
    let lines = out.iter().filter(|b| **b == b'\n').count();
    let mut clip = std::process::Command::new("clip");
    clip.stdin(std::process::Stdio::piped());
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; clip.creation_flags(0x0800_0000); }
    match clip.spawn() {
        Ok(mut c) => {
            if let Some(mut si) = c.stdin.take() { let _ = si.write_all(&out); }
            let _ = c.wait();
            format!("diagnostics-copied lines={lines} bytes={}", out.len())
        }
        Err(e) => format!("diagnostics FAILED clip {e}"),
    }
}

fn local_hhmm() -> Option<String> {
    let mut cmd = std::process::Command::new("powershell");
    cmd.args(["-NoProfile", "-Command", "Get-Date -Format HH:mm"]);
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; cmd.creation_flags(0x0800_0000); }
    let o = cmd.output().ok()?;
    Some(String::from_utf8_lossy(&o.stdout).trim().to_string())
}

/// Wrap-up reminder from the real config (reminders with kind "wrap" and an "at" time). Counts only, unless the
/// user turned on notification titles. CADENCE_REMINDER_TEST=1 fires one immediately (used by CI).
fn reminder_loop() {
    let mut fired_for = String::new();
    loop {
        let test = std::env::var("CADENCE_REMINDER_TEST").is_ok();
        if let Some(cfg) = run_cli(&["config", "get", "reminders", "--json"]) {
            let list = cfg.get("value").unwrap_or(&cfg).as_array().cloned().unwrap_or_default();
            let wrap_at = list.iter().find(|r| r["kind"] == "wrap").and_then(|r| r["at"].as_str().map(String::from));
            let now = if test { wrap_at.clone() } else { local_hhmm() };
            if let (Some(at), Some(now)) = (wrap_at, now) {
                if at == now && fired_for != at {
                    fired_for = at;
                    let open = run_cli(&["today", "--json"]).map(|t| t["tasks"].as_array().map(|a| a.iter().filter(|x| x["status"] != "done").count()).unwrap_or(0)).unwrap_or(0);
                    let body = if open == 0 { "Nothing left open today. Ready to wrap up?".to_string() } else { format!("{open} still open today. Ready to wrap up?") };
                    let r = toast("Cadence", &body);
                    if test { let _ = std::fs::write(std::env::temp_dir().join("cadence-reminder.txt"), format!("{body} toast={:?}", r.is_ok())); return; }
                }
            }
        }
        std::thread::sleep(Duration::from_secs(if test { 3 } else { 30 }));
    }
}

fn cli_call(body: &[u8]) -> Response<Cow<'static, [u8]>> {
    let reply = |v: serde_json::Value| Response::builder().header(CONTENT_TYPE, "application/json").body(Cow::Owned(v.to_string().into_bytes())).unwrap();
    let args: Vec<String> = match serde_json::from_slice::<Vec<String>>(body) {
        Ok(a) => a,
        Err(e) => return reply(serde_json::json!({"code": -2, "out": "", "err": format!("bad request: {e}")})),
    };
    let exe = std::env::var("CADENCE_CLI").ok().map(std::path::PathBuf::from)
        .or_else(|| std::env::current_exe().ok().and_then(|p| p.parent().map(|d| d.join("cadence.exe"))));
    let Some(exe) = exe.filter(|p| p.exists()) else {
        return reply(serde_json::json!({"code": -1, "out": "", "err": "cli-not-found"}));
    };
    let mut cmd = std::process::Command::new(&exe);
    cmd.args(&args);
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; cmd.creation_flags(0x0800_0000); }
    match cmd.output() {
        Ok(o) => reply(serde_json::json!({"code": o.status.code().unwrap_or(-3), "out": String::from_utf8_lossy(&o.stdout), "err": String::from_utf8_lossy(&o.stderr)})),
        Err(e) => reply(serde_json::json!({"code": -4, "out": "", "err": e.to_string()})),
    }
}

fn webview(window: &Window, url: &str, init: &str, proxy: EventLoopProxy<Ev>, transparent: bool) -> WebView {
    WebViewBuilder::new()
        .with_custom_protocol("cadence".into(), |_id, req| {
            if req.uri().path() == "/__cli" { cli_call(req.body()) } else { serve(req.uri().path()) }
        })
        .with_initialization_script(init)
        .with_ipc_handler(move |req| {
            let _ = proxy.send_event(Ev::Ipc(req.body().to_string()));
        })
        .with_transparent(transparent)
        .with_url(url)
        .build(window)
        .expect("webview (WebView2 runtime missing?)")
}

/// One tray mark, drawn in code so no image file is needed. A dark disc with a light check is the resting face;
/// a small dot top-right carries the day state, discreet is the ring alone.
fn decode_b64(b64: &str) -> String {
    use base64::Engine;
    base64::engine::general_purpose::STANDARD.decode(b64).ok().and_then(|b| String::from_utf8(b).ok()).unwrap_or_default()
}
fn decode_png_icon(b64: &str) -> Result<Icon, String> {
    use base64::Engine;
    let bytes = base64::engine::general_purpose::STANDARD.decode(b64).map_err(|e| e.to_string())?;
    let mut dec = png::Decoder::new(std::io::Cursor::new(bytes));
    dec.set_transformations(png::Transformations::EXPAND);
    let mut reader = dec.read_info().map_err(|e| e.to_string())?;
    let mut buf = vec![0; reader.output_buffer_size()];
    let info = reader.next_frame(&mut buf).map_err(|e| e.to_string())?;
    if info.color_type != png::ColorType::Rgba || info.bit_depth != png::BitDepth::Eight { return Err(format!("unexpected png {:?} {:?}", info.color_type, info.bit_depth)); }
    buf.truncate(info.buffer_size());
    Icon::from_rgba(buf, info.width, info.height).map_err(|e| e.to_string())
}

fn mark_pixels(mark: Mark) -> Vec<u8> {
    let n = 32usize;
    let mut px = vec![0u8; n * n * 4];
    let set = |px: &mut [u8], x: usize, y: usize, c: [u8; 4]| { let i = (y * n + x) * 4; px[i..i + 4].copy_from_slice(&c); };
    let in_disc = |x: usize, y: usize, cx: f32, cy: f32, r: f32| {
        let (dx, dy) = (x as f32 + 0.5 - cx, y as f32 + 0.5 - cy);
        dx * dx + dy * dy <= r * r
    };
    for y in 0..n {
        for x in 0..n {
            let disc = in_disc(x, y, 16.0, 16.0, 15.0);
            match mark {
                Mark::Discreet => {
                    // Ring alone: light stroke where 12..15 from the centre.
                    let (dx, dy) = (x as f32 + 0.5 - 16.0, y as f32 + 0.5 - 16.0);
                    let r = (dx * dx + dy * dy).sqrt();
                    if (12.0..=15.0).contains(&r) { set(&mut px, x, y, [245, 245, 247, 255]); }
                }
                _ => {
                    let base = match mark {
                        Mark::Sealed => [18, 148, 96, 255],
                        Mark::Paused => [110, 110, 118, 255],
                        _ => [20, 20, 24, 255],
                    };
                    if disc { set(&mut px, x, y, base); }
                }
            }
            // check mark: two line segments
            let seg = |ax: f32, ay: f32, bx: f32, by: f32| {
                let (vx, vy, wx, wy) = (bx - ax, by - ay, x as f32 - ax, y as f32 - ay);
                let t = ((wx * vx + wy * vy) / (vx * vx + vy * vy)).clamp(0.0, 1.0);
                let (cx, cy) = (ax + t * vx - x as f32, ay + t * vy - y as f32);
                cx * cx + cy * cy <= 2.2 * 2.2
            };
            let check_color = if mark == Mark::Sealed { [20, 20, 24, 255] } else { [245, 245, 247, 255] };
            if !matches!(mark, Mark::Discreet | Mark::Paused) && (seg(9.0, 17.0, 14.0, 22.0) || seg(14.0, 22.0, 23.0, 11.0)) {
                set(&mut px, x, y, check_color);
            }
            if mark == Mark::Paused {
                // two pause bars
                if (12..14).contains(&x) || (18..20).contains(&x) {
                    if (10..22).contains(&y) { set(&mut px, x, y, [245, 245, 247, 255]); }
                }
            }
            // state dot, top-right
            let dot = match mark {
                Mark::Open => Some([255, 190, 22, 255]),
                Mark::Inbox => Some([91, 147, 255, 255]),
                _ => None,
            };
            if let Some(c) = dot {
                if in_disc(x, y, 24.0, 8.0, 5.0) { set(&mut px, x, y, c); }
            }
        }
    }
    px
}

fn mark_icon(mark: Mark) -> Icon {
    Icon::from_rgba(mark_pixels(mark), 32, 32).expect("icon")
}

/// The original's ease (CadenceMotion.ease, cubic-bezier .22 .61 .36 1) at t in 0..1: solve x for the curve parameter, read y.
fn ease_progress(t: f32) -> f32 {
    if t <= 0.0 { return 0.0; }
    if t >= 1.0 { return 1.0; }
    let axis = |u: f32, a: f32, b: f32| 3.0 * (1.0 - u) * (1.0 - u) * u * a + 3.0 * (1.0 - u) * u * u * b + u * u * u;
    let (mut lo, mut hi) = (0.0f32, 1.0f32);
    for _ in 0..24 {
        let mid = (lo + hi) / 2.0;
        if axis(mid, 0.22, 0.36) < t { lo = mid } else { hi = mid }
    }
    axis((lo + hi) / 2.0, 0.61, 1.0)
}

/// One frame of the menu-bar crossfade: premultiplied blend of two marks at progress p (0..1).
fn blend_icon(from: &[u8], to: &[u8], p: f32) -> Icon {
    let mut out = vec![0u8; from.len()];
    for i in (0..from.len()).step_by(4) {
        let (af, at) = (from[i + 3] as f32 * (1.0 - p), to[i + 3] as f32 * p);
        let a = af + at;
        if a > 0.0 {
            for c in 0..3 { out[i + c] = ((from[i + c] as f32 * af + to[i + c] as f32 * at) / a).round() as u8; }
        }
        out[i + 3] = a.round().min(255.0) as u8;
    }
    Icon::from_rgba(out, 32, 32).expect("icon")
}

const MARK_WORLD_MS: u64 = 450; // CadenceMotion.world: the menu-bar crossfade
const MARK_FRAME_MS: u64 = 30;

struct App {
    mark_name: String,
    panel: Window,
    panel_view: WebView,
    capture: Option<(Window, WebView)>,
    others: Vec<(Window, WebView)>,
    last_hide: Instant,
    anchor: Option<PhysicalPosition<i32>>, // top-centre of the tray icon, physical px
    log: Option<std::fs::File>,
    tray: TrayIcon,
    mark: Mark,
    discreet: bool,
    anim_gen: u64,
    anim_proxy: EventLoopProxy<Ev>,
    shown: Mark,
    login_item: CheckMenuItem,
    capture_rect: Option<String>,
    panel_had_focus: bool,
    capture_had_focus: bool,
}

impl App {
    fn note(&mut self, s: &str) {
        if let Some(f) = self.log.as_mut() {
            let ms = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis()).unwrap_or(0);
            let _ = writeln!(f, "{ms} {s}");
            let _ = f.flush();
        }
    }
    fn set_mark(&mut self, mark: Mark, why: &str) {
        self.mark = mark;
        let shown = if self.discreet { Mark::Discreet } else { mark };
        let from = self.shown;
        self.shown = shown;
        self.anim_gen += 1;
        if from == shown {
            if let Err(e) = self.tray.set_icon(Some(mark_icon(shown))) { self.note(&format!("mark {:?} FAILED {e}", shown)); }
            else { self.note(&format!("mark {:?} ({why})", shown)); }
            return;
        }
        // Crossfade over the world token (0.45 s, ease). A timer thread sends frames; the loop draws them.
        self.note(&format!("mark {:?} ({why}) crossfade-start from {:?}", shown, from));
        let (gen, p) = (self.anim_gen, self.anim_proxy.clone());
        let total = (MARK_WORLD_MS / MARK_FRAME_MS) as u32;
        std::thread::spawn(move || {
            for k in 1..=total {
                std::thread::sleep(Duration::from_millis(MARK_FRAME_MS));
                if p.send_event(Ev::MarkFrame(gen, from, shown, k, total)).is_err() { return; }
            }
        });
    }
    fn set_discreet(&mut self, on: bool) {
        self.discreet = on;
        self.note(if on { "discreet-on" } else { "discreet-off" });
        let m = self.mark;
        self.set_mark(m, "discreet toggle");
    }
    fn place(&self) {
        let size = self.panel.outer_size();
        let (w, h) = (size.width as i32, size.height as i32);
        let (mut x, mut y) = match self.anchor {
            Some(a) => (a.x - w / 2, a.y - h - 8),
            None => (0, 0),
        };
        if let Some(m) = self.panel.primary_monitor() {
            let (mp, ms) = (m.position(), m.size());
            if self.anchor.is_none() {
                x = mp.x + ms.width as i32 - w - 16;
                y = mp.y + ms.height as i32 - h - 64; // above a standard taskbar
            }
            x = x.clamp(mp.x, mp.x + ms.width as i32 - w);
            y = y.clamp(mp.y, mp.y + ms.height as i32 - h);
        }
        self.panel.set_outer_position(PhysicalPosition::new(x, y));
    }
    fn show(&mut self, focus_log: bool) {
        self.place();
        self.panel.set_visible(true);
        self.panel.set_focus();
        let pos = self.panel.outer_position().unwrap_or_default();
        let size = self.panel.outer_size();
        if focus_log {
            let _ = self.panel_view.evaluate_script("window.cadenceFocus && window.cadenceFocus()");
        }
        self.note(&format!("panel-rect {} {} {} {}", pos.x, pos.y, size.width, size.height));
        self.note(if focus_log { "panel-shown (log focused)" } else { "panel-shown" });
    }
    fn hide(&mut self) {
        if self.panel.is_visible() {
            self.panel.set_visible(false);
            self.last_hide = Instant::now();
            self.note("panel-hidden");
        }
    }
    fn toggle(&mut self) {
        if self.panel.is_visible() {
            self.hide();
        } else if self.last_hide.elapsed() > Duration::from_millis(300) {
            self.show(false);
        }
    }
    fn show_capture(&mut self, target: &EventLoopWindowTarget<Ev>, proxy: &EventLoopProxy<Ev>, note: bool, via: &str) {
        if self.capture.is_none() {
            let builder = WindowBuilder::new()
                .with_title("Cadence capture")
                .with_inner_size(LogicalSize::new(CAPTURE_W, CAPTURE_H))
                .with_decorations(false)
                .with_resizable(false)
                .with_always_on_top(true)
                .with_visible(false);
            #[cfg(windows)]
            let builder = builder.with_skip_taskbar(true);
            let w = builder.build(target).expect("capture window");
            round_corners(&w);
            let mode = if note { "&mode=note" } else { "" };
            let v = webview(&w, &format!("cadence://localhost/index.html?app=capture{mode}"), "", proxy.clone(), true);
            self.capture = Some((w, v));
        }
        if let Some((w, _)) = &self.capture {
            let size = w.outer_size();
            if let Some(m) = w.primary_monitor() {
                let (mp, ms) = (m.position(), m.size());
                let x = mp.x + (ms.width as i32 - size.width as i32) / 2;
                let y = mp.y + ms.height as i32 / 4;
                w.set_outer_position(PhysicalPosition::new(x, y));
            }
            w.set_visible(true);
            w.set_focus();
            let pos = w.outer_position().unwrap_or_default();
            self.capture_rect = Some(format!("capture-rect {} {} {} {}", pos.x, pos.y, size.width, size.height));
        }
        if let Some(r) = self.capture_rect.take() {
            self.note(&r);
        }
        self.note(&format!("capture-shown ({via})"));
    }
    fn hide_capture(&mut self) {
        if let Some((w, _)) = &self.capture {
            if w.is_visible() {
                w.set_visible(false);
                self.note("capture-hidden");
            }
        }
    }
    fn open_screen(&mut self, target: &EventLoopWindowTarget<Ev>, proxy: &EventLoopProxy<Ev>, screen: &str) {
        self.hide();
        let w = WindowBuilder::new().with_title(format!("Cadence, {screen}")).with_inner_size(LogicalSize::new(1100.0, 800.0)).build(target).expect("window");
        let v = webview(&w, &format!("cadence://localhost/index.html?screen={screen}"), "", proxy.clone(), false);
        self.others.push((w, v));
        self.note(&format!("window-opened {screen}"));
    }
    /// The window every sheet lives in (SheetController.swift): 540 wide, one at a time, the top edge fixed so a flow
    /// only grows or shrinks downward. Esc closes (the page sends sheet-close). kind is plan or wrap.
    fn open_sheet(&mut self, target: &EventLoopWindowTarget<Ev>, proxy: &EventLoopProxy<Ev>, kind: &str) {
        self.hide();
        self.close_sheets();
        let kind = if kind == "wrap" { "wrap" } else { "plan" };
        let w = WindowBuilder::new().with_title(format!("Cadence sheet, {kind}")).with_inner_size(LogicalSize::new(540.0, 680.0))
            .with_resizable(false).with_always_on_top(true).build(target).expect("sheet window");
        let v = webview(&w, &format!("cadence://localhost/index.html?screen=sheet&kind={kind}"), "", proxy.clone(), false);
        self.others.push((w, v));
        self.note(&format!("sheet-opened {kind}"));
    }
    fn close_sheets(&mut self) {
        let before = self.others.len();
        self.others.retain(|(w, _)| !w.title().starts_with("Cadence sheet"));
        if self.others.len() != before { self.note("sheet-closed"); }
    }
    fn log_tray_rect(&mut self, tag: &str) {
        match self.tray.rect() {
            Some(r) => self.note(&format!("tray-rect {} {} {} {} ({tag})", r.position.x as i32, r.position.y as i32, r.size.width as i32, r.size.height as i32)),
            None => self.note(&format!("tray-rect unavailable ({tag})")),
        }
    }
    fn bridge(&mut self, cmdline: &str) {
        // Run the cadence CLI that sits next to this exe, when it is installed.
        let cli = std::env::current_exe().ok().and_then(|p| p.parent().map(|d| d.join("cadence.exe")));
        match cli {
            Some(c) if c.exists() => {
                let out = std::process::Command::new(&c).args(cmdline.split_whitespace()).output();
                match out {
                    Ok(o) => {
                        let so = String::from_utf8_lossy(&o.stdout);
                        let first = so.lines().next().unwrap_or("").chars().take(80).collect::<String>();
                        self.note(&format!("bridge exit {} {}", o.status.code().unwrap_or(-1), first));
                    }
                    Err(e) => self.note(&format!("bridge FAILED {e}")),
                }
            }
            _ => self.note("bridge cli-not-found"),
        }
    }
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let flag_val = |name: &str| args.iter().position(|a| a == name).and_then(|i| args.get(i + 1)).cloned();

    if let Some(mode) = flag_val("--login-item") {
        match mode.as_str() {
            "print" => println!("{}", if login_item_get() { "enabled" } else { "disabled" }),
            "apply" => match login_item_set(true) { Ok(()) => println!("applied"), Err(e) => { eprintln!("{e}"); std::process::exit(1); } },
            "remove" => match login_item_set(false) { Ok(()) => println!("removed"), Err(e) => { eprintln!("{e}"); std::process::exit(1); } },
            _ => { eprintln!("usage: --login-item print|apply|remove"); std::process::exit(2); }
        }
        return;
    }

    if let Some(mode) = flag_val("--update-check") {
        match mode.as_str() {
            "print" => println!("{}", if update_check::load().enabled { "enabled" } else { "disabled" }),
            "on" => match update_check::set_enabled(true) { Ok(()) => println!("enabled"), Err(e) => { eprintln!("{e}"); std::process::exit(1); } },
            "off" => match update_check::set_enabled(false) { Ok(()) => println!("disabled"), Err(e) => { eprintln!("{e}"); std::process::exit(1); } },
            "now" => match update_check::check_now() {
                None => println!("off: no request made"),
                Some(Ok(Some((tag, url)))) => println!("update available {tag} {url}"),
                Some(Ok(None)) => println!("up to date or no release published (current {})", update_check::CURRENT),
                Some(Err(e)) => { println!("check failed: {e}"); std::process::exit(1); }
            },
            _ => { eprintln!("usage: --update-check print|on|off|now"); std::process::exit(2); }
        }
        return;
    }

    let smoke = flag_val("--smoke");
    let selftest = flag_val("--selftest");
    let e2e = flag_val("--e2e");
    let demo = smoke.is_some() || e2e.is_some() || args.iter().any(|a| a == "--demo");

    let event_loop: EventLoop<Ev> = EventLoopBuilder::<Ev>::with_user_event().build();
    let proxy = event_loop.create_proxy();

    if demo {
        let window = WindowBuilder::new().with_title("Cadence").with_inner_size(LogicalSize::new(1100.0, 800.0)).build(&event_loop).expect("window");
        let smoke_path = smoke.clone().or(e2e.clone());
        let init = if smoke.is_some() { include_str!("selftest.js") } else if e2e.is_some() { include_str!("e2e.js") } else { "" };
        let _view = WebViewBuilder::new()
            .with_custom_protocol("cadence".into(), |_id, req| {
            if req.uri().path() == "/__cli" { cli_call(req.body()) } else { serve(req.uri().path()) }
        })
            .with_initialization_script(init)
            .with_ipc_handler(move |req| {
                let body = req.body().to_string();
                if let (Some(p), true) = (&smoke_path, body.starts_with("done|")) {
                    let verdict = if body.starts_with("done|PASS") { "SMOKE-OK" } else { "SMOKE-FAIL" };
                    let _ = std::fs::write(p, format!("{verdict} {body}\n"));
                    std::process::exit(0);
                }
            })
            .with_url("cadence://localhost/index.html?screen=live")
            .build(&window)
            .expect("webview (WebView2 runtime missing?)");
        event_loop.run(move |event, _, flow| {
            *flow = ControlFlow::Wait;
            if let Event::WindowEvent { event: WindowEvent::CloseRequested, .. } = event {
                *flow = ControlFlow::Exit
            }
        });
    }

    // Tray mode.
    let p = proxy.clone();
    TrayIconEvent::set_event_handler(Some(move |e| { let _ = p.send_event(Ev::Tray(e)); }));
    let p = proxy.clone();
    MenuEvent::set_event_handler(Some(move |e| { let _ = p.send_event(Ev::Menu(e)); }));
    let p = proxy.clone();
    GlobalHotKeyEvent::set_event_handler(Some(move |e| { let _ = p.send_event(Ev::Hotkey(e)); }));

    let menu = Menu::new();
    let mi_panel = MenuItem::new("Open panel", true, None);
    let mi_log = MenuItem::new("Log something\tCtrl+Alt+L", true, None);
    let mi_open = MenuItem::new("Open Cadence", true, None);
    let mi_ins = MenuItem::new("Insights", true, None);
    let mi_rec = MenuItem::new("Recap", true, None);
    let mi_pause = MenuItem::new("Pause or resume capture", true, None);
    let mi_off = MenuItem::new("Not working today", true, None);
    let mi_set = MenuItem::new("Settings", true, None);
    let mi_plan = MenuItem::new("Plan the day", true, None);
    let mi_wrap = MenuItem::new("Wrap up the day", true, None);
    let mi_login = CheckMenuItem::new("Start at login", true, login_item_get(), None);
    let mi_diag = MenuItem::new("Copy diagnostics", true, None);
    let mi_upd = CheckMenuItem::new("Check for updates (off by default)", true, update_check::load().enabled, None);
    let mi_quit = MenuItem::new("Quit Cadence", true, None);
    menu.append_items(&[&mi_panel, &mi_log, &mi_open, &mi_ins, &mi_rec, &mi_pause, &mi_off, &mi_set, &mi_plan, &mi_wrap, &mi_login, &mi_diag, &mi_upd, &PredefinedMenuItem::separator(), &mi_quit]).expect("menu");
    let (id_panel, id_open, id_ins, id_rec, id_pause, id_login, id_quit) =
        (mi_panel.id().clone(), mi_open.id().clone(), mi_ins.id().clone(), mi_rec.id().clone(), mi_pause.id().clone(), mi_login.id().clone(), mi_quit.id().clone());
    let (id_log, id_off, id_set, id_diag) = (mi_log.id().clone(), mi_off.id().clone(), mi_set.id().clone(), mi_diag.id().clone());
    let (id_plan, id_wrap) = (mi_plan.id().clone(), mi_wrap.id().clone());

    let menu_h = menu.clone();
    let id_upd = mi_upd.id().clone();
    let mi_found = MenuItem::new("Update available", true, None);
    let id_found = mi_found.id().clone();
    let mut found_url: Option<String> = None;
    let tray = TrayIconBuilder::new().with_menu(Box::new(menu)).with_menu_on_left_click(false).with_tooltip("Cadence").with_icon(mark_icon(Mark::Ready)).build();

    let manager = GlobalHotKeyManager::new().expect("hotkey manager");
    let hk_capture = HotKey::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyL);
    let hk_note = HotKey::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyN);
    let hk_discreet = HotKey::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyD);
    let (id_hk_capture, id_hk_note, id_hk_discreet) = (hk_capture.id(), hk_note.id(), hk_discreet.id());
    let r_capture = manager.register(hk_capture);
    let r_note = manager.register(hk_note);
    let r_discreet = manager.register(hk_discreet);

    let builder = WindowBuilder::new()
        .with_title("Cadence panel")
        .with_inner_size(LogicalSize::new(PANEL_W, PANEL_H))
        .with_decorations(false)
        .with_resizable(false)
        .with_always_on_top(true)
        .with_visible(false);
    #[cfg(windows)]
    let builder = builder.with_skip_taskbar(true);
    let panel = builder.build(&event_loop).expect("panel window");
    round_corners(&panel);
    let panel_url = if std::env::var("CADENCE_MARKTEST").is_ok() { "cadence://localhost/index.html?app=panel&marktest=1" } else { "cadence://localhost/index.html?app=panel" };
    let panel_view = webview(&panel, panel_url, "", proxy.clone(), true);
    let panel_id: WindowId = panel.id();

    let log = selftest.as_ref().and_then(|p| std::fs::File::create(p).ok());
    let mut app = App {
        panel, panel_view, capture: None, others: vec![], last_hide: Instant::now() - Duration::from_secs(5),
        anchor: None, log,
        tray: tray.expect("tray icon"),
        mark_name: String::new(), mark: Mark::Ready, discreet: false, anim_gen: 0, anim_proxy: proxy.clone(), shown: Mark::Ready, login_item: mi_login, capture_rect: None,
        panel_had_focus: false, capture_had_focus: false,
    };
    app.note("tray-icon: created");
    app.note(&format!("hotkey capture Ctrl+Alt+L: {}", if r_capture.is_ok() { "registered" } else { "FAILED" }));
    app.note(&format!("hotkey note Ctrl+Alt+N: {}", if r_note.is_ok() { "registered" } else { "FAILED" }));
    app.note(&format!("hotkey discreet Ctrl+Alt+D: {}", if r_discreet.is_ok() { "registered" } else { "FAILED" }));
    app.log_tray_rect("start");
    let ps = presence_start();
    app.note(&ps);

    std::thread::spawn(reminder_loop);
    {
        let p = proxy.clone();
        std::thread::spawn(move || update_check::watch(move |tag, url| { let _ = p.send_event(Ev::Update(tag, url)); }));
    }
    if selftest.is_some() {
        // Timed script. The keystrokes (Ctrl+Alt+L at ~9s, typed text at ~12s, Ctrl+Alt+D at ~37s) and the mouse
        // clicks (away at ~28s, tray icon at ~31s) are real, sent by the CI step; everything else runs here.
        let p = proxy.clone();
        std::thread::spawn(move || {
            let s = |ms: u64| std::thread::sleep(Duration::from_millis(ms));
            s(2000);
            let _ = p.send_event(Ev::TogglePanel); // T2 panel-shown
            s(2000);
            let _ = p.send_event(Ev::Script(include_str!("panel_test.js"))); // T4
            s(3000);
            let _ = p.send_event(Ev::TogglePanel); // T7 panel-hidden
            s(8000);
            let _ = p.send_event(Ev::HideCapture); // T15
            s(1000);
            let _ = p.send_event(Ev::CycleMark(Mark::Open)); // T16
            s(1200);
            let _ = p.send_event(Ev::CycleMark(Mark::Inbox));
            s(1200);
            let _ = p.send_event(Ev::CycleMark(Mark::Paused));
            s(1200);
            let _ = p.send_event(Ev::CycleMark(Mark::Sealed));
            s(1200);
            let _ = p.send_event(Ev::CycleMark(Mark::Ready)); // T22
            s(1000);
            let _ = p.send_event(Ev::CopyDiag); // diagnostics clipboard
            let _ = p.send_event(Ev::BridgeTest); // T23
            for i in 0..26 {
                s(500);
                if i == 1 { let _ = p.send_event(Ev::LoginPrint); } // T24
                let _ = p.send_event(Ev::LogTrayRect("watch")); // T23.5..T36.5, fresh rect for CI phase two
            }
            // T26: CI real-clicks the tray icon (panel opens, really focused). T29: CI real-clicks away
            // (panel hides). T32: CI real-clicks the tray icon again (panel opens for the screenshot).
            s(21000);
            let _ = p.send_event(Ev::Quit); // T45
        });
    }

    event_loop.run(move |event, target, flow| {
        *flow = ControlFlow::Wait;
        let _keep = &manager;
        match event {
            Event::WindowEvent { window_id, event, .. } => match event {
                WindowEvent::Focused(true) => {
                    let is_capture = app.capture.as_ref().map(|(w, _)| w.id()) == Some(window_id);
                    if window_id == panel_id {
                        app.panel_had_focus = true;
                    } else if is_capture {
                        app.capture_had_focus = true;
                    }
                }
                WindowEvent::Focused(false) => {
                    // Click-away hides, but only when the window really held the keyboard focus: on a headless
                    // runner a shown window can get a stray Focused(false) without ever being focused.
                    let is_capture = app.capture.as_ref().map(|(w, _)| w.id()) == Some(window_id);
                    if window_id == panel_id {
                        let had = app.panel_had_focus;
                        app.panel_had_focus = false;
                        if had { app.hide(); }
                    } else if is_capture {
                        let had = app.capture_had_focus;
                        app.capture_had_focus = false;
                        if had { app.hide_capture(); }
                    }
                }
                WindowEvent::CloseRequested => {
                    if window_id == panel_id {
                        app.hide();
                    } else if app.capture.as_ref().map(|(w, _)| w.id()) == Some(window_id) {
                        app.hide_capture();
                    } else {
                        app.others.retain(|(w, _)| w.id() != window_id);
                    }
                }
                _ => {}
            },
            Event::UserEvent(ev) => match ev {
                Ev::Tray(TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, rect, .. }) => {
                    app.anchor = Some(PhysicalPosition::new(rect.position.x as i32 + rect.size.width as i32 / 2, rect.position.y as i32));
                    app.note("tray-click-left");
                    app.toggle();
                }
                Ev::Tray(_) => {}
                Ev::TogglePanel => app.toggle(),
                Ev::HideCapture => app.hide_capture(),
                Ev::CycleMark(m) => app.set_mark(m, "selftest"),
                Ev::MarkFrame(gen, from, to, k, total) => {
                    if gen == app.anim_gen {
                        let p = ease_progress(k as f32 / total as f32);
                        let icon = if k == total { mark_icon(to) } else { blend_icon(&mark_pixels(from), &mark_pixels(to), p) };
                        if let Err(e) = app.tray.set_icon(Some(icon)) { app.note(&format!("mark-frame FAILED {e}")); }
                        else if k == total { app.note(&format!("mark {:?} crossfade-done frames={total}", to)); }
                    }
                }
                Ev::CopyDiag => { let m = copy_diagnostics(); app.note(&m); }
                Ev::BridgeTest => app.bridge("--version"),
                Ev::LogTrayRect(tag) => app.log_tray_rect(tag),
                Ev::LoginPrint => {
                    let state = login_item_get();
                    app.note(&format!("login-item {}", if state { "enabled" } else { "disabled" }));
                }
                Ev::Hotkey(e) => {
                    if e.state == HotKeyState::Pressed {
                        if e.id == id_hk_capture {
                            app.note("hotkey-pressed capture");
                            app.show_capture(target, &proxy, false, "hotkey");
                        } else if e.id == id_hk_note {
                            app.note("hotkey-pressed note");
                            app.show_capture(target, &proxy, true, "hotkey note");
                        } else if e.id == id_hk_discreet {
                            app.note("hotkey-pressed discreet");
                            let on = !app.discreet;
                            app.set_discreet(on);
                        }
                    }
                }
                Ev::Menu(e) => {
                    let id = e.id;
                    if id == id_panel { app.show(false); }
                    else if id == id_log { app.show_capture(target, &proxy, false, "menu"); }
                    else if id == id_off { let _ = app.panel_view.evaluate_script("window.cadenceDayOff && window.cadenceDayOff()"); app.show(false); }
                    else if id == id_diag { let m = copy_diagnostics(); app.note(&m); }
                    else if id == id_set { app.open_screen(target, &proxy, "settings"); }
                    else if id == id_open { app.open_screen(target, &proxy, "today"); }
                    else if id == id_ins { app.open_screen(target, &proxy, "insights"); }
                    else if id == id_rec { app.open_screen(target, &proxy, "recap"); }
                    else if id == id_pause { let _ = app.panel_view.evaluate_script("window.cadenceTogglePause && window.cadenceTogglePause()"); }
                    else if id == id_plan { app.open_sheet(target, &proxy, "plan"); }
                    else if id == id_wrap { app.open_sheet(target, &proxy, "wrap"); }
                    else if id == id_login {
                        let on = !login_item_get();
                        match login_item_set(on) {
                            Ok(()) => {
                                app.login_item.set_checked(on);
                                app.note(&format!("login-item {}", if on { "applied" } else { "removed" }));
                            }
                            Err(e) => app.note(&format!("login-item FAILED {e}")),
                        }
                    }
                    else if id == id_upd {
                        let on = !update_check::load().enabled;
                        match update_check::set_enabled(on) {
                            Ok(()) => { mi_upd.set_checked(on); app.note(&format!("update-check {}", if on { "enabled" } else { "disabled" })); }
                            Err(e) => { mi_upd.set_checked(!on); app.note(&format!("update-check FAILED {e}")); }
                        }
                    }
                    else if id == id_found {
                        if let Some(u) = &found_url { let _ = std::process::Command::new("explorer.exe").arg(u).spawn(); app.note("update page opened"); }
                    }
                    else if id == id_quit { let m = presence_stop(); app.note(&m); *flow = ControlFlow::Exit; }
                }
                Ev::Script(js) => { let _ = app.panel_view.evaluate_script(js); }
                Ev::Ipc(m) => {
                    if m == "hide" { app.hide(); }
                    else if m == "hide-capture" { app.hide_capture(); }
                    else if m == "capture-saved" {
                        app.note("capture-saved");
                        match toast("Cadence", "Saved to the log.") {
                            Ok(()) => app.note("toast ok"),
                            Err(e) => app.note(&format!("toast failed {e}")),
                        }
                    }
                    else if let Some(k) = m.strip_prefix("open|sheet:") { let k = k.to_string(); app.open_sheet(target, &proxy, &k); }
                    else if m == "sheet-close" { app.close_sheets(); }
                    else if let Some(s) = m.strip_prefix("open|") { let s = s.to_string(); app.open_screen(target, &proxy, &s); }
                    else if let Some(s) = m.strip_prefix("state|") {
                        let mark = match s {
                            "open" => Mark::Open,
                            "inbox" => Mark::Inbox,
                            "paused" => Mark::Paused,
                            "sealed" => Mark::Sealed,
                            _ => Mark::Ready,
                        };
                        app.set_mark(mark, "page state");
                    }
                    else if let Some(r) = m.strip_prefix("icon|") {
                        // icon|<state name>|<base64 png>: the 24-state mark drawn by the page.
                        if let Some((name, b64)) = r.split_once('|') {
                            let name = name.to_string();
                            match decode_png_icon(b64) {
                                Ok(icon) => {
                                    app.mark_name = name.clone();
                                    if !app.discreet {
                                        match app.tray.set_icon(Some(icon)) { Ok(()) => app.note(&format!("mark image {name}")), Err(e) => app.note(&format!("mark image FAILED {e}")) }
                                    }
                                }
                                Err(e) => app.note(&format!("mark image decode FAILED {e}")),
                            }
                        }
                    }
                    else if let Some(r) = m.strip_prefix("icon-fail|") { app.note(&format!("mark image render FAILED {r}")); }
                    else if let Some(cmd) = m.strip_prefix("bridge|") { let cmd = cmd.to_string(); app.bridge(&cmd); }
                    else if let Some(r) = m.strip_prefix("failure|") {
                        // failure|<action>[|arg]: the Windows twin of FailureActions. Shows, copies or quits; never writes the store.
                        let (act, arg) = r.split_once('|').unwrap_or((r, ""));
                        let home = std::env::var("CADENCE_HOME").ok().map(std::path::PathBuf::from).unwrap_or_else(|| {
                            std::path::PathBuf::from(std::env::var("LOCALAPPDATA").unwrap_or_default()).join("CadenceWin")
                        });
                        match act {
                            "show-folder" => { let _ = std::process::Command::new("explorer.exe").arg(&home).spawn(); app.note("failure show-folder"); }
                            "show-db" => { let _ = std::process::Command::new("explorer.exe").arg(format!("/select,{}", home.join("cadence.db").display())).spawn(); app.note("failure show-db"); }
                            "copy" => {
                                use std::io::Write;
                                let text = decode_b64(arg);
                                if let Ok(mut c) = std::process::Command::new("clip").stdin(std::process::Stdio::piped()).spawn() {
                                    if let Some(si) = c.stdin.as_mut() { let _ = si.write_all(text.as_bytes()); }
                                    let _ = c.wait();
                                    app.note("failure copy");
                                }
                            }
                            "quit" => { app.note("failure quit"); *flow = ControlFlow::Exit; }
                            other => app.note(&format!("failure unknown {other}")),
                        }
                    }
                    else if let Some(r) = m.strip_prefix("panel-test|") { app.note(&format!("panel-test {r}")); }
                    else { app.note(&format!("ipc {m}")); }
                }
                Ev::Update(tag, url) => {
                    if found_url.is_none() { let _ = menu_h.insert(&mi_found, 0); }
                    mi_found.set_text(format!("Update available: {tag}. Open the download page"));
                    found_url = Some(url);
                    app.note(&format!("update available {tag}"));
                    let _ = toast("Cadence", &format!("A new version is available: {tag}. See the tray menu."));
                }
                Ev::Quit => { let m = presence_stop(); app.note(&m); app.note("exit"); *flow = ControlFlow::Exit; }
            },
            _ => {}
        }
    });
}
