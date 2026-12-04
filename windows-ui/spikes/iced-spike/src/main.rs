//! iced spike: opens one window with a button and a text line, exits after 3 s and writes
//! SMOKE-OK to the file given after --smoke. Only shows that iced can open a window where it runs.
use iced::widget::{button, column, text};
use iced::{time, Element};
use std::time::Duration;

#[derive(Default)]
struct State { ticks: u32, clicks: u32 }

#[derive(Debug, Clone)]
enum Msg { Tick, Click }

fn update(s: &mut State, m: Msg) -> iced::Task<Msg> {
    match m {
        Msg::Click => s.clicks += 1,
        Msg::Tick => {
            s.ticks += 1;
            if s.ticks >= 3 {
                let args: Vec<String> = std::env::args().collect();
                if let Some(f) = args.iter().position(|a| a == "--smoke").and_then(|i| args.get(i + 1)) {
                    let _ = std::fs::write(f, format!("SMOKE-OK iced ticks={}\n", s.ticks));
                }
                return iced::exit();
            }
        }
    }
    iced::Task::none()
}

fn view(s: &State) -> Element<'_, Msg> {
    column![text(format!("Cadence iced spike, clicks {}", s.clicks)), button("Done").on_press(Msg::Click)].padding(12).spacing(8).into()
}

fn main() -> iced::Result {
    iced::application(State::default, update, view)
        .subscription(|_| time::every(Duration::from_secs(1)).map(|_| Msg::Tick))
        .title("Cadence iced spike")
        .run()
}
