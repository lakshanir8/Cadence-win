// Cadence Windows shell. The real app is a tray (notification area) app, like the macOS menu-bar app:
//   * a tray icon; left click toggles the 340 px panel above it, right click opens a menu
//   * the global shortcut Ctrl+Alt+L opens the panel with the log field focused
//   * the panel's footer buttons open the full screens (Today, Insights, Recap) in their own windows
//   * clicking away or Esc hides the panel
// The UI is the React app (web/dist) embedded in the exe, served from a custom protocol (no network). The page talks
// to Rust through window.ipc.postMessage.
//
// Flags:
//   --demo           the old gallery window (1100x800, demo tabs), no tray
//   --smoke FILE     demo window plus the in-page click-through (selftest.js); writes SMOKE-OK or SMOKE-FAIL and exits
//   --selftest FILE  tray mode plus a timed script that exercises tray, panel, hotkey and secondary windows, logs each
//                    step to FILE and exits after 18 s. A real Ctrl+Alt+L must be sent from outside (CI does it).
use global_hotkey::{hotkey::{Code, HotKey, Modifiers}, GlobalHotKeyEvent, GlobalHotKeyManager, HotKeyState};
use include_dir::{include_dir, Dir};
use std::borrow::Cow;
use std::io::Write;
use std::time::{Duration, Instant};
use tao::{
    dpi::{LogicalSize, PhysicalPosition},
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoop, EventLoopBuilder, EventLoopProxy, EventLoopWindowTarget},
    window::{Window, WindowBuilder, WindowId},
};
#[cfg(windows)]
use tao::platform::windows::WindowBuilderExtWindows;
use tray_icon::{
    menu::{Menu, MenuEvent, MenuItem, PredefinedMenuItem},
    Icon, MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent,
};
use wry::{
    http::{header::CONTENT_TYPE, Response},
    WebView, WebViewBuilder,
};

static UI: Dir<'static> = include_dir!("$CARGO_MANIFEST_DIR/../web/dist");

const PANEL_W: f64 = 340.0;
const PANEL_H: f64 = 580.0;

