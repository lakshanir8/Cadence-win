//! Helper logic. Std only. The only network access is whatever `gh` does itself.
//! The helper never reads or stores a token: `gh` uses its own login.

use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::Command;

pub fn data_dir(get: impl Fn(&str) -> Option<String>) -> Option<PathBuf> {
    if let Some(p) = get("CADENCEWIN_DATA").filter(|s| !s.is_empty()) {
        return Some(PathBuf::from(p));
    }
    get("LOCALAPPDATA").filter(|s| !s.is_empty()).map(|p| Path::new(&p).join("CadenceWin"))
}

/// (year, month, day) from days since 1970-01-01 (civil-from-days).
pub fn civil_from_days(z: i64) -> (i64, u32, u32) {
    let z = z + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let m = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    (if m <= 2 { y + 1 } else { y }, m, d)
}

pub fn iso_date(unix_secs: i64) -> String {
    let (y, m, d) = civil_from_days(unix_secs.div_euclid(86_400));
    format!("{y:04}-{m:02}-{d:02}")
}

pub fn iso_datetime(unix_secs: i64) -> String {
    let s = unix_secs.rem_euclid(86_400);
    format!("{}T{:02}:{:02}:{:02}Z", iso_date(unix_secs), s / 3600, (s % 3600) / 60, s % 60)
}

pub fn valid_date(s: &str) -> bool {
    let b = s.as_bytes();
    b.len() == 10 && b[4] == b'-' && b[7] == b'-' && b.iter().enumerate().all(|(i, c)| i == 4 || i == 7 || c.is_ascii_digit())
}

pub fn json_escape(s: &str) -> String {
    let mut o = String::with_capacity(s.len() + 2);
    o.push('"');
    for c in s.chars() {
        match c {
            '"' => o.push_str("\\\""),
            '\\' => o.push_str("\\\\"),
            '\n' => o.push_str("\\n"),
            '\r' => o.push_str("\\r"),
            '\t' => o.push_str("\\t"),
            c if (c as u32) < 0x20 => o.push_str(&format!("\\u{:04x}", c as u32)),
            c => o.push(c),
        }
    }
    o.push('"');
    o
}

/// Write via temp file then rename, so readers never see a half file.
pub fn write_atomic(path: &Path, data: &[u8]) -> std::io::Result<()> {
    if let Some(p) = path.parent() {
        fs::create_dir_all(p)?;
    }
    let tmp = path.with_extension("tmp");
    {
        let mut f = fs::File::create(&tmp)?;
        f.write_all(data)?;
        f.sync_all()?;
    }
    fs::rename(&tmp, path)
}

pub struct Job {
    pub name: &'static str,
    pub args: Vec<String>,
}

pub fn jobs(since: &str) -> Vec<Job> {
    let s = |v: &[&str]| v.iter().map(|x| x.to_string()).collect::<Vec<_>>();
    let mut prs = s(&["search", "prs", "--author=@me", "--limit", "100", "--json", "number,title,repository,state,createdAt,updatedAt,closedAt,url"]);
    prs.push(format!("--updated=>={since}"));
    let mut commits = s(&["search", "commits", "--author=@me", "--limit", "100", "--json", "sha,commit,repository,url"]);
    commits.push(format!("--author-date=>={since}"));
    vec![
        Job { name: "user", args: s(&["api", "user"]) },
        Job { name: "prs", args: prs },
        Job { name: "commits", args: commits },
    ]
}

pub struct JobResult {
    pub name: String,
    pub ok: bool,
    pub exit: Option<i32>,
    pub bytes: usize,
    pub error: String,
}

pub fn run_gh(gh: &str, args: &[String]) -> Result<(Option<i32>, Vec<u8>, String), String> {
    let out = Command::new(gh).args(args).output().map_err(|e| format!("cannot start '{gh}': {e}"))?;
    let err: String = String::from_utf8_lossy(&out.stderr).chars().take(400).collect();
    Ok((out.status.code(), out.stdout, err))
}

/// Run every job, write `<data>/helper/out/<name>.json` for successes and `<data>/helper/status.json` always.
pub fn collect(data: &Path, gh: &str, since: &str, now: i64) -> Vec<JobResult> {
    let out_dir = data.join("helper").join("out");
    let mut results = Vec::new();
    for job in jobs(since) {
        let r = match run_gh(gh, &job.args) {
            Ok((code, stdout, err)) => {
                let ok = code == Some(0) && !stdout.is_empty();
                let mut error = if ok { String::new() } else { err };
                if ok && write_atomic(&out_dir.join(format!("{}.json", job.name)), &stdout).is_err() {
                    error = "could not write output file".into();
                }
                JobResult { name: job.name.into(), ok: ok && error.is_empty(), exit: code, bytes: stdout.len(), error }
            }
            Err(e) => JobResult { name: job.name.into(), ok: false, exit: None, bytes: 0, error: e },
        };
        results.push(r);
    }
    let _ = write_atomic(&data.join("helper").join("status.json"), status_json(&results, since, now).as_bytes());
    results
}

pub fn status_json(results: &[JobResult], since: &str, now: i64) -> String {
    let items: Vec<String> = results
        .iter()
        .map(|r| {
            format!(
                "{{\"name\":{},\"ok\":{},\"exit\":{},\"bytes\":{},\"error\":{}}}",
                json_escape(&r.name),
                r.ok,
                r.exit.map_or("null".into(), |c| c.to_string()),
                r.bytes,
                json_escape(&r.error)
            )
        })
        .collect();
    format!(
        "{{\"finishedAt\":{},\"since\":{},\"allOk\":{},\"jobs\":[{}]}}\n",
        json_escape(&iso_datetime(now)),
        json_escape(since),
        results.iter().all(|r| r.ok),
        items.join(",")
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn dates() {
        assert_eq!(iso_date(0), "1970-01-01");
        assert_eq!(iso_datetime(1_796_416_000), "2026-12-04T20:26:40Z");
        assert_eq!(iso_date(1_709_164_800), "2024-02-29");
        assert!(valid_date("2026-12-05") && !valid_date("2026-1-05") && !valid_date("2026-12-0x"));
    }
    #[test]
    fn escape() {
        assert_eq!(json_escape("a\"b\\c\nd"), "\"a\\\"b\\\\c\\nd\"");
    }
    #[test]
    fn job_list() {
        let j = jobs("2026-12-01");
        assert_eq!(j.len(), 3);
        assert!(j[1].args.contains(&"--updated=>=2026-12-01".to_string()));
    }
    #[test]
    fn missing_gh_is_reported() {
        let d = std::env::temp_dir().join(format!("cw-helper-test-{}", std::process::id()));
        let r = collect(&d, "/nonexistent/gh-binary", "2026-12-01", 0);
        assert!(r.iter().all(|x| !x.ok));
        let st = fs::read_to_string(d.join("helper/status.json")).unwrap();
        assert!(st.contains("\"allOk\":false"));
        let _ = fs::remove_dir_all(d);
    }
}
