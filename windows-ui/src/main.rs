use cadence_ui::{cli::{Cli, CliError}, model::{clock, DayView}};
use eframe::egui;
use std::sync::mpsc::{channel, Receiver, Sender};

/// Native: worker thread. Browser demo: run inline (no threads in wasm, calls are in-memory).
fn run_bg(f: impl FnOnce() + Send + 'static) {
    #[cfg(not(target_arch = "wasm32"))]
    { std::thread::spawn(f); }
    #[cfg(target_arch = "wasm32")]
    { f(); }
}

enum Msg { Day(Result<DayView, String>), Done(Result<String, String>) }

struct App {
    cli: Cli,
    day: Option<DayView>,
    error: Option<String>,
    status: String,
    capture: String,
    plan_new: String,
    slip_reason: String,
    confirm_seal: bool,
    dark: bool,
    busy: bool,
    tx: Sender<Msg>,
    rx: Receiver<Msg>,
    last_refresh: web_time::Instant,
    smoke: Option<Smoke>,
}

/// `--smoke FILE`: open the window, draw some frames, write what happened to FILE, close.
/// Used by the AppContainer test. Reports the GPU adapter eframe got.
struct Smoke { file: String, started: web_time::Instant, frames: u32, first_frame_ms: Option<u128>, day_ms: Option<u128> }

fn fetch(cli: &Cli) -> Result<DayView, String> {
    let v = cli.today().map_err(|e: CliError| e.message)?;
    DayView::from_json(&v)
}

impl App {
    fn new() -> App {
        let (tx, rx) = channel();
        let mut a = App { cli: Cli::from_env(), day: None, error: None, status: String::new(), capture: String::new(),
            plan_new: String::new(), slip_reason: "reprioritised".into(), confirm_seal: false, dark: false, busy: false, tx, rx,
            last_refresh: web_time::Instant::now(), smoke: None };
        a.refresh();
        a
    }
    fn refresh(&mut self) {
        self.last_refresh = web_time::Instant::now();
        let (cli, tx) = (self.cli.clone(), self.tx.clone());
        run_bg(move || { let _ = tx.send(Msg::Day(fetch(&cli))); });
    }
    /// Runs a write through the CLI on a worker thread, then refreshes.
    fn act(&mut self, label: &str, f: impl FnOnce(&Cli) -> Result<serde_json::Value, CliError> + Send + 'static) {
        self.busy = true;
        let (cli, tx, label) = (self.cli.clone(), self.tx.clone(), label.to_string());
        run_bg(move || {
            let r = f(&cli).map(|_| label).map_err(|e| e.message);
            let _ = tx.send(Msg::Done(r));
        });
    }
}

impl eframe::App for App {
    fn ui(&mut self, ui: &mut egui::Ui, frame: &mut eframe::Frame) {
        let ctx = ui.ctx().clone();
        #[cfg(not(target_arch = "wasm32"))]
        if let Some(sm) = &mut self.smoke {
            sm.frames += 1;
            if sm.first_frame_ms.is_none() { sm.first_frame_ms = Some(sm.started.elapsed().as_millis()); }
            if sm.frames >= 30 && sm.started.elapsed().as_secs() >= 3 {
                let adapter = frame.wgpu_render_state().map(|r| format!("{:?}", r.adapter.get_info())).unwrap_or_else(|| "no wgpu render state".into());
                let today = match &self.day { Some(d) => format!("ok date={} tasks={} entries={}", d.date, d.tasks.len(), d.entries.len()), None => format!("no day loaded; error={:?}", self.error) };
                let _ = std::fs::write(&sm.file, format!("SMOKE-OK frames={}\nadapter={}\ncli_today={}\nfirst_frame_ms_after_main_start={:?}\nday_rendered_ms_after_main_start={:?}\n", sm.frames, adapter, today, sm.first_frame_ms, sm.day_ms));
                ctx.send_viewport_cmd(egui::ViewportCommand::Close);
            }
        }
        while let Ok(m) = self.rx.try_recv() {
            match m {
                Msg::Day(Ok(d)) => { self.day = Some(d); self.error = None; if let Some(sm) = &mut self.smoke { if sm.day_ms.is_none() { sm.day_ms = Some(sm.started.elapsed().as_millis()); } } }
                Msg::Day(Err(e)) => self.error = Some(e),
                Msg::Done(Ok(l)) => { self.busy = false; self.status = format!("{l}: ok"); self.refresh(); }
                Msg::Done(Err(e)) => { self.busy = false; self.status = format!("failed: {e}"); }
            }
        }
        // The store can change under us (hooks, collectors). Poll every 5 s.
        if self.last_refresh.elapsed().as_secs() >= 5 { self.refresh(); }
        ctx.request_repaint_after(std::time::Duration::from_secs(1));

        let p = Palette::get(self.dark);
        apply_visuals(&ctx, &p);
        egui::CentralPanel::default().frame(egui::Frame::new().fill(p.canvas)).show_inside(ui, |ui| {
            egui::ScrollArea::vertical().auto_shrink([false, false]).show(ui, |ui| {
                ui.add_space(12.0);
                // The menu-bar panel from the original design: one 340 pt card, centred.
                let w = 340.0f32.min(ui.available_width() - 16.0);
                ui.vertical_centered(|ui| {
                    ui.allocate_ui_with_layout(egui::vec2(w, 0.0), egui::Layout::top_down(egui::Align::Min), |ui| {
                        self.card(ui, &p);
                    });
                });
                ui.add_space(12.0);
            });
        });
    }
}

