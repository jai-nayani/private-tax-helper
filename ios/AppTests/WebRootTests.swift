// T-MOB-02: the manifest is checked before anything is served.
import Foundation
import Testing
@testable import PrivateTaxHelper

struct WebRootTests {
    @Test func readsAGoodManifest() throws {
        let root = try TestRoot.root(files: ["index.html": "<!doctype html>", "a/b.js": "x"])
        #expect(root.manifest.entry == "index.html")
        #expect(root.manifest.csp == TestRoot.csp)
        #expect(root.manifest.benchmark == nil)
        #expect(root.file(at: "a/b.js") == root.directory.appending(path: "a/b.js"))
    }

    @Test func servesOnlyListedPaths() throws {
        let root = try TestRoot.root(files: ["index.html": "x", "secret.txt": "not listed"], listed: ["index.html"])
        #expect(root.file(at: "secret.txt") == nil)
        #expect(root.file(at: "../index.html") == nil)
        #expect(root.file(at: "/index.html") == nil)
        #expect(root.file(at: "") == nil)
    }

    @Test func refusesAMissingOrBrokenManifest() throws {
        let empty = FileManager.default.temporaryDirectory.appending(path: "web-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: empty, withIntermediateDirectories: true)
        #expect(throws: WebRootError.noManifest("manifest.json")) { try WebRoot(directory: empty) }
        try Data("not json".utf8).write(to: empty.appending(path: "manifest.json"))
        #expect { try WebRoot(directory: empty) } throws: { error in
            if case .badManifest = error as? WebRootError { return true }
            return false
        }
    }

    @Test func refusesAManifestThatDoesNotHoldTogether() throws {
        #expect(throws: WebRootError.badManifest("the entry page index.html is not listed")) {
            try WebRoot(directory: TestRoot.make(files: ["other.html": "x"]))
        }
        #expect(throws: WebRootError.badManifest("the benchmark page tools/perf/index.html is not listed")) {
            try WebRoot(directory: TestRoot.make(files: ["index.html": "x"], benchmark: "tools/perf/index.html"))
        }
        #expect(throws: WebRootError.badManifest("no Content-Security-Policy")) {
            try WebRoot(directory: TestRoot.make(files: ["index.html": "x"], csp: ""))
        }
        #expect(throws: WebRootError.badManifest("the path ../x.js is not a plain relative path")) {
            try WebRoot(directory: TestRoot.make(files: ["index.html": "x"], listed: ["index.html", "../x.js"]))
        }
        #expect(throws: WebRootError.badManifest("the SHA-256 of index.html is not 64 lowercase hex digits")) {
            try WebRoot(directory: TestRoot.make(files: ["index.html": "x"], digests: ["index.html": "ABC"]))
        }
    }

    @Test(arguments: [
        ("index.html", true), ("a/b/c.js", true), ("", false), ("/a.js", false), ("a//b.js", false),
        ("./a.js", false), ("a/../b.js", false), ("..", false), ("a\\b.js", false), ("a/", false),
    ])
    func plainPaths(path: String, plain: Bool) {
        #expect(WebRoot.isPlain(path) == plain)
    }
}
