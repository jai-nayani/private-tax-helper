// T-MOB-02: the engine inside the app. The T-ENG-11 benchmark page runs in the app's own web view,
// served by the app's own file server, and reports through the bridge. Every amount of the
// verifier's fixtures not tagged scopePending must equal the verifier's expected value and the
// same engine's result in Node; the CSP must stop code from a string and a request to an http
// origin; the shipped Worker must refuse without amounts; a dictionary changed by one byte must
// be refused. Needs the web files assembled with the benchmark: `corepack pnpm ios:test`.
import Foundation
import Testing
import UIKit
@testable import PrivateTaxHelper

private struct BenchmarkResult: Decodable {
    struct Policy: Decodable { let evalBlocked: Bool; let otherOriginBlocked: Bool; let violations: [String] }
    struct Engine: Decodable { let patches: [String] }
    struct Shipped: Decodable { let readyMs: Double; let refusesWithoutAmounts: Bool; let incompleteNamesTheField: Bool; let engine: Engine }
    struct Load: Decodable { let readyMs: Double; let engineMs: Double }
    struct Stats: Decodable { let n: Int; let first: Double; let median: Double; let p95: Double; let max: Double }
    struct Compute: Decodable { let inWorkerMs: Stats; let roundTripMs: Stats; let amountsCompared: Int; let offNode: [String]; let offVerifier: [String] }
    struct Trace: Decodable { let inWorkerMs: Stats; let ok: Int }

    let outcome: String
    let userAgent: String
    let rounds: Int
    let fixtures: Int?
    let csp: Policy?
    let shipped: Shipped?
    let loads: [Load]?
    let compute: Compute?
    let trace: Trace?
    let tamperedDictionary: String?
}

/// The amounts in each EngineOutput (the contract's 24).
private let amountsPerReturn = 24

@MainActor
struct EngineInAppTests {
    @Test(.timeLimit(.minutes(5)))
    func everyFixtureGivesTheVerifiersAmountsInsideTheApp() async throws {
        let root = try WebRoot.bundled()
        let page = try #require(root.manifest.benchmark, "the web files hold no benchmark: run `corepack pnpm ios:test`")
        let window = try #require(UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows).first)

        let app = AppWebView(root: root)
        app.webView.frame = CGRect(x: 0, y: 0, width: 320, height: 480)
        window.addSubview(app.webView)
        defer { app.webView.removeFromSuperview() }

        let (results, sink) = AsyncStream<Data>.makeStream()
        app.bridge.onBenchmarkResult = { data in
            sink.yield(data)
            sink.finish()
        }
        try await app.open(page)
        #expect(app.networkBlock != nil, "the page was opened without the network block")
        var received = results.makeAsyncIterator()
        let json = try #require(await received.next(), "the benchmark sent no result")
        print("BENCHMARK_RESULT \(String(decoding: json, as: UTF8.self))")
        let result = try JSONDecoder().decode(BenchmarkResult.self, from: json)

        #expect(result.outcome == "done")
        let policy = try #require(result.csp)
        #expect(policy.evalBlocked, "code from a string ran: \(policy.violations)")
        #expect(policy.otherOriginBlocked, "a request to an http origin was not stopped: \(policy.violations)")
        let shipped = try #require(result.shipped)
        #expect(shipped.refusesWithoutAmounts)
        #expect(shipped.incompleteNamesTheField)
        let fixtures = try #require(result.fixtures)
        #expect(fixtures > 0)
        let compute = try #require(result.compute)
        #expect(compute.amountsCompared == fixtures * amountsPerReturn * result.rounds)
        #expect(compute.offVerifier == [])
        #expect(compute.offNode == [])
        #expect(try #require(result.trace).ok == fixtures)
        #expect(result.tamperedDictionary == "NO_DICTIONARY")
        #expect(try #require(result.loads).count == 3)
    }
}
