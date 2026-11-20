// T-MOB-02 (D-120 a, h): the web view that holds the app's screens and the engine Worker. It
// loads only app://local/ (the app's own files), refuses to navigate anywhere else, and keeps no
// data: its store is non-persistent, so nothing the user enters outlives the app. Not reviewed
// or endorsed by the IRS.
import Foundation
import WebKit

/// Owns the web view and the objects it holds only weakly.
@MainActor
final class AppWebView {
    let webView: WKWebView
    let bridge: NativeBridge
    private let policy = LocalOnlyNavigation()

    init(root: WebRoot) {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        configuration.setURLSchemeHandler(LocalSchemeHandler(root: root), forURLScheme: LocalAddress.scheme)
        bridge = NativeBridge()
        configuration.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: NativeBridge.name)
        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = policy
        #if DEBUG
        webView.isInspectable = true
        #endif
    }

    /// Opens one of the app's pages, by its manifest path.
    func open(_ path: String) {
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
