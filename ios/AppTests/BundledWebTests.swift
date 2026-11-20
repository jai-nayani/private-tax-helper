// T-MOB-02: the web files inside the app are exactly the ones assembled: each listed file has the
// SHA-256 the manifest gives, and nothing else is in the folder.
import CryptoKit
import Foundation
import Testing
@testable import PrivateTaxHelper

struct BundledWebTests {
    @Test func everyBundledFileMatchesItsManifestHash() throws {
        let root = try WebRoot.bundled()
        for path in ["index.html", "packages/engine-worker/src/worker.js", "packages/engine/dist/dictionary.xml",
                     "packages/engine/dist/dictionary.meta.json", "packages/engine/vendor/irs/factgraph-3.1.0.mjs"] {
            #expect(root.manifest.files[path] != nil, "\(path) is not listed")
        }
        for (path, digest) in root.manifest.files {
            let file = try #require(root.file(at: path))
            let bytes = try Data(contentsOf: file)
            let actual = SHA256.hash(data: bytes).map { String(format: "%02x", $0) }.joined()
            #expect(actual == digest, "\(path)")
        }
    }

    @Test func theFolderHoldsNothingUnlisted() throws {
        let root = try WebRoot.bundled()
        let base = root.directory.standardizedFileURL.path(percentEncoded: false)
        let enumerator = try #require(FileManager.default.enumerator(at: root.directory, includingPropertiesForKeys: [.isRegularFileKey]))
        var found: [String] = []
        for case let url as URL in enumerator where (try url.resourceValues(forKeys: [.isRegularFileKey])).isRegularFile == true {
            let full = url.standardizedFileURL.path(percentEncoded: false)
            found.append(String(full.dropFirst(base.hasSuffix("/") ? base.count : base.count + 1)))
        }
        #expect(Set(found) == Set(root.manifest.files.keys).union(["manifest.json"]))
    }
}
