// Opt-in update check. Off by default. Notify only: it never downloads or installs anything.
//
// When the user switches it on (tray menu "Check for updates", or `--update-check on`), the shell asks
// GitHub's public releases API for the latest release of the Cadence-win repo, at most once a day, and
// shows "Update available" if the tag is newer than this build. One GET, no identifiers, no body, no cookies.
// While it is off the shell makes no request at all. The request is made by the system curl.exe, so the
// app's own web view (and its no-network setup) is not involved.

use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};

pub const FEED_URL: &str = "https://api.github.com/repos/lakshanir8/Cadence-win/releases/latest";
pub const PAGE_PREFIX: &str = "https://github.com/lakshanir8/Cadence-win/";
pub const CURRENT: &str = env!("CARGO_PKG_VERSION");
const DAY_SECS: u64 = 24 * 60 * 60;

/// "v1.2.3", "1.2" or "1.2.3-rc1" -> (1,2,3). None if there is no leading number.
pub fn parse_version(s: &str) -> Option<(u64, u64, u64)> {
    let s = s.trim().trim_start_matches(['v', 'V']);
    let core = s.split(['-', '+']).next()?;
    let mut it = core.split('.');
    let a = it.next()?.parse().ok()?;
    let b = it.next().map(|x| x.parse().ok()).unwrap_or(Some(0))?;
    let c = it.next().map(|x| x.parse().ok()).unwrap_or(Some(0))?;
    if it.next().is_some() { return None; }
    Some((a, b, c))
}

pub fn is_newer(current: &str, tag: &str) -> bool {
    match (parse_version(current), parse_version(tag)) {
        (Some(c), Some(t)) => t > c,
        _ => false,
    }
}

/// Reads GitHub's "latest release" JSON. Returns (tag, page url) only for a published, non-prerelease release
/// whose page lives in our own repo. Anything else (404 body, draft, odd url) is None.
pub fn parse_release(json: &str) -> Option<(String, String)> {
    let v: serde_json::Value = serde_json::from_str(json).ok()?;
    if v["draft"].as_bool().unwrap_or(false) || v["prerelease"].as_bool().unwrap_or(false) { return None; }
    let tag = v["tag_name"].as_str()?.to_string();
    let url = v["html_url"].as_str()?.to_string();
    if !url.starts_with(PAGE_PREFIX) || parse_version(&tag).is_none() { return None; }
    Some((tag, url))
}

#[derive(Clone, Debug, PartialEq)]
pub struct Prefs { pub enabled: bool, pub last_checked: u64 }

fn home() -> PathBuf {
    std::env::var("CADENCE_HOME").ok().map(PathBuf::from).unwrap_or_else(|| {
        PathBuf::from(std::env::var("LOCALAPPDATA").unwrap_or_default()).join("CadenceWin")
    })
}
fn prefs_path() -> PathBuf { home().join("update-check.json") }
fn now() -> u64 { SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0) }

pub fn load() -> Prefs {
    let v: Option<serde_json::Value> = std::fs::read_to_string(prefs_path()).ok().and_then(|s| serde_json::from_str(&s).ok());
    match v {
        Some(v) => Prefs { enabled: v["enabled"].as_bool().unwrap_or(false), last_checked: v["last_checked"].as_u64().unwrap_or(0) },
        None => Prefs { enabled: false, last_checked: 0 }, // no file means off
    }
}
pub fn save(p: &Prefs) -> Result<(), String> {
    let path = prefs_path();
    if let Some(d) = path.parent() { std::fs::create_dir_all(d).map_err(|e| e.to_string())?; }
    std::fs::write(path, serde_json::json!({"enabled": p.enabled, "last_checked": p.last_checked}).to_string()).map_err(|e| e.to_string())
}
pub fn set_enabled(on: bool) -> Result<(), String> {
    let mut p = load();
    p.enabled = on;
    if on { p.last_checked = 0; } // a fresh opt-in checks soon
    save(&p)
}
pub fn due(p: &Prefs, at: u64) -> bool { p.enabled && at.saturating_sub(p.last_checked) >= DAY_SECS }

