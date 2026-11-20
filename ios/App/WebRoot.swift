// T-MOB-02 (D-120 a): the app's web files, copied into the app by `corepack pnpm ios:web`.
// manifest.json lists every file the app may serve, with its SHA-256, the entry page, the
// benchmark page (Debug builds only) and the Content-Security-Policy. Not reviewed or endorsed
// by the IRS.
import Foundation

/// The contents of `web/manifest.json`, written by `ios/scripts/assemble-web.mjs`.
struct WebManifest: Decodable, Equatable, Sendable {
    let csp: String
    let entry: String
    let benchmark: String?
    /// Every file the app may serve: its path below the web folder, and its SHA-256 in hex.
    let files: [String: String]
}

enum WebRootError: Error, Equatable, CustomStringConvertible {
    case noManifest(String)
    case badManifest(String)

    var description: String {
        switch self {
        case .noManifest(let detail): "The app's web files are missing (\(detail)). Run `corepack pnpm ios:web`, then build again."
        case .badManifest(let detail): "The app's web manifest is not usable: \(detail)."
        }
    }
}

struct WebRoot: Sendable {
    static let folderName = "web"

    let directory: URL
    let manifest: WebManifest

    /// Reads and checks `manifest.json` in `directory`.
    init(directory: URL) throws(WebRootError) {
        let url = directory.appending(path: "manifest.json")
        let data: Data
        do {
            data = try Data(contentsOf: url)
        } catch {
            throw .noManifest(url.lastPathComponent)
        }
        let manifest: WebManifest
        do {
            manifest = try JSONDecoder().decode(WebManifest.self, from: data)
        } catch {
            throw .badManifest("not the expected JSON (\(error))")
        }
        guard !manifest.csp.isEmpty else { throw .badManifest("no Content-Security-Policy") }
        guard manifest.files[manifest.entry] != nil else { throw .badManifest("the entry page \(manifest.entry) is not listed") }
        if let benchmark = manifest.benchmark, manifest.files[benchmark] == nil {
            throw .badManifest("the benchmark page \(benchmark) is not listed")
        }
        if let path = manifest.files.keys.sorted().first(where: { !WebRoot.isPlain($0) }) {
            throw .badManifest("the path \(path) is not a plain relative path")
        }
        if let path = manifest.files.keys.sorted().first(where: { !WebRoot.isHexDigest(manifest.files[$0] ?? "") }) {
            throw .badManifest("the SHA-256 of \(path) is not 64 lowercase hex digits")
        }
        self.directory = directory
        self.manifest = manifest
    }

    /// The web folder inside the app.
    static func bundled(in bundle: Bundle = .main) throws(WebRootError) -> WebRoot {
        guard let url = bundle.url(forResource: folderName, withExtension: nil) else {
            throw .noManifest("no \(folderName) folder in the app")
        }
        return try WebRoot(directory: url)
    }

    /// The location of a listed file, or nil. A path is matched exactly against the manifest, so
    /// no request can reach a file the manifest does not list.
    func file(at path: String) -> URL? {
        guard manifest.files[path] != nil else { return nil }
        return directory.appending(path: path)
    }

    /// A relative path of plain segments: none empty, "." or "..", and no backslash.
    static func isPlain(_ path: String) -> Bool {
        guard !path.isEmpty, !path.hasPrefix("/"), !path.contains("\\") else { return false }
        return path.split(separator: "/", omittingEmptySubsequences: false).allSatisfy { !$0.isEmpty && $0 != "." && $0 != ".." }
    }

    static func isHexDigest(_ text: String) -> Bool {
        text.count == 64 && text.allSatisfy { ("0"..."9").contains($0) || ("a"..."f").contains($0) }
    }
}
