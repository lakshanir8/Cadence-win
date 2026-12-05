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
            plan_new: String::new(), slip_reason: "reprioritised".into(), confirm_seal: false, busy: false, tx, rx,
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

        egui::Panel::bottom("capture").show(ui, |ui| {
            ui.horizontal(|ui| {
                ui.label("Log");
                let r = ui.add_sized([ui.available_width() - 70.0, 24.0],
                    egui::TextEdit::singleline(&mut self.capture).hint_text("what you did, e.g. Fixed flaky test ACME-482913"));
                let enter = r.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter));
                if (ui.add_enabled(!self.busy, egui::Button::new("Add")).clicked() || enter) && !self.capture.trim().is_empty() {
                    let t = std::mem::take(&mut self.capture);
                    self.act("log", move |c| c.log(&t));
                    r.request_focus();
                }
            });
            ui.small(if self.status.is_empty() { " " } else { &self.status });
        });

        egui::CentralPanel::default().show(ui, |ui| {
            if let Some(e) = &self.error { ui.colored_label(egui::Color32::LIGHT_RED, format!("cadence: {e}")); }
            let Some(day) = self.day.clone() else { ui.label("Loading..."); return; };
            #[cfg(target_arch = "wasm32")]
            ui.colored_label(egui::Color32::from_rgb(230, 170, 60), "Web demo: invented sample data in your browser. The real app is a Windows tray app.");
            ui.heading(format!("Today {}", day.date));
            ui.label(format!("{} of {} planned tasks done{}", day.done_count(), day.tasks.len(), if day.sealed { " - day sealed" } else { "" }));
            ui.separator();
            ui.strong("Plan");
            egui::ScrollArea::vertical().id_salt("plan").max_height(ui.available_height() * 0.45).show(ui, |ui| {
                for t in &day.tasks {
                    ui.horizontal(|ui| {
                        let open = t.status == "open";
                        let mark = match t.status.as_str() { "done" => "[x]", "slipped" => "[>]", "dropped" => "[-]", _ => "[ ]" };
                        ui.monospace(mark);
                        let mut txt = egui::RichText::new(&t.title);
                        if !open { txt = txt.weak(); }
                        ui.label(txt);
                        if let Some(k) = &t.ticket { ui.small(k); }
                        if open && ui.add_enabled(!self.busy, egui::Button::new("Done")).clicked() { let id = t.id.clone(); self.act("done", move |c| c.plan_done(&id)); }
                        if open && ui.add_enabled(!self.busy, egui::Button::new("Slip")).clicked() { let (id, r) = (t.id.clone(), self.slip_reason.clone()); self.act("slip", move |c| c.plan_slip(&id, &r)); }
                        if open && ui.add_enabled(!self.busy, egui::Button::new("Drop")).clicked() { let id = t.id.clone(); self.act("drop", move |c| c.plan_drop(&id)); }
                    });
                }
            });
            ui.horizontal(|ui| {
                let r = ui.add(egui::TextEdit::singleline(&mut self.plan_new).hint_text("add a task to today's plan"));
                let enter = r.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter));
                if (ui.button("Add task").clicked() || enter) && !self.plan_new.trim().is_empty() {
                    let t = std::mem::take(&mut self.plan_new);
                    self.act("plan add", move |c| c.plan_add(&t));
                }
            });
            ui.separator();
            ui.strong(format!("Log ({})", day.entries.len()));
            egui::ScrollArea::vertical().id_salt("log").max_height(ui.available_height() - 40.0).show(ui, |ui| {
                for e in &day.entries {
                    ui.horizontal(|ui| {
                        ui.monospace(e.occurred_at.as_deref().map(clock).unwrap_or_default());
                        ui.label(&e.title);
                        ui.small(&e.kind);
                        if e.status == "proposed" { ui.small("(proposed)"); }
                    });
                }
            });
            ui.separator();
            if self.confirm_seal {
                ui.horizontal(|ui| {
                    ui.label("Seal the day? Open tasks carry to the next workday.");
                    if ui.button("Seal").clicked() { self.confirm_seal = false; self.act("seal", |c| c.seal()); }
                    if ui.button("Cancel").clicked() { self.confirm_seal = false; }
                });
            } else if ui.add_enabled(!day.sealed && !self.busy, egui::Button::new("Seal day")).clicked() { self.confirm_seal = true; }
        });
    }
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
