use serde_json::Value;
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
        Cli { program: std::env::var("CADENCE_CLI").unwrap_or_else(|_| "cadence".into()) }
    }

    /// Runs `cadence <args> --json`, returns the parsed object.
    /// Arguments are passed as an argv vector, never through a shell.
    pub fn run_json(&self, args: &[&str]) -> Result<Value, CliError> { self.run_json_text(args, None) }

    /// `text` goes after `--` so user text starting with a dash is never read as a flag.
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