/// One request. Err is a short reason; Ok(None) means up to date or no release published yet.
/// CADENCE_UPDATE_FEED overrides the URL (CI points it at a local file).
pub fn fetch_latest() -> Result<Option<(String, String)>, String> {
    let url = std::env::var("CADENCE_UPDATE_FEED").unwrap_or_else(|_| FEED_URL.to_string());
    let mut cmd = std::process::Command::new("curl.exe");
    cmd.args(["--silent", "--location", "--max-time", "10", "--proto", "=https,file", "--header", "Accept: application/vnd.github+json", "--header", "User-Agent: Cadence-update-check", &url]);
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; cmd.creation_flags(0x0800_0000); }
    let o = cmd.output().map_err(|e| format!("curl: {e}"))?;
    if !o.status.success() { return Err(format!("curl exit {:?}", o.status.code())); }
    let body = String::from_utf8_lossy(&o.stdout);
    Ok(parse_release(&body).filter(|(tag, _)| is_newer(CURRENT, tag)))
}

/// Runs a check only if opted in. Records the time. None when off (no request made).
pub fn check_now() -> Option<Result<Option<(String, String)>, String>> {
    let mut p = load();
    if !p.enabled { return None; }
    let r = fetch_latest();
    p.last_checked = now();
    let _ = save(&p);
    Some(r)
}

/// Background loop: wakes every minute, reads the small prefs file, and only touches the network when opted in
/// and a day has passed since the last check.
pub fn watch(on_update: impl Fn(String, String) + Send + 'static) {
    loop {
        if due(&load(), now()) {
            if let Some(Ok(Some((tag, url)))) = check_now() { on_update(tag, url); }
        }
        std::thread::sleep(std::time::Duration::from_secs(60));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn versions() {
        assert_eq!(parse_version("v1.2.3"), Some((1, 2, 3)));
        assert_eq!(parse_version("0.1"), Some((0, 1, 0)));
        assert_eq!(parse_version("2.0.0-rc1"), Some((2, 0, 0)));
        assert_eq!(parse_version("nightly"), None);
        assert_eq!(parse_version("1.2.3.4"), None);
    }
    #[test] fn newer() {
        assert!(is_newer("0.1.0", "v0.1.1"));
        assert!(is_newer("0.9.0", "v0.10.0"));
        assert!(!is_newer("0.1.0", "v0.1.0"));
        assert!(!is_newer("0.2.0", "v0.1.9"));
        assert!(!is_newer("0.1.0", "garbage"));
    }
    #[test] fn release_json() {
        let ok = r#"{"tag_name":"v0.2.0","html_url":"https://github.com/lakshanir8/Cadence-win/releases/tag/v0.2.0","draft":false,"prerelease":false}"#;
        assert_eq!(parse_release(ok), Some(("v0.2.0".into(), "https://github.com/lakshanir8/Cadence-win/releases/tag/v0.2.0".into())));
        assert_eq!(parse_release(&ok.replace("\"prerelease\":false", "\"prerelease\":true")), None);
        assert_eq!(parse_release(&ok.replace("\"draft\":false", "\"draft\":true")), None);
        assert_eq!(parse_release(&ok.replace("github.com/lakshanir8", "evil.example/x")), None);
        assert_eq!(parse_release(r#"{"message":"Not Found"}"#), None);
        assert_eq!(parse_release("not json"), None);
    }
    #[test] fn due_rules() {
        let off = Prefs { enabled: false, last_checked: 0 };
        assert!(!due(&off, 10_000_000)); // off never checks
        let on = Prefs { enabled: true, last_checked: 1_000 };
        assert!(!due(&on, 1_000 + DAY_SECS - 1));
        assert!(due(&on, 1_000 + DAY_SECS));
    }
}
