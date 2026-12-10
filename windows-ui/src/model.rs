//! Day view parsed from `cadence today --json` (shape taken from upstream
//! DayRendering.swift and PlanTask.swift; not yet checked against the Windows CLI output).
use serde_json::Value;

#[derive(Debug, Clone, PartialEq, Default)]
pub struct Task {
    pub id: String,
    pub title: String,
    pub status: String,
    pub ticket: Option<String>,
    pub estimate_min: Option<i64>,
    pub after_seal: bool,
}

#[derive(Debug, Clone, PartialEq, Default)]
pub struct Entry {
    pub id: String,
    pub title: String,
    pub kind: String,
    pub status: String,
    pub occurred_at: Option<String>,
    pub ticket: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Default)]
pub struct DayView {
    pub date: String,
    pub kind: String,
    pub sealed: bool,
    pub tasks: Vec<Task>,
    pub entries: Vec<Entry>,
}

fn s(v: &Value, k: &str) -> String {
    v.get(k).and_then(Value::as_str).unwrap_or("").to_string()
}
fn os(v: &Value, k: &str) -> Option<String> {
    v.get(k).and_then(Value::as_str).map(str::to_string)
}

impl DayView {
    pub fn from_json(v: &Value) -> Result<DayView, String> {
        let day = v.get("day").ok_or("missing \"day\"")?;
        let tasks = v
            .get("tasks")
            .and_then(Value::as_array)
            .ok_or("missing \"tasks\"")?
            .iter()
            .map(|t| Task {
                id: s(t, "id"),
                title: s(t, "title"),
                status: s(t, "status"),
                ticket: t.get("ticket").and_then(|x| x.get("key")).and_then(Value::as_str).map(str::to_string),
                estimate_min: t.get("estimate_min").and_then(Value::as_i64),
                after_seal: t.get("after_seal").and_then(Value::as_bool).unwrap_or(false),
            })
            .collect();
        let entries = v
            .get("entries")
            .and_then(Value::as_array)
            .ok_or("missing \"entries\"")?
            .iter()
            .map(|e| Entry {
                id: s(e, "id"),
                title: s(e, "title"),
                kind: s(e, "kind"),
                status: s(e, "status"),
                occurred_at: os(e, "occurred_at"),
                ticket: e.get("ticket").and_then(|x| x.get("key")).and_then(Value::as_str).map(str::to_string),
            })
            .collect();
        Ok(DayView {
            date: s(day, "date"),
            kind: s(day, "kind"),
            sealed: day.get("sealed_at").map(|x| !x.is_null()).unwrap_or(false),
            tasks,
            entries,
        })
    }

    pub fn done_count(&self) -> usize {
        self.tasks.iter().filter(|t| t.status == "done").count()
    }
}

/// "2026-12-05T09:30:00+05:30" -> "09:30"
pub fn clock(ts: &str) -> String {
    ts.split('T').nth(1).map(|t| t.chars().take(5).collect()).unwrap_or_default()
}
