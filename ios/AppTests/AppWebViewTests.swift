// T-MOB-02: the web view's own settings (D-120 a, h): it keeps no data, its only file source is
// the app's scheme handler, and it navigates only within the app.
import Foundation
import Testing
import WebKit
@testable import PrivateTaxHelper

@MainActor
struct AppWebViewTests {
    @Test func keepsNoDataAndServesOnlyTheAppsFiles() throws {
        let app = AppWebView(root: try TestRoot.root(files: ["index.html": "x"]))
        let configuration = app.webView.configuration
        #expect(configuration.websiteDataStore.isPersistent == false)
        #expect(configuration.urlSchemeHandler(forURLScheme: LocalAddress.scheme) is LocalSchemeHandler)
        #expect(app.webView.navigationDelegate is LocalOnlyNavigation)
        #expect(app.webView.isInspectable, "inspectable in Debug builds only")
    }

    @Test func opensTheAppsOwnAddress() throws {
        #expect(LocalAddress.url(for: "tools/perf/index.html").absoluteString == "app://local/tools/perf/index.html")
        #expect(LocalAddress.path(of: try #require(URL(string: "app://local/a/b.js?x"))) == "a/b.js")
    }
}
