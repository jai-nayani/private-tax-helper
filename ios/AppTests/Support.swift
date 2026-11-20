// T-MOB-02: small web roots made on disk for the tests. Synthetic content only.
import Foundation
@testable import PrivateTaxHelper

enum TestRoot {
    static let csp = "default-src 'self'"

    /// A web folder holding `files` (path: text), with a manifest listing `listed` (all of
    /// `files` unless given), the entry page `entry` and the benchmark page `benchmark`.
    static func make(files: [String: String], listed: [String]? = nil, entry: String = "index.html", benchmark: String? = nil, csp: String = csp, digests: [String: String] = [:]) throws -> URL {
        let directory = FileManager.default.temporaryDirectory.appending(path: "web-\(UUID().uuidString)")
        for (path, text) in files {
            let url = directory.appending(path: path)
            try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
            try Data(text.utf8).write(to: url)
        }
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        let paths = listed ?? Array(files.keys)
        let manifest: [String: Any] = [
            "csp": csp,
            "entry": entry,
            "benchmark": benchmark.map { $0 as Any } ?? NSNull(),
            "files": Dictionary(uniqueKeysWithValues: paths.map { ($0, digests[$0] ?? String(repeating: "a", count: 64)) }),
        ]
        try JSONSerialization.data(withJSONObject: manifest, options: [.sortedKeys]).write(to: directory.appending(path: "manifest.json"))
        return directory
    }

    static func root(files: [String: String], listed: [String]? = nil) throws -> WebRoot {
        try WebRoot(directory: make(files: files, listed: listed))
    }
}
