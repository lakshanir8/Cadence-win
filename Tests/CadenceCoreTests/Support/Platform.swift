import Foundation
@testable import CadenceCore

/// True when the tests run on Windows. A few tests drive POSIX tools (/bin/sh, symbolic links); they are skipped there
/// with a stated reason, listed in docs/PORTING.md and the open `tests` issues, until a Windows version exists.
let isWindowsPlatform: Bool = {
    #if os(Windows)
        return true
    #else
        return false
    #endif
}()

/// The program and leading arguments that start Python 3 for the tests. POSIX has /usr/bin/env; Windows has no such
/// file, so the first python3.exe, python.exe or py.exe on PATH is used.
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

/// Creates a file for a test. Foundation's atomic create-with-attributes left a temporary `.dat.nosync...` file
/// behind on Windows instead of the real file, so Windows writes the bytes directly (modes do not apply there).
@discardableResult
func testCreateFile(atPath path: String, contents: Data?, attributes: [FileAttributeKey: Any]? = nil) -> Bool {
    if !isWindowsPlatform { return FileManager.default.createFile(atPath: path, contents: contents, attributes: attributes) }
    do {
        try (contents ?? Data()).write(to: URL(fileURLWithPath: path), options: [])
        return true
    } catch {
        return false
    }
}