struct Palette { canvas: egui::Color32, card: egui::Color32, track: egui::Color32, ink: egui::Color32, ink2: egui::Color32, ink3: egui::Color32, line: egui::Color32, brand: egui::Color32, on_brand: egui::Color32, good: egui::Color32, warn: egui::Color32 }

impl Palette {
    /// Values from the original Cadence tokens (Sources/CadenceUI/Tokens/CadenceColor.swift), light then dark.
    fn get(dark: bool) -> Palette {
        let c = egui::Color32::from_rgb;
        if dark {
            Palette { canvas: c(0x10, 0x0E, 0x17), card: c(0x1C, 0x19, 0x26), track: c(0x2B, 0x27, 0x38), ink: c(0xF7, 0xF5, 0xFB), ink2: c(0xB6, 0xB3, 0xC3), ink3: c(0x97, 0x94, 0xA5),
                line: egui::Color32::from_white_alpha(0x12), brand: c(0xFF, 0x7A, 0x4D), on_brand: c(0x2A, 0x0E, 0x04), good: c(0x3E, 0xDD, 0x9F), warn: c(0xFF, 0x8C, 0x5A) }
        } else {
            Palette { canvas: c(0xF2, 0xF1, 0xF7), card: c(0xFF, 0xFF, 0xFF), track: c(0xEE, 0xED, 0xF3), ink: c(0x12, 0x11, 0x16), ink2: c(0x5B, 0x59, 0x65), ink3: c(0x66, 0x64, 0x70),
                line: egui::Color32::from_black_alpha(0x0F), brand: c(0xC4, 0x42, 0x1B), on_brand: c(0xFF, 0xFF, 0xFF), good: c(0x0A, 0x6F, 0x47), warn: c(0xA9, 0x32, 0x06) }
        }
    }
}

fn apply_visuals(ctx: &egui::Context, p: &Palette) {
    let mut v = if p.canvas.r() < 0x40 { egui::Visuals::dark() } else { egui::Visuals::light() };
    v.panel_fill = p.canvas;
    v.window_fill = p.card;
    v.override_text_color = Some(p.ink);
    v.widgets.inactive.weak_bg_fill = p.track;
    v.widgets.hovered.weak_bg_fill = p.track;
    v.widgets.active.weak_bg_fill = p.track;
    v.widgets.inactive.bg_stroke = egui::Stroke::NONE;
    v.widgets.hovered.bg_stroke = egui::Stroke::NONE;
    v.extreme_bg_color = p.track;
    v.selection.bg_fill = p.brand;
    ctx.set_visuals(v);
}

