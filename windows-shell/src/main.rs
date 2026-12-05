// Cadence Windows shell. One native window, WebView2 inside, the React UI (web/dist) embedded in the exe and served
// from a custom protocol, so nothing is fetched from the network. The data layer (the `cadence` CLI) is the next step:
// the page talks to Rust through window.ipc.postMessage.
//
// `--smoke FILE`: run the in-page click-through (selftest.js), write "SMOKE-OK" or "SMOKE-FAIL" plus the JSON results to FILE and exit. No FILE means it never finished.
use include_dir::{include_dir, Dir};
use std::borrow::Cow;
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    window::WindowBuilder,
};
use wry::{
    http::{header::CONTENT_TYPE, Response},
    WebViewBuilder,
};

static UI: Dir<'static> = include_dir!("$CARGO_MANIFEST_DIR/../web/dist");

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

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let smoke = args.iter().position(|a| a == "--smoke").and_then(|i| args.get(i + 1)).cloned();

    let event_loop = EventLoopBuilder::<()>::with_user_event().build();
    let window = WindowBuilder::new()
        .with_title("Cadence")
        .with_inner_size(LogicalSize::new(1100.0, 800.0))
        .build(&event_loop)
        .expect("window");

    let smoke_path = smoke.clone();
    let builder = WebViewBuilder::new()
        .with_custom_protocol("cadence".into(), |_id, req| {
            let mut path = req.uri().path().trim_start_matches('/').to_string();
            if path.is_empty() {
                path = "index.html".into();
            }
            // The built UI lives under /cadence-ui/ on the demo site; accept both.
            let path = path.strip_prefix("cadence-ui/").unwrap_or(&path).to_string();
            match UI.get_file(&path) {
                Some(f) => Response::builder()
                    .header(CONTENT_TYPE, mime(&path))
                    .body(Cow::Borrowed(f.contents()))
                    .unwrap(),
                None => Response::builder().status(404).body(Cow::Borrowed(&b"not found"[..])).unwrap(),
            }
        })
        .with_initialization_script(if smoke.is_some() { include_str!("selftest.js") } else { "" })
        .with_ipc_handler(move |req| {
            let body = req.body().to_string();
            if let (Some(p), true) = (&smoke_path, body.starts_with("done|")) {
                let verdict = if body.starts_with("done|PASS") { "SMOKE-OK" } else { "SMOKE-FAIL" };
                let _ = std::fs::write(p, format!("{verdict} {body}\n"));
                std::process::exit(0);
            }
        })
        .with_url("cadence://localhost/index.html?screen=live");

    let _webview = builder.build(&window).expect("webview (WebView2 runtime missing?)");

    event_loop.run(move |event, _, flow| {
        *flow = ControlFlow::Wait;
        if let Event::WindowEvent { event: WindowEvent::CloseRequested, .. } = event {
            *flow = ControlFlow::Exit;
        }
    });
}
