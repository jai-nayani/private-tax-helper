// T-MOB-02: every message from the page is checked; an unknown type is refused.
import Foundation
import Testing
@testable import PrivateTaxHelper

struct BridgeMessageTests {
    @Test func hello() {
        #expect(BridgeMessage.parse(["type": "hello"]) == .success(.hello))
        #expect(BridgeMessage.parse(["type": "hello", "extra": 1]) == .failure(.badField("hello takes no other field")))
    }

    @Test func refusesWhatIsNotAMessage() {
        #expect(BridgeMessage.parse("hello") == .failure(.notAnObject))
        #expect(BridgeMessage.parse(["hello"]) == .failure(.notAnObject))
        #expect(BridgeMessage.parse(["kind": "hello"]) == .failure(.noType))
        #expect(BridgeMessage.parse(["type": 1]) == .failure(.noType))
        #expect(BridgeMessage.parse(["type": "readFile", "path": "/etc/hosts"]) == .failure(.unknownType("readFile")))
    }

    @Test func benchmarkResultInDebugBuilds() throws {
        let parsed = BridgeMessage.parse(["type": "benchmarkResult", "result": ["outcome": "done", "fixtures": 59]])
        guard case .success(.benchmarkResult(let json)) = parsed else {
            Issue.record("expected a benchmark result, got \(parsed)")
            return
        }
        let object = try #require(try JSONSerialization.jsonObject(with: json) as? [String: Any])
        #expect(object["outcome"] as? String == "done")
        #expect(object["fixtures"] as? Int == 59)
        #expect(BridgeMessage.parse(["type": "benchmarkResult"]) == .failure(.badField("benchmarkResult needs one field, result, holding a JSON object")))
        #expect(BridgeMessage.parse(["type": "benchmarkResult", "result": "done"]) == .failure(.badField("benchmarkResult needs one field, result, holding a JSON object")))
        #expect(BridgeMessage.parse(["type": "benchmarkResult", "result": [:], "x": 1]) == .failure(.badField("benchmarkResult needs one field, result, holding a JSON object")))
    }

    @Test func errorsCarryACode() {
        #expect(BridgeError.unknownType("x").description == "BRIDGE_UNKNOWN_TYPE: x")
        #expect(BridgeError.notTheAppPage.description.hasPrefix("BRIDGE_NOT_THE_APP_PAGE"))
    }
}