fn weekday(date: &str) -> &'static str {
    // Sakamoto's method; date is YYYY-MM-DD.
    let n: Vec<i32> = date.split('-').filter_map(|x| x.parse().ok()).collect();
    if n.len() != 3 { return "Today"; }
    let t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
    let (mut y, m, d) = (n[0], n[1], n[2]);
    if m < 3 { y -= 1; }
    let w = (y + y / 4 - y / 100 + y / 400 + t[(m - 1) as usize] + d) % 7;
    ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][w as usize]
}

fn month_day(date: &str) -> String {
    let n: Vec<usize> = date.split('-').filter_map(|x| x.parse().ok()).collect();
    if n.len() != 3 { return String::new(); }
    let names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    format!("{} {}", n[2], names[(n[1] - 1) % 12])
}

impl App {
    fn card(&mut self, ui: &mut egui::Ui, p: &Palette) {
        let rt = |s: &str, size: f32, c: egui::Color32| egui::RichText::new(s).size(size).color(c);
        egui::Frame::new().fill(p.card).corner_radius(24.0).inner_margin(egui::Margin::same(16)).show(ui, |ui| {
            ui.set_width(ui.available_width());
            if let Some(e) = &self.error { ui.colored_label(p.warn, format!("cadence: {e}")); }
            let Some(day) = self.day.clone() else { ui.label("Loading..."); return; };
            let open = day.tasks.iter().filter(|t| t.status == "open").count();
            let done = day.done_count();
            let first = day.entries.iter().filter_map(|e| e.occurred_at.as_deref()).map(clock).min().unwrap_or_default();
            // Headline and subtitle, as in the panel states sheet.
            let head = if day.sealed { "Plan settled, day closed.".to_string() }
                else if done == 0 { format!("{} is wide open.", weekday(&day.date)) }
                else { "Right in your rhythm.".to_string() };
            ui.label(rt(&head, 17.0, p.ink).strong());
            let sub = if day.entries.is_empty() { format!("{} {}.", weekday(&day.date), month_day(&day.date)) }
                else if day.sealed { format!("Sealed, {} items logged.", day.entries.len()) }
                else { format!("{} items logged since {}.", day.entries.len(), first) };
            ui.label(rt(&sub, 12.0, p.ink2));
            ui.add_space(12.0);
            // Section label with the count on the right.
            ui.horizontal(|ui| {
                ui.label(rt(if day.sealed { "Plan, sealed" } else { "Today's plan" }, 11.0, p.ink3).strong());
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    ui.label(rt(&format!("{} of {}", done, day.tasks.len()), 11.0, p.ink3).strong());
                });
            });
            ui.add_space(4.0);
            // Task rows, 40 pt, round check on the left.
            for t in &day.tasks {
                let is_open = t.status == "open";
                let (row, _) = ui.allocate_exact_size(egui::vec2(ui.available_width(), 40.0), egui::Sense::hover());
                let hovered = ui.rect_contains_pointer(row);
                let c = egui::pos2(row.left() + 11.0, row.center().y);
                let check = egui::Rect::from_center_size(c, egui::vec2(22.0, 22.0));
                let resp = ui.interact(check, ui.id().with(("chk", &t.id)), egui::Sense::click());
                let painter = ui.painter();
                match t.status.as_str() {
                    "done" => {
                        painter.circle_filled(c, 9.0, p.ink2);
                        painter.line_segment([c + egui::vec2(-4.0, 0.5), c + egui::vec2(-1.0, 3.5)], egui::Stroke::new(1.8, p.card));
                        painter.line_segment([c + egui::vec2(-1.0, 3.5), c + egui::vec2(4.5, -3.0)], egui::Stroke::new(1.8, p.card));
                    }
                    "dropped" => { painter.text(c, egui::Align2::CENTER_CENTER, "x", egui::FontId::proportional(14.0), p.ink3); }
                    "slipped" => { painter.circle_stroke(c, 8.5, egui::Stroke::new(1.3, p.ink3)); }
                    _ => { painter.circle_stroke(c, 8.5, egui::Stroke::new(1.5, if resp.hovered() { p.ink } else { p.ink2 })); }
                }
                if is_open && resp.clicked() && !self.busy { let id = t.id.clone(); self.act("done", move |c| c.plan_done(&id)); }
                let tx = row.left() + 30.0;
                let mut label = rt(&t.title, 14.0, if is_open { p.ink } else { p.ink2 });
                if t.status == "dropped" { label = label.strikethrough(); }
                let galley = ui.painter().layout_no_wrap(label.text().to_string(), egui::FontId::proportional(14.0), if is_open { p.ink } else { p.ink2 });
                let ty = row.center().y - galley.size().y / 2.0;
                let tr = galley.size().x;
                ui.painter().galley(egui::pos2(tx, ty), galley, p.ink);
                if t.status == "dropped" { ui.painter().line_segment([egui::pos2(tx, row.center().y), egui::pos2(tx + tr, row.center().y)], egui::Stroke::new(1.0, p.ink3)); }
                if let Some(k) = &t.ticket {
                    let kr = egui::Rect::from_min_size(egui::pos2(tx + tr + 6.0, row.center().y - 8.0), egui::vec2(8.0 + k.len() as f32 * 6.4, 16.0));
                    if kr.right() < row.right() - 90.0 {
                        ui.painter().rect_filled(kr, 5.0, p.track);
                        ui.painter().text(kr.center(), egui::Align2::CENTER_CENTER, k, egui::FontId::monospace(10.0), p.ink2);
                    }
                }
                if is_open && hovered {
                    let mut x = row.right();
                    for (lab, kind) in [("Drop", 2), ("Slip", 1)] {
                        let r = egui::Rect::from_min_size(egui::pos2(x - 36.0, row.center().y - 11.0), egui::vec2(36.0, 22.0));
                        x -= 38.0;
                        let rs = ui.interact(r, ui.id().with(("act", &t.id, kind)), egui::Sense::click());
                        ui.painter().rect_filled(r, 11.0, if rs.hovered() { p.line } else { p.track });
                        ui.painter().text(r.center(), egui::Align2::CENTER_CENTER, lab, egui::FontId::proportional(11.0), p.ink2);
                        if rs.clicked() && !self.busy {
                            let (id, reason) = (t.id.clone(), self.slip_reason.clone());
                            if kind == 1 { self.act("slip", move |c| c.plan_slip(&id, &reason)); } else { self.act("drop", move |c| c.plan_drop(&id)); }
                        }
                    }
                }
            }
            ui.add_space(8.0);
            // Add a task, then the capture field ("Log something") with its shortcut hint.
            let field = |ui: &mut egui::Ui, text: &mut String, hint: &str, key: &str, p: &Palette| -> bool {
                let mut enter = false;
                egui::Frame::new().fill(p.track).corner_radius(12.0).inner_margin(egui::Margin::symmetric(12, 8)).show(ui, |ui| {
                    ui.horizontal(|ui| {
                        let w = ui.available_width() - 56.0;
                        let r = ui.add(egui::TextEdit::singleline(text).hint_text(egui::RichText::new(hint).color(p.ink3)).frame(egui::Frame::NONE).desired_width(w));
                        enter = r.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter));
                        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| { ui.label(egui::RichText::new(key).size(10.0).monospace().color(p.ink3)); });
                    });
                });
                enter
            };
            if !day.sealed {
                if field(ui, &mut self.plan_new, "Add a task to today's plan", "Enter", p) && !self.plan_new.trim().is_empty() {
                    let t = std::mem::take(&mut self.plan_new);
                    self.act("plan add", move |c| c.plan_add(&t));
                }
                ui.add_space(6.0);
                if field(ui, &mut self.capture, "Log something", "Ctrl+Alt+L", p) && !self.capture.trim().is_empty() {
                    let t = std::mem::take(&mut self.capture);
                    self.act("log", move |c| c.log(&t));
                }
                ui.add_space(8.0);
                // One primary action per state: the black pill.
                if self.confirm_seal {
                    ui.label(rt("Seal the day? Open tasks carry to the next workday.", 12.0, p.ink2));
                    ui.horizontal(|ui| {
                        if pill(ui, "Seal", p, true).clicked() { self.confirm_seal = false; self.act("seal", |c| c.seal()); }
                        if pill(ui, "Cancel", p, false).clicked() { self.confirm_seal = false; }
                    });
                } else {
                    let label = if open == 0 { "Seal the day".to_string() } else { format!("Wrap up, {open} open") };
                    if pill(ui, &label, p, true).clicked() && !self.busy { self.confirm_seal = true; }
                }
            } else {
                ui.add_space(4.0);
                ui.label(rt(&format!("Log ({})", day.entries.len()), 11.0, p.ink3).strong());
                for e in &day.entries {
                    ui.horizontal(|ui| { ui.label(egui::RichText::new(e.occurred_at.as_deref().map(clock).unwrap_or_default()).monospace().size(11.0).color(p.ink3)); ui.label(rt(&e.title, 13.0, p.ink)); });
                }
            }
            ui.add_space(4.0);
            if !self.status.is_empty() { ui.label(rt(&self.status, 10.0, p.ink3)); }
            // Footer links, as in the original panel. Only the theme switch does anything in this demo.
            ui.add_space(6.0);
            ui.horizontal(|ui| {
                for l in ["Open Cadence", "Insights", "Recap"] { ui.label(rt(l, 12.0, p.ink2).strong()); ui.add_space(4.0); }
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    if ui.add(egui::Label::new(rt(if self.dark { "Light" } else { "Dark" }, 12.0, p.ink2).strong()).sense(egui::Sense::click())).clicked() { self.dark = !self.dark; }
                });
            });
        });
    }
}

