/// True when the tests run on Windows. A few tests drive POSIX tools (/bin/sh, symbolic links); they are skipped there
/// with a stated reason, listed in docs/PORTING.md and the open `tests` issues, until a Windows version exists.
let isWindowsPlatform: Bool = {
    #if os(Windows)
        return true
    #else
        return false
    #endif
}()
import Foundation
@testable import CadenceCore
func pythonLauncher() -> (executable: URL, leading: [String]) {
    if !isWindowsPlatform { return (URL(fileURLWithPath: "/usr/bin/env"), ["python3"]) }
    let entries = (PlatformInfo.environmentValue("PATH", in: ProcessInfo.processInfo.environment) ?? "").split(separator: ";").map(String.init)
    for name in ["python3.exe", "python.exe"] {
        for entry in entries {
            let candidate = URL(fileURLWithPath: entry, isDirectory: true).appendingPathComponent(name)
            if FileManager.default.fileExists(atPath: candidate.path) { return (candidate, []) }
        }
    }
    return (URL(fileURLWithPath: "python.exe"), [])
}
