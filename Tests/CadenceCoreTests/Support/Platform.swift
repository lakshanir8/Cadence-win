/// True when the tests run on Windows. A few tests drive POSIX tools (/bin/sh, symbolic links); they are skipped there
/// with a stated reason, listed in docs/PORTING.md and the open `tests` issues, until a Windows version exists.
let isWindowsPlatform: Bool = {
    #if os(Windows)
        return true
    #else
        return false
    #endif
}()
