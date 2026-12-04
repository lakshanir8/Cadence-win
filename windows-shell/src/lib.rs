//! Portable parts of the shell: config, hotkey parsing, notification files.
//! Nothing here touches the network or Win32, so it is unit-tested on Linux.

use std::path::{Path, PathBuf};

pub const MOD_ALT: u32 = 0x1;
pub const MOD_CONTROL: u32 = 0x2;
pub const MOD_SHIFT: u32 = 0x4;
pub const MOD_WIN: u32 = 0x8;

/// Data folder: `CADENCEWIN_DATA` if set, else `%LOCALAPPDATA%\CadenceWin`.
pub fn data_dir(get: impl Fn(&str) -> Option<String>) -> Option<PathBuf> {
    if let Some(p) = get("CADENCEWIN_DATA").filter(|s| !s.is_empty()) {
        return Some(PathBuf::from(p));
    }
    get("LOCALAPPDATA")
        .filter(|s| !s.is_empty())
        .map(|p| Path::new(&p).join("CadenceWin"))
}

#[derive(Debug, PartialEq, Eq, Clone, Copy)]
pub struct Hotkey {
    pub modifiers: u32,
    pub vk: u32,
}

/// Parse text such as `Ctrl+Alt+L`. Needs at least one modifier and one key.
pub fn parse_hotkey(text: &str) -> Result<Hotkey, String> {
    let mut modifiers = 0u32;
    let mut vk: Option<u32> = None;
    for raw in text.split('+') {
        let part = raw.trim().to_ascii_lowercase();
        let m = match part.as_str() {
            "ctrl" | "control" => MOD_CONTROL,
            "alt" => MOD_ALT,
            "shift" => MOD_SHIFT,
            "win" | "super" => MOD_WIN,
            _ => 0,
        };
        if m != 0 {
            modifiers |= m;
            continue;
        }
        if vk.is_some() {
            return Err(format!("more than one key in '{text}'"));
        }
        let b = part.as_bytes();
        let code = if b.len() == 1 && b[0].is_ascii_lowercase() {
            b[0] as u32 - b'a' as u32 + 0x41
        } else if b.len() == 1 && b[0].is_ascii_digit() {
            b[0] as u32
        } else if part.starts_with('f') && part.len() <= 3 {
            match part[1..].parse::<u32>() {
                Ok(n) if (1..=12).contains(&n) => 0x70 + n - 1,
                _ => return Err(format!("unknown key '{raw}'")),
            }
        } else {
            return Err(format!("unknown key '{raw}'"));
        };
        vk = Some(code);
    }
    match (modifiers, vk) {
        (0, _) => Err("a hotkey needs at least one modifier".into()),
        (_, None) => Err("a hotkey needs a key".into()),
        (m, Some(vk)) => Ok(Hotkey { modifiers: m, vk }),
    }
}

#[derive(Debug, PartialEq, Eq, Clone)]
pub struct Config {
    pub hotkey: String,
    pub sound: bool,
    /// Optional path of the app to start on the hotkey. Empty means only write an event file.
    pub app_exe: String,
}

impl Default for Config {
    fn default() -> Self {
        Config { hotkey: "Ctrl+Alt+L".into(), sound: true, app_exe: String::new() }
    }
}

/// `key=value` lines, `#` comments. Unknown keys are ignored.
pub fn parse_config(text: &str) -> Config {
    let mut c = Config::default();
    for line in text.lines() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        if let Some((k, v)) = line.split_once('=') {
            let v = v.trim();
            match k.trim() {
                "hotkey" if !v.is_empty() => c.hotkey = v.to_string(),
                "sound" => c.sound = !matches!(v.to_ascii_lowercase().as_str(), "off" | "false" | "0" | "no"),
                "app_exe" => c.app_exe = v.trim_matches('"').to_string(),
                _ => {}
            }
        }
    }
    c
}

pub fn render_config(c: &Config) -> String {
    format!(
        "# CadenceWin shell settings\nhotkey={}\nsound={}\napp_exe={}\n",
        c.hotkey,
        if c.sound { "on" } else { "off" },
        c.app_exe
    )
}

#[derive(Debug, PartialEq, Eq)]
pub struct Notice {
    pub title: String,
    pub message: String,
}

/// Notice file: first line title, remaining lines message. Limits match the Win32 balloon buffers.
pub fn parse_notice(text: &str) -> Option<Notice> {
    let text = text.trim_start_matches('\u{feff}');
    let mut lines = text.lines();
    let title = lines.next()?.trim();
    if title.is_empty() {
        return None;
    }
    let message = lines.collect::<Vec<_>>().join("\n");
    Some(Notice {
        title: title.chars().take(63).collect(),
        message: message.trim().chars().take(255).collect(),
    })
}

/// Fixed-size UTF-16 buffer fill (null-terminated, truncated).
pub fn fill_utf16<const N: usize>(dst: &mut [u16; N], s: &str) {
    let mut i = 0;
    for u in s.encode_utf16() {
        if i + 1 >= N {
            break;
        }
        dst[i] = u;
        i += 1;
    }
    dst[i] = 0;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_hotkey() {
        assert_eq!(parse_hotkey("Ctrl+Alt+L").unwrap(), Hotkey { modifiers: MOD_CONTROL | MOD_ALT, vk: 0x4C });
    }
    #[test]
    fn other_hotkeys() {
        assert_eq!(parse_hotkey("shift + win + F5").unwrap(), Hotkey { modifiers: MOD_SHIFT | MOD_WIN, vk: 0x74 });
        assert_eq!(parse_hotkey("Alt+7").unwrap().vk, 0x37);
    }
    #[test]
    fn bad_hotkeys() {
        assert!(parse_hotkey("L").is_err());
        assert!(parse_hotkey("Ctrl+Alt").is_err());
        assert!(parse_hotkey("Ctrl+A+B").is_err());
        assert!(parse_hotkey("Ctrl+F13").is_err());
        assert!(parse_hotkey("Ctrl+Space").is_err());
    }
    #[test]
    fn config_roundtrip() {
        let c = Config { hotkey: "Ctrl+Shift+K".into(), sound: false, app_exe: "C:\\a b\\app.exe".into() };
        assert_eq!(parse_config(&render_config(&c)), c);
        assert_eq!(parse_config(""), Config::default());
        assert_eq!(parse_config("# x\nbogus=1\nsound=OFF").sound, false);
    }
    #[test]
    fn data_dir_rules() {
        let env = |k: &str| match k {
            "LOCALAPPDATA" => Some("C:\\Users\\u\\AppData\\Local".to_string()),
            _ => None,
        };
        assert!(data_dir(env).unwrap().ends_with("CadenceWin"));
        let over = |k: &str| (k == "CADENCEWIN_DATA").then(|| "/tmp/x".to_string());
        assert_eq!(data_dir(over).unwrap(), PathBuf::from("/tmp/x"));
        assert!(data_dir(|_| None).is_none());
    }
    #[test]
    fn notices() {
        let n = parse_notice("\u{feff}Day closed\nThree items logged\nsecond line\n").unwrap();
        assert_eq!(n.title, "Day closed");
        assert_eq!(n.message, "Three items logged\nsecond line");
        assert!(parse_notice("\n\n").is_none());
        assert_eq!(parse_notice(&"x".repeat(200)).unwrap().title.len(), 63);
    }
    #[test]
    fn utf16_fill() {
        let mut b = [9u16; 4];
        fill_utf16(&mut b, "abcdef");
        assert_eq!(b, [97, 98, 99, 0]);
    }
}
