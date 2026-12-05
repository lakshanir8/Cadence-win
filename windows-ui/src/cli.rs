use serde_json::Value;
#[cfg(not(target_arch = "wasm32"))]
use std::process::{Command, Stdio};

/// Runs the cadence CLI. Binary comes from `CADENCE_CLI`, else `cadence` on PATH.
#[derive(Clone, Debug)]
pub struct Cli {
    pub program: String,
}

#[derive(Debug)]
pub struct CliError {
    pub code: Option<i32>,
    pub message: String,
}

impl Cli {
    pub fn from_env() -> Cli {
        #[cfg(not(target_arch = "wasm32"))]
        { Cli { program: std::env::var("CADENCE_CLI").unwrap_or_else(|_| "cadence".into()) } }
        #[cfg(target_arch = "wasm32")]
        { Cli { program: "demo".into() } }
    }

    /// Runs `cadence <args> --json`, returns the parsed object.
    /// Arguments are passed as an argv vector, never through a shell.
    pub fn run_json(&self, args: &[&str]) -> Result<Value, CliError> { self.run_json_text(args, None) }

    /// `text` goes after `--` so user text starting with a dash is never read as a flag.
    #[cfg(target_arch = "wasm32")]
    pub fn run_json_text(&self, args: &[&str], text: Option<&str>) -> Result<Value, CliError> {
        demo::run(args, text).map_err(|m| CliError { code: Some(4), message: m })
    }

    #[cfg(not(target_arch = "wasm32"))]
    pub fn run_json_text(&self, args: &[&str], text: Option<&str>) -> Result<Value, CliError> {
        let mut cmd = Command::new(&self.program);
        cmd.args(args).arg("--json");
        if let Some(t) = text { cmd.arg("--").arg(t); }
        // Not Stdio::null(): opening the NUL device fails inside an AppContainer (os error 5, seen on the Windows runner).
        cmd.stdin(Stdio::piped());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
        }
        let out = cmd.output().map_err(|e| CliError { code: None, message: format!("cannot run {}: {e}", self.program) })?;
        if !out.status.success() {
            let msg = String::from_utf8_lossy(&out.stderr).trim().to_string();
            return Err(CliError { code: out.status.code(), message: if msg.is_empty() { "cadence failed".into() } else { msg } });
        }
        serde_json::from_slice(&out.stdout).map_err(|e| CliError { code: out.status.code(), message: format!("bad JSON from cadence: {e}") })
    }

    pub fn today(&self) -> Result<Value, CliError> { self.run_json(&["today"]) }
    /// Capture bar: the CLI parses the line (kind, ticket, quantity).
    pub fn log(&self, text: &str) -> Result<Value, CliError> { self.run_json_text(&["log"], Some(text)) }
    pub fn plan_add(&self, title: &str) -> Result<Value, CliError> { self.run_json_text(&["plan", "add"], Some(title)) }
    pub fn plan_done(&self, id: &str) -> Result<Value, CliError> { self.run_json(&["plan", "done", id]) }
    pub fn plan_slip(&self, id: &str, reason: &str) -> Result<Value, CliError> { self.run_json(&["plan", "slip", id, "--reason", reason]) }
    pub fn plan_drop(&self, id: &str) -> Result<Value, CliError> { self.run_json(&["plan", "drop", id]) }
    pub fn seal(&self) -> Result<Value, CliError> { self.run_json(&["day", "seal"]) }
}

/// Browser demo only: an in-memory fake day with invented sample data. No process, no file, no network.
#[cfg(target_arch = "wasm32")]
mod demo {
    use serde_json::{json, Value};
    use std::cell::RefCell;

    struct T { id: String, title: String, status: String, ticket: Option<String> }
    struct E { id: String, title: String, kind: String, at: String }
    struct State { tasks: Vec<T>, entries: Vec<E>, sealed: bool, next: u32 }

    thread_local! { static ST: RefCell<State> = RefCell::new(seed()); }

    fn seed() -> State {
        let t = |i: &str, title: &str, st: &str, k: Option<&str>| T { id: i.into(), title: title.into(), status: st.into(), ticket: k.map(Into::into) };
        let e = |i: &str, title: &str, k: &str, at: &str| E { id: i.into(), title: title.into(), kind: k.into(), at: at.into() };
        State {
            tasks: vec![
                t("t1", "Review the payments retry PR", "done", Some("DEMO-101")),
                t("t2", "Write the migration notes", "open", Some("DEMO-102")),
                t("t3", "Fix flaky search test", "open", Some("DEMO-103")),
                t("t4", "Reply to the vendor about the invoice", "open", None),
                t("t5", "Plan next week's release checklist", "open", None),
            ],
            entries: vec![
                e("e1", "Standup with the team", "meeting", "2026-12-06T09:30:00+05:30"),
                e("e2", "Reviewed the payments retry PR", "work", "2026-12-06T11:05:00+05:30"),
                e("e3", "Deep work: migration script", "focus", "2026-12-06T14:20:00+05:30"),
            ],
            sealed: false,
            next: 10,
        }
    }

    fn view(s: &State) -> Value {
        json!({
            "day": { "date": "2026-12-06", "kind": "workday", "sealed_at": if s.sealed { json!("2026-12-06T18:00:00+05:30") } else { Value::Null } },
            "tasks": s.tasks.iter().map(|t| json!({ "id": t.id, "title": t.title, "status": t.status, "ticket": t.ticket.as_ref().map(|k| json!({"key": k})) })).collect::<Vec<_>>(),
            "entries": s.entries.iter().map(|e| json!({ "id": e.id, "title": e.title, "kind": e.kind, "status": "confirmed", "occurred_at": e.at })).collect::<Vec<_>>(),
        })
    }

    pub fn run(args: &[&str], text: Option<&str>) -> Result<Value, String> {
        ST.with(|c| {
            let mut s = c.borrow_mut();
            if s.sealed && args != ["today"] { return Err("day is sealed (demo)".into()); }
            match args {
                ["today"] => {}
                ["log"] => {
                    s.next += 1;
                    let id = format!("e{}", s.next);
                    let n = s.entries.len() as u32;
                    s.entries.push(E { id, title: text.unwrap_or("").into(), kind: "work".into(), at: format!("2026-12-06T{:02}:{:02}:00+05:30", 15 + n / 6, (n * 10) % 60) });
                }
                ["plan", "add"] => {
                    s.next += 1;
                    let id = format!("t{}", s.next);
                    s.tasks.push(T { id, title: text.unwrap_or("").into(), status: "open".into(), ticket: None });
                }
                ["plan", op, id, ..] => {
                    let st = match *op { "done" => "done", "slip" => "slipped", "drop" => "dropped", _ => return Err("unknown plan command".into()) };
                    match s.tasks.iter_mut().find(|t| t.id == *id) { Some(t) => t.status = st.into(), None => return Err("no such task".into()) }
                }
                ["day", "seal"] => s.sealed = true,
                _ => return Err("unknown command (demo)".into()),
            }
            Ok(view(&s))
        })
    }
}