#[derive(Debug)]
enum Ev {
    Tray(TrayIconEvent),
    Menu(MenuEvent),
    Hotkey(GlobalHotKeyEvent),
    TogglePanel,
    Script(&'static str),
    Ipc(String),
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

fn webview(window: &Window, url: &str, init: &str, proxy: EventLoopProxy<Ev>) -> WebView {
    WebViewBuilder::new()
        .with_custom_protocol("cadence".into(), |_id, req| serve(req.uri().path()))
        .with_initialization_script(init)
        .with_ipc_handler(move |req| {
            let _ = proxy.send_event(Ev::Ipc(req.body().to_string()));
        })
        .with_url(url)
        .build(window)
        .expect("webview (WebView2 runtime missing?)")
}

/// The tray icon: a dark disc with a light check, drawn here so no image file is needed.
fn icon() -> Icon {
    let n = 32usize;
    let mut px = vec![0u8; n * n * 4];
    for y in 0..n {
        for x in 0..n {
            let (dx, dy) = (x as f32 + 0.5 - 16.0, y as f32 + 0.5 - 16.0);
            let i = (y * n + x) * 4;
            if dx * dx + dy * dy <= 15.0 * 15.0 {
                px[i..i + 4].copy_from_slice(&[20, 20, 24, 255]);
            }
            // check mark: two line segments
            let seg = |ax: f32, ay: f32, bx: f32, by: f32| {
                let (vx, vy, wx, wy) = (bx - ax, by - ay, x as f32 - ax, y as f32 - ay);
                let t = ((wx * vx + wy * vy) / (vx * vx + vy * vy)).clamp(0.0, 1.0);
                let (cx, cy) = (ax + t * vx - x as f32, ay + t * vy - y as f32);
                cx * cx + cy * cy <= 2.2 * 2.2
            };
            if seg(9.0, 17.0, 14.0, 22.0) || seg(14.0, 22.0, 23.0, 11.0) {
                px[i..i + 4].copy_from_slice(&[245, 245, 247, 255]);
            }
        }
    }
    Icon::from_rgba(px, n as u32, n as u32).expect("icon")
}

struct App {
    panel: Window,
    panel_view: WebView,
    others: Vec<(Window, WebView)>,
    last_hide: Instant,
    anchor: Option<PhysicalPosition<i32>>, // top-centre of the tray icon, physical px
    log: Option<std::fs::File>,
}

impl App {
    fn note(&mut self, s: &str) {
        if let Some(f) = self.log.as_mut() {
            let _ = writeln!(f, "{s}");
            let _ = f.flush();
        }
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
        if focus_log {
            let _ = self.panel_view.evaluate_script("window.cadenceFocus && window.cadenceFocus()");
        }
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
    fn open_screen(&mut self, target: &EventLoopWindowTarget<Ev>, proxy: &EventLoopProxy<Ev>, screen: &str) {
        self.hide();
        let w = WindowBuilder::new().with_title(format!("Cadence, {screen}")).with_inner_size(LogicalSize::new(1100.0, 800.0)).build(target).expect("window");
        let v = webview(&w, &format!("cadence://localhost/index.html?screen={screen}"), "", proxy.clone());
        self.others.push((w, v));
        self.note(&format!("window-opened {screen}"));
    }
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let flag_val = |name: &str| args.iter().position(|a| a == name).and_then(|i| args.get(i + 1)).cloned();
    let smoke = flag_val("--smoke");
    let selftest = flag_val("--selftest");
    let demo = smoke.is_some() || args.iter().any(|a| a == "--demo");

    let event_loop: EventLoop<Ev> = EventLoopBuilder::<Ev>::with_user_event().build();
    let proxy = event_loop.create_proxy();

    if demo {
        let window = WindowBuilder::new().with_title("Cadence").with_inner_size(LogicalSize::new(1100.0, 800.0)).build(&event_loop).expect("window");
        let smoke_path = smoke.clone();
        let (tx, rx) = std::sync::mpsc::channel::<String>();
        let init = if smoke.is_some() { include_str!("selftest.js") } else { "" };
        let p2 = proxy.clone();
        let _view = WebViewBuilder::new()
            .with_custom_protocol("cadence".into(), |_id, req| serve(req.uri().path()))
            .with_initialization_script(init)
            .with_ipc_handler(move |req| {
                let body = req.body().to_string();
                if let (Some(p), true) = (&smoke_path, body.starts_with("done|")) {
                    let verdict = if body.starts_with("done|PASS") { "SMOKE-OK" } else { "SMOKE-FAIL" };
                    let _ = std::fs::write(p, format!("{verdict} {body}\n"));
                    std::process::exit(0);
                }
                let _ = tx.send(body);
                let _ = p2.send_event(Ev::Quit); // unused in demo, keeps channel alive
            })
            .with_url("cadence://localhost/index.html?screen=live")
            .build(&window)
            .expect("webview (WebView2 runtime missing?)");
        let _ = rx;
        event_loop.run(move |event, _, flow| {
            *flow = ControlFlow::Wait;
            match event {
                Event::WindowEvent { event: WindowEvent::CloseRequested, .. } | Event::UserEvent(Ev::Quit) => {
                    if matches!(event, Event::UserEvent(_)) { return; }
                    *flow = ControlFlow::Exit
                }
                _ => {}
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
    let mi_open = MenuItem::new("Open Cadence", true, None);
    let mi_ins = MenuItem::new("Insights", true, None);
    let mi_rec = MenuItem::new("Recap", true, None);
    let mi_pause = MenuItem::new("Pause or resume capture", true, None);
    let mi_quit = MenuItem::new("Quit Cadence", true, None);
    menu.append_items(&[&mi_panel, &mi_open, &mi_ins, &mi_rec, &mi_pause, &PredefinedMenuItem::separator(), &mi_quit]).expect("menu");
    let (id_panel, id_open, id_ins, id_rec, id_pause, id_quit) =
        (mi_panel.id().clone(), mi_open.id().clone(), mi_ins.id().clone(), mi_rec.id().clone(), mi_pause.id().clone(), mi_quit.id().clone());

    let tray = TrayIconBuilder::new().with_menu(Box::new(menu)).with_menu_on_left_click(false).with_tooltip("Cadence").with_icon(icon()).build();

    let manager = GlobalHotKeyManager::new().expect("hotkey manager");
    let hotkey = HotKey::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyL);
    let hotkey_res = manager.register(hotkey);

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
    let panel_view = webview(&panel, "cadence://localhost/index.html?app=panel", "", proxy.clone());
    let panel_id: WindowId = panel.id();

    let log = selftest.as_ref().and_then(|p| std::fs::File::create(p).ok());
    let mut app = App { panel, panel_view, others: vec![], last_hide: Instant::now() - Duration::from_secs(5), anchor: None, log };
    app.note(&format!("tray-icon: {}", if tray.is_ok() { "created" } else { "FAILED" }));
    app.note(&format!("hotkey Ctrl+Alt+L: {}", if hotkey_res.is_ok() { "registered" } else { "FAILED" }));
    let hotkey_id = hotkey.id();

    if selftest.is_some() {
        // Timed script. The tray click is simulated here (a real one needs the shell's notification area); the hotkey
        // is sent for real by the CI step with keybd_event.
        let p = proxy.clone();
        std::thread::spawn(move || {
            let s = |ms: u64| std::thread::sleep(Duration::from_millis(ms));
            s(1500);
            let _ = p.send_event(Ev::TogglePanel); // show
            s(1500);
            let _ = p.send_event(Ev::Script(include_str!("panel_test.js")));
            s(3500);
            let _ = p.send_event(Ev::TogglePanel); // hide
            s(3000); // real Ctrl+Alt+L arrives around here
            s(6000);
            let _ = p.send_event(Ev::Quit);
        });
    }

    event_loop.run(move |event, target, flow| {
        *flow = ControlFlow::Wait;
        let _keep = (&tray, &manager);
        match event {
            Event::WindowEvent { window_id, event, .. } => match event {
                WindowEvent::Focused(false) if window_id == panel_id => {
                    if selftest.is_none() { app.hide(); }
                }
                WindowEvent::CloseRequested => {
                    if window_id == panel_id {
                        app.hide();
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
                Ev::Hotkey(e) => {
                    if e.id == hotkey_id && e.state == HotKeyState::Pressed {
                        app.note("hotkey-pressed");
                        app.show(true);
                    }
                }
                Ev::Menu(e) => {
                    let id = e.id;
                    if id == id_panel { app.show(false); }
                    else if id == id_open { app.open_screen(target, &proxy, "today"); }
                    else if id == id_ins { app.open_screen(target, &proxy, "insights"); }
                    else if id == id_rec { app.open_screen(target, &proxy, "recap"); }
                    else if id == id_pause { let _ = app.panel_view.evaluate_script("window.cadenceTogglePause && window.cadenceTogglePause()"); }
                    else if id == id_quit { *flow = ControlFlow::Exit; }
                }
                Ev::Script(js) => { let _ = app.panel_view.evaluate_script(js); }
                Ev::Ipc(m) => {
                    if m == "hide" { app.hide(); }
                    else if let Some(s) = m.strip_prefix("open|") { let s = s.to_string(); app.open_screen(target, &proxy, &s); }
                    else if let Some(r) = m.strip_prefix("panel-test|") { app.note(&format!("panel-test {r}")); }
                    else { app.note(&format!("ipc {m}")); }
                }
                Ev::Quit => { app.note("exit"); *flow = ControlFlow::Exit; }
            },
            _ => {}
        }
    });
}
