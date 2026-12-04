use cadencewin_helper::*;

fn usage() -> ! {
    eprintln!("cadencewin-helper <check | collect [--since YYYY-MM-DD]>\nEnv: CADENCEWIN_DATA (data folder), CADENCEWIN_GH (path of gh, default 'gh')");
    std::process::exit(2);
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let Some(data) = data_dir(|k| std::env::var(k).ok()) else {
        eprintln!("LOCALAPPDATA is not set");
        std::process::exit(1);
    };
    let gh = std::env::var("CADENCEWIN_GH").unwrap_or_else(|_| "gh".into());
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0);
    match args.first().map(String::as_str) {
        Some("check") => match run_gh(&gh, &["auth".into(), "status".into()]) {
            Ok((code, _, err)) => {
                let ok = code == Some(0);
                let _ = write_atomic(
                    &data.join("helper").join("check.json"),
                    format!("{{\"checkedAt\":{},\"ghLoggedIn\":{},\"detail\":{}}}\n", json_escape(&iso_datetime(now)), ok, json_escape(&err)).as_bytes(),
                );
                println!("{}", if ok { "gh is logged in" } else { "gh is not logged in or failed" });
                std::process::exit(if ok { 0 } else { 1 });
            }
            Err(e) => {
                eprintln!("{e}");
                std::process::exit(1);
            }
        },
        Some("collect") => {
            let mut since = iso_date(now - 7 * 86_400);
            if args.get(1).map(String::as_str) == Some("--since") {
                match args.get(2) {
                    Some(d) if valid_date(d) => since = d.clone(),
                    _ => usage(),
                }
            }
            let res = collect(&data, &gh, &since, now);
            for r in &res {
                println!("{}: {} ({} bytes){}", r.name, if r.ok { "ok" } else { "FAILED" }, r.bytes, if r.error.is_empty() { String::new() } else { format!(" - {}", r.error.replace('\n', " ")) });
            }
            std::process::exit(if res.iter().all(|r| r.ok) { 0 } else { 1 });
        }
        _ => usage(),
    }
}
