//! Drives the UI's CLI client against the mock CLI (Linux only). Proves argv handling,
//! JSON parsing and error codes. Does not test the real cadence binary.
#![cfg(unix)]
use cadence_ui::{cli::Cli, model::DayView};

fn cli(tag: &str) -> Cli {
    let state = format!("/tmp/cadence-mock-test-{tag}.json");
    let _ = std::fs::remove_file(&state);
    // SAFETY-free: each test uses its own state path through a wrapper script.
    let wrapper = format!("/tmp/cadence-mock-wrap-{tag}.sh");
    let mock = concat!(env!("CARGO_MANIFEST_DIR"), "/mock/cadence-mock.py");
    std::fs::write(&wrapper, format!("#!/bin/sh\nCADENCE_MOCK_STATE={state} exec python3 {mock} \"$@\"\n")).unwrap();
    use std::os::unix::fs::PermissionsExt;
    std::fs::set_permissions(&wrapper, std::fs::Permissions::from_mode(0o755)).unwrap();
    Cli { program: wrapper }
}

#[test]
fn plan_log_seal_round_trip() {
    let c = cli("rt");
    c.plan_add("Review PR 12").unwrap();
    c.plan_add("-weird title with dash").unwrap();
    c.log("Fixed flaky test ACME-1").unwrap();
    let d = DayView::from_json(&c.today().unwrap()).unwrap();
    assert_eq!(d.tasks.len(), 2);
    assert_eq!(d.tasks[1].title, "-weird title with dash");
    assert_eq!(d.entries[0].title, "Fixed flaky test ACME-1");
    c.plan_done(&d.tasks[0].id).unwrap();
    c.plan_slip(&d.tasks[1].id, "reprioritised").unwrap();
    let d = DayView::from_json(&c.today().unwrap()).unwrap();
    assert_eq!((d.tasks[0].status.as_str(), d.tasks[1].status.as_str()), ("done", "slipped"));
    assert!(!d.sealed);
    c.seal().unwrap();
    assert!(DayView::from_json(&c.today().unwrap()).unwrap().sealed);
}

#[test]
fn errors_carry_exit_code_and_message() {
    let c = cli("err");
    let e = c.plan_done("nope").unwrap_err();
    assert_eq!(e.code, Some(4));
    assert!(e.message.contains("no such task"));
}

#[test]
fn missing_binary_is_an_error_not_a_panic() {
    let c = Cli { program: "/nonexistent/cadence".into() };
    assert!(c.today().unwrap_err().message.contains("cannot run"));
}

#[test]
fn quotes_and_unicode_survive() {
    let c = cli("uni");
    c.log("said \"hi\" and 'bye' \u{2713} $HOME `x`").unwrap();
    let d = DayView::from_json(&c.today().unwrap()).unwrap();
    assert_eq!(d.entries[0].title, "said \"hi\" and 'bye' \u{2713} $HOME `x`");
}