/// Capsule button, 40 pt tall: black (ink) fill when primary, quiet track fill otherwise.
fn pill(ui: &mut egui::Ui, text: &str, p: &Palette, primary: bool) -> egui::Response {
    let (fill, fg) = if primary { (egui::Color32::from_rgb(0x12, 0x11, 0x16), egui::Color32::WHITE) } else { (p.track, p.ink) };
    let w = if primary { ui.available_width().min(500.0) } else { 90.0 };
    let (rect, resp) = ui.allocate_exact_size(egui::vec2(w, 40.0), egui::Sense::click());
    let fill = if resp.hovered() { fill.gamma_multiply(0.88) } else { fill };
    ui.painter().rect_filled(rect, 20.0, fill);
    ui.painter().text(rect.left_center() + egui::vec2(16.0, 0.0), egui::Align2::LEFT_CENTER, text, egui::FontId::proportional(14.0), fg);
    if primary { ui.painter().text(rect.right_center() - egui::vec2(16.0, 0.0), egui::Align2::RIGHT_CENTER, "Ctrl+Enter", egui::FontId::monospace(10.0), fg.gamma_multiply(0.6)); }
    resp
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    let t0 = web_time::Instant::now();
    let args: Vec<String> = std::env::args().collect();
    let smoke_file = args.iter().position(|a| a == "--smoke").and_then(|i| args.get(i + 1)).cloned();
    let opts = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default().with_inner_size([460.0, 640.0]).with_title("Cadence"),
        ..Default::default()
    };
    let sf = smoke_file.clone();
    let r = eframe::run_native("Cadence", opts, Box::new(move |_| {
        let mut a = App::new();
        let _ = &a;
        a.smoke = sf.map(|file| Smoke { file, started: t0, frames: 0, first_frame_ms: None, day_ms: None });
        Ok(Box::new(a))
    }));
    if let Err(e) = r {
        if let Some(f) = smoke_file { let _ = std::fs::write(f, format!("SMOKE-FAIL window did not start: {e}\n")); }
        eprintln!("cadence-ui: {e}");
        std::process::exit(1);
    }
}

#[cfg(target_arch = "wasm32")]
fn main() {
    use eframe::wasm_bindgen::JsCast as _;
    wasm_bindgen_futures::spawn_local(async {
        let document = web_sys::window().expect("No window").document().expect("No document");
        let canvas = document.get_element_by_id("the_canvas_id").expect("canvas missing")
            .dyn_into::<web_sys::HtmlCanvasElement>().expect("not a canvas");
        let r = eframe::WebRunner::new()
            .start(canvas, eframe::WebOptions::default(), Box::new(|_| Ok(Box::new(App::new())))).await;
        if let Some(l) = document.get_element_by_id("loading_text") {
            match r {
                Ok(()) => l.remove(),
                Err(e) => { l.set_inner_html("<p>The demo could not start (needs WebGL or WebGPU).</p>"); panic!("start failed: {e:?}"); }
            }
        }
    });
}
