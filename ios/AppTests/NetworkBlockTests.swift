// T-MOB-04 (D-120 h): a planted network request must fail. A page whose CSP allows everything
// loads an image as it opens, then tries a fetch, an image, a WebSocket and a fetch from a Worker,
// all to a listener on this device. With the app's network block, the listener hears nothing. The
// same page in a web view without the block must reach the listener, which shows the test can
// tell. If the block cannot be set up, nothing is loaded. The listener lives in this test bundle
// only; the app has no network code (ios/scripts/check-binary.mjs).
import Foundation
import Network
import Synchronization
import Testing
import WebKit
@testable import PrivateTaxHelper

/// A count shared with the listener's queue.
private final class Rings: Sendable {
    private let value = Mutex(0)
    func ring() { value.withLock { $0 += 1 } }
    var count: Int { value.withLock { $0 } }
}

/// Counts the connections made to a loopback port.
private final class Doorbell: Sendable {
    private let listener: NWListener
    private let rings = Rings()

    init() throws {
        let parameters = NWParameters.tcp
        parameters.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: .any)
        listener = try NWListener(using: parameters)
    }

    var count: Int { rings.count }

    /// Starts listening and returns the port.
    func start() async throws -> UInt16 {
        listener.newConnectionHandler = { [rings] connection in
            rings.ring()
            connection.cancel()
        }
        let (states, sink) = AsyncStream<NWListener.State>.makeStream()
        listener.stateUpdateHandler = { sink.yield($0) }
        listener.start(queue: DispatchQueue(label: "doorbell"))
        for await state in states {
            switch state {
            case .ready:
                return try #require(listener.port?.rawValue)
            case .failed(let error), .waiting(let error):
                throw error
            default:
                continue
            }
        }
        throw CancellationError()
    }

    func stop() { listener.cancel() }
}

/// What the page tried, and how each attempt ended.
private let probe = """
const target = `http://127.0.0.1:${port}/`;
const timeout = (ms) => new Promise((resolve) => setTimeout(() => resolve('no answer'), ms));
const fetched = await Promise.race([
  fetch(target, { mode: 'no-cors', cache: 'no-store' }).then(() => 'reached', () => 'failed'), timeout(3000)]);
const image = await Promise.race([new Promise((resolve) => {
  const img = new Image(); img.onload = () => resolve('reached'); img.onerror = () => resolve('failed'); img.src = target + 'pixel.png';
}), timeout(3000)]);
const socket = await Promise.race([new Promise((resolve) => {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/`); ws.onopen = () => resolve('reached'); ws.onerror = () => resolve('failed');
}), timeout(3000)]);
const fromWorker = await Promise.race([new Promise((resolve) => {
  const worker = new Worker('worker.js'); worker.onmessage = (event) => resolve(event.data); worker.onerror = () => resolve('no worker');
  worker.postMessage(target);
}), timeout(3000)]);
return [fetched, image, socket, fromWorker].join(' ');
"""

/// The engine runs in a Worker, so the probe also asks one to fetch.
private let workerScript = """
onmessage = (event) => {
  fetch(event.data, { mode: 'no-cors', cache: 'no-store' }).then(() => postMessage('reached'), () => postMessage('failed'));
};
"""

@MainActor
struct NetworkBlockTests {
    /// A web root whose CSP stops nothing, so only the network block can stop the probe. Its page
    /// asks for an image from the listener as it loads, which catches a page opened before the
    /// block is in place.
    private func permissiveRoot(port: UInt16) throws -> WebRoot {
        let page = "<!doctype html><meta charset=utf-8><title>probe</title><img alt=early src=\"http://127.0.0.1:\(port)/early.png\">"
        return try WebRoot(directory: TestRoot.make(
            files: ["index.html": page, "worker.js": workerScript],
            csp: "default-src * 'unsafe-inline' 'unsafe-eval'; connect-src * ws: wss:; img-src *"))
    }

    private func waitUntilLoaded(_ webView: WKWebView) async throws {
        for _ in 0..<200 where webView.isLoading || webView.url == nil {
            try await Task.sleep(for: .milliseconds(50))
        }
        #expect(!webView.isLoading, "the page did not finish loading")
    }

    private func runProbe(in webView: WKWebView, port: UInt16) async throws -> String {
        let answer = try await webView.callAsyncJavaScript(probe, arguments: ["port": Int(port)], contentWorld: .page)
        return try #require(answer as? String)
    }

    @Test(.timeLimit(.minutes(1)))
    func aPlantedRequestNeverLeavesTheApp() async throws {
        let doorbell = try Doorbell()
        let port = try await doorbell.start()
        defer { doorbell.stop() }

        let app = AppWebView(root: try permissiveRoot(port: port))
        try await app.open("index.html")
        #expect(app.networkBlock != nil)
        try await waitUntilLoaded(app.webView)
        let outcome = try await runProbe(in: app.webView, port: port)

        #expect(outcome == "failed failed failed failed", "fetch, image, WebSocket, fetch in a Worker: \(outcome)")
        try await Task.sleep(for: .milliseconds(300))
        #expect(doorbell.count == 0, "the listener was reached \(doorbell.count) time(s)")
    }

    @Test(.timeLimit(.minutes(1)))
    func withoutTheBlockTheSameRequestIsHeard() async throws {
        let doorbell = try Doorbell()
        let port = try await doorbell.start()
        defer { doorbell.stop() }

        // The app's own web view, but loaded without the network block: what a regression would do.
        let app = AppWebView(root: try permissiveRoot(port: port))
        app.webView.load(URLRequest(url: LocalAddress.url(for: "index.html")))
        #expect(app.networkBlock == nil)
        try await waitUntilLoaded(app.webView)
        let outcome = try await runProbe(in: app.webView, port: port)

        try await Task.sleep(for: .milliseconds(300))
        // The listener closes each connection at once, so a fetch may still report a failure; what
        // counts is that the listener heard it. The Worker must have started for its fetch to count.
        #expect(!outcome.contains("no worker"), "the Worker did not start: \(outcome)")
        #expect(doorbell.count >= 5, "the listener heard \(doorbell.count) of the page's 5 attempts (\(outcome)), so the first test could not tell")
    }

    @Test func nothingLoadsWhenTheBlockCannotBeSetUp() async throws {
        let app = AppWebView(root: try TestRoot.root(files: ["index.html": "<p>page</p>"]), blockRules: "not a rule list")
        await #expect(throws: NetworkBlock.Failure.self) { try await app.open("index.html") }
        #expect(app.networkBlock == nil)
        #expect(app.webView.url == nil, "the page was loaded before the block was in place")
    }

    @Test func theRulesCoverEveryNetworkScheme() throws {
        let data = Data(NetworkBlock.rules.utf8)
        let rules = try #require(try JSONSerialization.jsonObject(with: data) as? [[String: [String: String]]])
        #expect(rules.compactMap { $0["trigger"]?["url-filter"] } == ["^https?://", "^wss?://"])
        #expect(rules.allSatisfy { $0["action"]?["type"] == "block" })
    }
}
