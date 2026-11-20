// T-MOB-02 (D-120 a): the one channel from the app's page to native code,
// window.webkit.messageHandlers.native.postMessage({ type, ... }), which answers with a promise.
// Every message is checked, and a message of an unknown type, or from anywhere but the app's own
// page, is refused. T-MOB-03 adds document capture and text recognition; T-MOB-05 the model.
// Not reviewed or endorsed by the IRS.
import Foundation
import WebKit

enum BridgeMessage: Equatable, Sendable {
    /// The page asks who it is talking to.
    case hello
    /// The T-ENG-11 benchmark's results, as JSON. Debug builds only: a Release build refuses it.
    case benchmarkResult(Data)

    static func parse(_ body: Any) -> Result<BridgeMessage, BridgeError> {
        guard let object = body as? [String: Any] else { return .failure(.notAnObject) }
        guard let type = object["type"] as? String else { return .failure(.noType) }
        switch type {
        case "hello":
            guard object.count == 1 else { return .failure(.badField("hello takes no other field")) }
            return .success(.hello)
        #if DEBUG
        case "benchmarkResult":
            guard object.count == 2, let result = object["result"] as? [String: Any], JSONSerialization.isValidJSONObject(result) else {
                return .failure(.badField("benchmarkResult needs one field, result, holding a JSON object"))
            }
            do {
                return .success(.benchmarkResult(try JSONSerialization.data(withJSONObject: result, options: [.sortedKeys])))
            } catch {
                return .failure(.badField("result could not be written as JSON (\(error))"))
            }
        #endif
        default:
            return .failure(.unknownType(type))
        }
    }
}

enum BridgeError: Error, Equatable, CustomStringConvertible {
    case notAnObject
    case noType
    case unknownType(String)
    case badField(String)
    case notTheAppPage

    var description: String {
        switch self {
        case .notAnObject: "BRIDGE_NOT_AN_OBJECT: a message must be an object"
        case .noType: "BRIDGE_NO_TYPE: a message needs a string field named type"
        case .unknownType(let type): "BRIDGE_UNKNOWN_TYPE: \(type)"
        case .badField(let detail): "BRIDGE_BAD_FIELD: \(detail)"
        case .notTheAppPage: "BRIDGE_NOT_THE_APP_PAGE: only the app's own page may send messages"
        }
    }
}

@MainActor
final class NativeBridge: NSObject, WKScriptMessageHandlerWithReply {
    static let name = "native"
    static let version = 1

    /// Called with the benchmark's results (Debug builds only).
    var onBenchmarkResult: ((Data) -> Void)?

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
        guard message.frameInfo.isMainFrame, LocalAddress.isLocal(message.frameInfo.request.url) else {
            return (nil, BridgeError.notTheAppPage.description)
        }
        switch BridgeMessage.parse(message.body) {
        case .failure(let error):
            return (nil, error.description)
        case .success(.hello):
            return (["platform": "ios", "bridge": NativeBridge.version], nil)
        case .success(.benchmarkResult(let json)):
            onBenchmarkResult?(json)
            return ("received", nil)
        }
    }
}
