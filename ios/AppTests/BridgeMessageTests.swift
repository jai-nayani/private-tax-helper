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

    // MARK: T-MOB-03: the document messages (bridge version 2)

    @Test @MainActor func isVersionThree() {
        #expect(NativeBridge.version == 3)
    }

    @Test func acceptsEachDocumentMessageWithExactlyItsFields() {
        #expect(BridgeMessage.parse(["type": "scanDocument"]) == .success(.scanDocument))
        #expect(BridgeMessage.parse(["type": "pickDocuments"]) == .success(.pickDocuments))
        #expect(BridgeMessage.parse(["type": "documentText", "id": "d1", "page": 1]) == .success(.documentText(id: "d1", page: 1)))
        #expect(BridgeMessage.parse(["type": "documentText", "id": "d27", "page": 10000]) == .success(.documentText(id: "d27", page: 10000)))
        #expect(BridgeMessage.parse(["type": "documentText", "id": "d3", "page": 2.0]) == .success(.documentText(id: "d3", page: 2)))
        #expect(BridgeMessage.parse(["type": "removeDocument", "id": "d12"]) == .success(.removeDocument(id: "d12")))
    }

    private func isBadField(_ result: Result<BridgeMessage, BridgeError>) -> Bool {
        if case .failure(.badField) = result { return true }
        return false
    }

    @Test func refusesAnyOtherShapeOfADocumentMessage() {
        // Extra or missing fields.
        #expect(isBadField(BridgeMessage.parse(["type": "scanDocument", "x": 1])))
        #expect(isBadField(BridgeMessage.parse(["type": "pickDocuments", "x": 1])))
        #expect(isBadField(BridgeMessage.parse(["type": "documentText", "id": "d1"])))
        #expect(isBadField(BridgeMessage.parse(["type": "documentText", "page": 1])))
        #expect(isBadField(BridgeMessage.parse(["type": "documentText", "id": "d1", "page": 1, "x": 1])))
        #expect(isBadField(BridgeMessage.parse(["type": "removeDocument"])))
        #expect(isBadField(BridgeMessage.parse(["type": "removeDocument", "id": "d1", "x": 1])))
    }

    @Test func refusesADocumentIdThatTheStoreCouldNotHaveMade() {
        for id in ["", "x", "d", "d0", "d01", "D1", "d1x", "d-1", "d1 ", " d1", "d1\n", "1", "d١"] {
            #expect(isBadField(BridgeMessage.parse(["type": "removeDocument", "id": id])), "id \(id.debugDescription)")
            #expect(isBadField(BridgeMessage.parse(["type": "documentText", "id": id, "page": 1])), "id \(id.debugDescription)")
        }
        #expect(isBadField(BridgeMessage.parse(["type": "removeDocument", "id": 1])))
        #expect(isBadField(BridgeMessage.parse(["type": "removeDocument", "id": NSNull()])))
    }

    @Test func refusesAPageThatIsNotAWholeNumberFromOneToTenThousand() {
        let pages: [Any] = [0, -1, 1.5, 0.99, 10001, 1e9, true, false, "1", "", NSNull(), [1], Double.nan, Double.infinity]
        for page in pages {
            #expect(isBadField(BridgeMessage.parse(["type": "documentText", "id": "d1", "page": page])), "page \(page)")
        }
    }

    // MARK: T-MOB-06: reading a page (bridge version 3)

    private func readPage(_ changes: [String: Any] = [:]) -> Result<BridgeMessage, BridgeError> {
        let message: [String: Any] = [
            "type": "readPage", "id": "d2", "page": 1, "system": "read", "user": "text: {{TEXT}}", "maxTokens": 200, "layout": "lines-gaps-level",
        ]
        return BridgeMessage.parse(message.merging(changes) { _, new in new })
    }

    @Test func acceptsReadPageWithExactlyItsFields() {
        #expect(readPage() == .success(.readPage(id: "d2", page: 1, system: "read", user: "text: {{TEXT}}", maxTokens: 200, layout: "lines-gaps-level")))
        #expect(readPage(["maxTokens": 1]) != readPage(["maxTokens": 512]))
        #expect(!isBadField(readPage(["maxTokens": 512, "system": String(repeating: "a", count: 4000)])))
        #expect(!isBadField(readPage(["user": String(repeating: "a", count: 7992) + "{{TEXT}}"])))
    }

    @Test func refusesAnyOtherShapeOfReadPage() {
        let changes: [[String: Any]] = [
            ["user": "no marker"], ["user": "{{TEXT}} {{TEXT}}"], ["user": String(repeating: "a", count: 7993) + "{{TEXT}}"],
            ["maxTokens": 0], ["maxTokens": 513], ["maxTokens": 1.5], ["maxTokens": true], ["maxTokens": "200"],
            ["system": ""], ["system": String(repeating: "a", count: 4001)], ["system": 1],
            ["layout": ""], ["layout": String(repeating: "a", count: 41)],
            ["id": "d0"], ["id": 2], ["page": 0], ["page": true], ["x": 1],
        ]
        for change in changes {
            #expect(isBadField(readPage(change)), "\(change.keys.sorted())")
        }
        #expect(isBadField(BridgeMessage.parse(["type": "readPage", "id": "d1", "page": 1, "system": "s", "user": "{{TEXT}}", "maxTokens": 1])))
    }
}
