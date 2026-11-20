// T-MOB-02: what the app's file server answers (D-120 a, h).
import Foundation
import Testing
import WebKit
@testable import PrivateTaxHelper

struct LocalResponseTests {
    private func get(_ address: String, method: String = "GET", root: WebRoot) throws -> LocalResponse {
        var request = URLRequest(url: try #require(URL(string: address)))
        request.httpMethod = method
        return LocalResponse.answer(request, from: root)
    }

    private let files = ["index.html": "<!doctype html>", "packages/w.js": "self;", "secret.txt": "not listed"]

    @Test func servesAListedFileWithThePolicyHeaders() throws {
        let root = try TestRoot.root(files: files, listed: ["index.html", "packages/w.js"])
        let answer = try get("app://local/index.html", root: root)
        #expect(answer.status == 200)
        #expect(answer.body == Data("<!doctype html>".utf8))
        #expect(answer.headers == [
            "Content-Security-Policy": TestRoot.csp,
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Content-Type": "text/html; charset=utf-8",
            "Content-Length": "15",
        ])
    }

    @Test func ignoresTheQueryAndFragment() throws {
        let root = try TestRoot.root(files: files, listed: ["index.html", "packages/w.js"])
        let answer = try get("app://local/packages/w.js?tampered#x", root: root)
        #expect(answer.status == 200)
        #expect(answer.headers["Content-Type"] == "text/javascript; charset=utf-8")
    }

    @Test(arguments: [
        "app://local/secret.txt", "app://local/missing.js", "app://local/../index.html", "app://local/%2E%2E/index.html",
        "app://local/", "app://other/index.html", "app://local:8080/index.html", "https://local/index.html", "file:///index.html",
    ])
    func refusesWhatIsNotListed(address: String) throws {
        let root = try TestRoot.root(files: files, listed: ["index.html", "packages/w.js"])
        let answer = try get(address, root: root)
        #expect(answer.status == 404)
        #expect(answer.headers["Content-Security-Policy"] == TestRoot.csp)
        #expect(answer.headers["Content-Type"] == "text/plain; charset=utf-8")
    }

    @Test(arguments: ["POST", "PUT", "DELETE", "HEAD"])
    func answersGetOnly(method: String) throws {
        let root = try TestRoot.root(files: files, listed: ["index.html"])
        #expect(try get("app://local/index.html", method: method, root: root).status == 405)
    }

    @Test func reportsAListedFileThatIsMissing() throws {
        let root = try TestRoot.root(files: ["index.html": "x"], listed: ["index.html", "gone.js"])
        #expect(try get("app://local/gone.js", root: root).status == 500)
    }

    @Test(arguments: [
        ("a.html", "text/html; charset=utf-8"), ("a.js", "text/javascript; charset=utf-8"), ("a.mjs", "text/javascript; charset=utf-8"),
        ("a.css", "text/css; charset=utf-8"), ("a.json", "application/json"), ("dictionary.xml", "application/xml"),
        ("favicon.svg", "image/svg+xml"), ("a.png", "image/png"), ("LICENSE.md", "text/plain; charset=utf-8"), ("a.bin", "application/octet-stream"),
    ])
    func contentTypes(path: String, type: String) {
        #expect(LocalResponse.contentType(of: path) == type)
    }

    @Test(arguments: [
        ("app://local/index.html", true), ("app://local/a/b.js?x", true), ("app://other/index.html", false),
        ("app://local:1/index.html", false), ("https://example.com/", false), ("http://127.0.0.1:9/", false),
        ("about:blank", false), ("file:///etc/hosts", false), ("app://user@local/index.html", false),
    ])
    @MainActor
    func navigatesOnlyWithinTheApp(address: String, allowed: Bool) throws {
        let url = try #require(URL(string: address))
        #expect(LocalOnlyNavigation.policy(for: url) == (allowed ? .allow : .cancel))
    }

    @Test @MainActor func refusesNavigationWithNoAddress() {
        #expect(LocalOnlyNavigation.policy(for: nil) == .cancel)
    }
}
