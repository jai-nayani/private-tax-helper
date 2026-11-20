// T-MOB-04 (D-120 h): the web view's second lock. A WebKit content rule list blocks every load of
// an http, https, ws or wss address, whatever the page's Content-Security-Policy says, before any
// connection is made. The app's page is not loaded until the list is in place. Not reviewed or
// endorsed by the IRS.
import Foundation
import WebKit

enum NetworkBlock {
    static let identifier = "block-network-1"

    /// WebKit's content-blocker format. Its patterns have no alternation, so one rule per family.
    static let rules = """
    [
      {"trigger": {"url-filter": "^https?://"}, "action": {"type": "block"}},
      {"trigger": {"url-filter": "^wss?://"}, "action": {"type": "block"}}
    ]
    """

    enum Failure: Error, Equatable, CustomStringConvertible {
        case noStore
        case notCompiled(String)

        var description: String {
            switch self {
            case .noStore: "NETWORK_BLOCK_NO_STORE: WebKit has no content rule store"
            case .notCompiled(let detail): "NETWORK_BLOCK_NOT_COMPILED: \(detail)"
            }
        }
    }

    /// The compiled list. The tests pass rules that do not compile, to see that nothing is loaded.
    @MainActor
    static func compile(_ encoded: String = rules) async throws(Failure) -> WKContentRuleList {
        guard let store = WKContentRuleListStore.default() else { throw .noStore }
        let list: WKContentRuleList?
        do {
            list = try await store.compileContentRuleList(forIdentifier: identifier, encodedContentRuleList: encoded)
        } catch {
            throw .notCompiled(error.localizedDescription)
        }
        guard let list else { throw .notCompiled("WebKit returned no list") }
        return list
    }
}
