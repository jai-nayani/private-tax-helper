// T-MOB-02 (D-120 a, h): the web view that holds the app's screens and the engine Worker. It
// loads only app://local/ (the app's own files), refuses to navigate anywhere else, and keeps no
// data: its store is non-persistent, so nothing the user enters outlives the app. T-MOB-04: it
// loads nothing until the content rules that block every network address are in place. Not
// reviewed or endorsed by the IRS.
import Foundation
import WebKit

/// Owns the web view and the objects it holds only weakly.
@MainActor
final class AppWebView {
    let webView: WKWebView
    let bridge: NativeBridge
    /// The network block (T-MOB-04), set before the first page is loaded.
    private(set) var networkBlock: WKContentRuleList?
    private let contentController: WKUserContentController
    private let blockRules: String
    private let policy = LocalOnlyNavigation()

    init(root: WebRoot, blockRules: String = NetworkBlock.rules) {
        self.blockRules = blockRules
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        let bridge = NativeBridge()
        self.bridge = bridge
        // T-INT-06: the confirm screen's crops come from the documents the bridge holds.
        configuration.setURLSchemeHandler(LocalSchemeHandler(root: root, crop: { await bridge.documents.crop($0) }), forURLScheme: LocalAddress.scheme)
        contentController = configuration.userContentController
        contentController.addScriptMessageHandler(bridge, contentWorld: .page, name: NativeBridge.name)
        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = policy
        #if DEBUG
        webView.isInspectable = true
        #endif
    }

    /// Opens one of the app's pages, by its manifest path, once the network block is in place. If
    /// the block cannot be set up, nothing is loaded.
    func open(_ path: String) async throws(NetworkBlock.Failure) {
        if networkBlock == nil {
            let list = try await NetworkBlock.compile(blockRules)
            contentController.add(list)
            networkBlock = list
        }
        webView.load(URLRequest(url: LocalAddress.url(for: path)))
    }
}

/// Allows navigation to the app's own addresses only.
@MainActor
final class LocalOnlyNavigation: NSObject, WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction) async -> WKNavigationActionPolicy {
        LocalOnlyNavigation.policy(for: navigationAction.request.url)
    }

    nonisolated static func policy(for url: URL?) -> WKNavigationActionPolicy {
        LocalAddress.isLocal(url) ? .allow : .cancel
    }
}
