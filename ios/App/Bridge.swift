// T-MOB-02 (D-120 a): the one channel from the app's page to native code,
// window.webkit.messageHandlers.native.postMessage({ type, ... }), which answers with a promise.
// Every message is checked, and a message of an unknown type, or from anywhere but the app's own
// page, is refused. T-MOB-03 (bridge version 2) adds the documents: scan, pick, a page's text with
// positions, and remove. T-MOB-06 (bridge version 3) adds reading a page with the model. Not
// reviewed or endorsed by the IRS.
import Foundation
import UIKit
import WebKit

enum BridgeMessage: Equatable, Sendable {
    /// The page asks who it is talking to.
    case hello
    /// The T-ENG-11 benchmark's results, as JSON. Debug builds only: a Release build refuses it.
    case benchmarkResult(Data)
    /// T-MOB-03: the user scans a document with the camera.
    case scanDocument
    /// T-MOB-03: the user chooses documents in Files.
    case pickDocuments
    /// T-MOB-03: the words of one page (counting from 1) of a document that was added.
    case documentText(id: String, page: Int)
    /// T-MOB-03: the user removes a document.
    case removeDocument(id: String)
    /// T-MOB-06: the model reads one page of a document. `user` holds "{{TEXT}}" once, which the
    /// app replaces with the page's text.
    case readPage(id: String, page: Int, system: String, user: String, maxTokens: Int, layout: String)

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
        case "scanDocument":
            guard object.count == 1 else { return .failure(.badField("scanDocument takes no other field")) }
            return .success(.scanDocument)
        case "pickDocuments":
            guard object.count == 1 else { return .failure(.badField("pickDocuments takes no other field")) }
            return .success(.pickDocuments)
        case "documentText":
            guard object.count == 3, let id = documentID(object["id"]), let page = pageNumber(object["page"]) else {
                return .failure(.badField("documentText needs two fields, id (like d1) and page (a whole number from 1 to \(maxPage))"))
            }
            return .success(.documentText(id: id, page: page))
        case "removeDocument":
            guard object.count == 2, let id = documentID(object["id"]) else {
                return .failure(.badField("removeDocument needs one field, id (like d1)"))
            }
            return .success(.removeDocument(id: id))
        case "readPage":
            guard object.count == 7, let id = documentID(object["id"]), let page = pageNumber(object["page"]),
                  let system = text(object["system"], atMost: maxSystemLength), !system.isEmpty,
                  let user = text(object["user"], atMost: maxUserLength), user.components(separatedBy: textMarker).count == 2,
                  let maxTokens = wholeNumber(object["maxTokens"], upTo: maxAnswerTokens),
                  let layout = text(object["layout"], atMost: maxLayoutLength), !layout.isEmpty
            else {
                return .failure(.badField("readPage needs six fields: id (like d1), page (a whole number from 1 to \(maxPage)), system (1 to \(maxSystemLength) characters), user (at most \(maxUserLength) characters with \(textMarker) once), maxTokens (a whole number from 1 to \(maxAnswerTokens)) and layout (1 to \(maxLayoutLength) characters)"))
            }
            return .success(.readPage(id: id, page: page, system: system, user: user, maxTokens: maxTokens, layout: layout))
        default:
            return .failure(.unknownType(type))
        }
    }

    /// The largest page number a message may ask for.
    private static let maxPage = 10_000
    /// The limits of a readPage message.
    private static let maxSystemLength = 4_000
    private static let maxUserLength = 8_000
    private static let maxAnswerTokens = 512
    private static let maxLayoutLength = 40
    private static let textMarker = "{{TEXT}}"

    /// A string of at most `atMost` characters.
    private static func text(_ value: Any?, atMost length: Int) -> String? {
        guard let text = value as? String, text.count <= length else { return nil }
        return text
    }

    /// A document id as the store makes them: "d" and a number from 1, written without leading
    /// zeros ("d1", "d27").
    static func documentID(_ value: Any?) -> String? {
        guard let id = value as? String else { return nil }
        let digits = id.utf8.dropFirst()
        guard id.utf8.first == UInt8(ascii: "d"),
              let first = digits.first, first >= UInt8(ascii: "1"), first <= UInt8(ascii: "9"),
              digits.allSatisfy({ $0 >= UInt8(ascii: "0") && $0 <= UInt8(ascii: "9") })
        else { return nil }
        return id
    }

    /// A page number: a whole number from 1 to `maxPage`.
    private static func pageNumber(_ value: Any?) -> Int? {
        wholeNumber(value, upTo: maxPage)
    }

    /// A number (not true or false) that is whole and from 1 to `maximum`.
    private static func wholeNumber(_ value: Any?, upTo maximum: Int) -> Int? {
        guard let number = value as? NSNumber, CFGetTypeID(number) != CFBooleanGetTypeID() else { return nil }
        let asDouble = number.doubleValue
        guard asDouble == asDouble.rounded(), asDouble >= 1, asDouble <= Double(maximum) else { return nil }
        return Int(asDouble)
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
    /// 2: T-MOB-03 added the document messages. 3: T-MOB-06 added readPage.
    static let version = 3

    /// The documents the user has added, in memory (T-MOB-03).
    let documents = Documents()

    /// The model that reads a page (T-MOB-06). Loaded on the first read.
    let reader = ModelReader()

    /// Called with the benchmark's results (Debug builds only).
    var onBenchmarkResult: ((Data) -> Void)?

    override init() {
        super.init()
        freeTheModelWhenAsked()
    }

    /// The model holds several hundred megabytes, and a page picture some tens: they go when iOS
    /// asks for memory, and when the app leaves the foreground, where iOS would end the app first.
    private func freeTheModelWhenAsked() {
        for name in [UIApplication.didReceiveMemoryWarningNotification, UIApplication.didEnterBackgroundNotification] {
            _ = NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak reader, weak cropper = documents.cropper] _ in
                Task {
                    await reader?.unload()
                    await cropper?.forget()
                }
            }
        }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
        guard message.frameInfo.isMainFrame, LocalAddress.isLocal(message.frameInfo.request.url) else {
            return (nil, BridgeError.notTheAppPage.description)
        }
        // The web view is held weakly by the message; take it before anything is awaited.
        let webView = message.webView
        switch BridgeMessage.parse(message.body) {
        case .failure(let error):
            return (nil, error.description)
        case .success(.hello):
            return (["platform": "ios", "bridge": NativeBridge.version], nil)
        case .success(.benchmarkResult(let json)):
            onBenchmarkResult?(json)
            return ("received", nil)
        case .success(.scanDocument):
            return NativeBridge.answer(await documents.scan(from: webView))
        case .success(.pickDocuments):
            return NativeBridge.answer(await documents.pick(from: webView))
        case .success(.documentText(let id, let page)):
            return NativeBridge.answer(documents.text(id: id, page: page))
        case .success(.removeDocument(let id)):
            return NativeBridge.answer(documents.remove(id: id).map { _ in "removed" })
        case .success(.readPage(let id, let page, let system, let user, let maxTokens, let layout)):
            return await readPage(id: id, page: page, system: system, user: user, maxTokens: maxTokens, layout: layout)
        }
    }

    /// The model's answer to one page, or the code of what stopped it.
    private func readPage(id: String, page: Int, system: String, user: String, maxTokens: Int, layout: String) async -> (Any?, String?) {
        switch documents.store.text(id: id, page: page) {
        case .failure(let error):
            return (nil, error.description)
        case .success(let text):
            do {
                let report = try await reader.read(words: text.words, system: system, user: user, maxTokens: maxTokens, layout: layout)
                return (["text": report.text, "stopReason": report.stopReason.rawValue], nil)
            } catch {
                return (nil, error.description)
            }
        }
    }

    /// The page's answer to a document message: the value, or the error's code as the error.
    private static func answer<Value>(_ result: Result<Value, DocumentError>) -> (Any?, String?) {
        switch result {
        case .success(let value): return (value, nil)
        case .failure(let error): return (nil, error.description)
        }
    }
}
