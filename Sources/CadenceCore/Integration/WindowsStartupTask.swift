import Foundation

/// Registers `cadence collect run --due` with Windows Task Scheduler so collectors run after you sign in.
/// The Windows counterpart of the macOS launch agent. It only ever runs `schtasks.exe`, never touches the network,
/// and changes nothing unless `create` or `remove` is called.
public struct WindowsStartupTask {
    public static let schtasks = "C:\\Windows\\System32\\schtasks.exe"

    public let label: String
    public let executable: String
    let runner: any ProcessRunner
    let environment: [String: String]
    let workingDirectory: URL

    public init(
        label: String, executable: String, environment: [String: String], workingDirectory: URL,
        runner: any ProcessRunner
    ) {
        self.label = label
        self.executable = executable
        self.environment = environment
        self.workingDirectory = workingDirectory
        self.runner = runner
    }

    /// The program and arguments Task Scheduler will run, as one `/TR` string. The path is quoted.
    public var command: String { "\"\(executable)\" collect run --due" }

    public var createArguments: [String] {
        ["/Create", "/TN", label, "/SC", "ONLOGON", "/TR", command, "/RL", "LIMITED", "/F"]
    }

    public var removeArguments: [String] { ["/Delete", "/TN", label, "/F"] }

    /// What `create` would do, in words. Changes nothing.
    public var plan: String {
        "would run: schtasks \(createArguments.joined(separator: " "))\nTask \(label) would start \(command) when you sign in."
    }

    public func create() throws(CadenceError) -> String {
        try run(createArguments, success: "registered Task Scheduler task \(label): runs \(command) when you sign in")
    }

    public func remove() throws(CadenceError) -> String {
        try run(removeArguments, success: "removed Task Scheduler task \(label)")
    }

    private func run(_ arguments: [String], success: String) throws(CadenceError) -> String {
        var env = ["PATH": PlatformInfo.defaultChildPath]
        if let root = PlatformInfo.environmentValue("SystemRoot", in: environment) { env["SystemRoot"] = root }
        let request = ProcessRequest(
            executable: Self.schtasks, arguments: arguments, environment: env, workingDirectory: workingDirectory,
            timeout: .seconds(20))
        let result: ProcessResult
        do {
            result = try runner.run(request)
        } catch {
            throw .io("could not run schtasks.exe")
        }
        if result.timedOut { throw .io("schtasks.exe did not answer in time") }
        guard result.succeeded else {
            let said = String(decoding: result.stderrTail.suffix(300), as: UTF8.self)
                .trimmingCharacters(in: .whitespacesAndNewlines)
            throw .io("schtasks.exe refused: \(said.isEmpty ? "no message" : said)")
        }
        return success
    }
}
