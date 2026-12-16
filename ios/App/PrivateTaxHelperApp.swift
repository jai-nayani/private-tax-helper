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

/// The app starting, running, or unable to start.
enum AppState {
    case starting
    case ready(AppWebView)
    case failed(String)

    /// Makes the web view, sets up the network block, then opens the page. Run from the window's
    /// task, so the web view is made once its window exists: one made when the app started crashed
    /// on the first touch (T-MOB-02).
    @MainActor
    static func start() async -> AppState {
        let root: WebRoot
        do {
            root = try WebRoot.bundled()
        } catch {
            return .failed(error.description)
        }
        let app = AppWebView(root: root)
        let page = page(root)
        #if DEBUG
        if page == root.manifest.benchmark { app.saveBenchmarkResults() }
        // T-MOB-05a (D-128): the model smoke run on the owner's iPhone; the screens load as usual.
        if ProcessInfo.processInfo.arguments.contains("-model-smoke") { ModelSmoke.runAndSave() }
        // T-MOB-05b (D-120 i): the G-RT measurement on the owner's iPhone; the screens load as usual.
        if ProcessInfo.processInfo.arguments.contains("-g-rt") { GateRun.runAndSave() }
        // D-130 t: Apple's text recognition with several settings, over pictures copied in.
        if ProcessInfo.processInfo.arguments.contains("-ocr-probe") { OcrProbe.runAndSave() }
        #endif
        do {
            try await app.open(page)
        } catch {
            return .failed("The app could not set up its block on network addresses, so it loaded nothing (\(error.description)).")
        }
        return .ready(app)
    }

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

struct RootView: View {
    /// T-MOB-09 (D-123 g): the scene phase, so the cover shows while the app is not in the
    /// foreground.
    @Environment(\.scenePhase) private var scenePhase
    @State private var state = AppState.starting
    /// T-MOB-03: the same cover as a window above every modal (the camera, the Files picker).
    @State private var cover = PrivacyCover()

    var body: some View {
        Group {
            switch state {
            case .starting:
                Color(uiColor: .systemBackground)
            case .ready(let app):
                WebViewContainer(app: app)
            case .failed(let message):
                ContentUnavailableView("The app cannot start", systemImage: "exclamationmark.triangle", description: Text(message))
            }
        }
        .task {
            if case .starting = state { state = await AppState.start() }
        }
        // T-MOB-09 (D-123 g): iOS saves a picture of the screen for the app switcher when the
        // app leaves the foreground, and keeps it in the app's own folder after the app closes.
        // While the app is not active, an opaque cover of the system background, and nothing
        // else, is over every state of the app. The web view stays in the hierarchy the whole
        // time, so the user comes back to the same screen with what they had entered.
        .overlay {
            if scenePhase != .active {
                Color(uiColor: .systemBackground)
                    .accessibilityHidden(true)
            }
        }
        // T-MOB-03: the overlay above covers only this view, not a modal shown over it, so the
        // camera or the Files picker would be in the picture. A window above them covers those
        // too.
        .onChange(of: scenePhase) { _, phase in
            cover.update(active: phase == .active)
        }
    }
}

struct WebViewContainer: UIViewRepresentable {
    let app: AppWebView

    func makeUIView(context: Context) -> WKWebView { app.webView }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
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
