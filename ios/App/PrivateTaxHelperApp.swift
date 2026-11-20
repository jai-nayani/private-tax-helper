// T-MOB-02: the iPhone app (D-117, D-120). Everything runs on the device; the app has no network
// code. The product name is a working name until the owner decides it (D-78). Not reviewed or
// endorsed by the IRS.
import os
import SwiftUI
import WebKit

@main
struct PrivateTaxHelperApp: App {
    var body: some Scene {
        WindowGroup {
            RootView()
        }
    }
}

struct RootView: View {
    @State private var root = RootView.load()

    var body: some View {
        switch root {
        case .success(let root):
            AppWebViewContainer(root: root)
        case .failure(let error):
            ContentUnavailableView("The app cannot start", systemImage: "exclamationmark.triangle", description: Text(error.description))
        }
    }

    private static func load() -> Result<WebRoot, WebRootError> {
        do {
            return .success(try WebRoot.bundled())
        } catch {
            return .failure(error)
        }
    }
}

/// Places the app's web view in the window. The web view is made here, inside the window, and not
/// when the app starts: a WKWebView made before its window exists crashed on the first touch
/// (T-MOB-02).
struct AppWebViewContainer: UIViewRepresentable {
    let root: WebRoot

    func makeCoordinator() -> AppWebView {
        AppWebView(root: root)
    }

    func makeUIView(context: Context) -> WKWebView {
        let app = context.coordinator
        let page = AppWebViewContainer.page(root)
        #if DEBUG
        if page == root.manifest.benchmark { app.saveBenchmarkResults() }
        #endif
        app.open(page)
        return app.webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    /// The page to open: the app's entry page, or in a Debug build launched with -benchmark, the
    /// T-ENG-11 benchmark, whose results are saved in the app's Documents folder.
    static func page(_ root: WebRoot) -> String {
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-benchmark"), let benchmark = root.manifest.benchmark {
            return benchmark
        }
        #endif
        return root.manifest.entry
    }
}

#if DEBUG
extension AppWebView {
    /// Debug builds: keep each benchmark result in Documents/benchmark/ (synthetic data only).
    func saveBenchmarkResults() {
        bridge.onBenchmarkResult = { json in
            let log = Logger(subsystem: "PrivateTaxHelper", category: "Benchmark")
            do {
                let folder = URL.documentsDirectory.appending(path: "benchmark")
                try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                let file = folder.appending(path: "result-\(Int(Date().timeIntervalSince1970)).json")
                try json.write(to: file)
                log.notice("benchmark result saved: \(file.path, privacy: .public)")
            } catch {
                log.error("benchmark result not saved: \(error.localizedDescription, privacy: .public)")
            }
        }
    }
}
#endif
