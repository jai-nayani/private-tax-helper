// T-MOB-03 (D-120 a, b): what the bridge calls to add, read and remove documents. A scan or a
// pick shows the scanner or the Files picker over the app, reads what the user gave off the main
// thread, keeps it in the store (memory only) and answers with the page's summary of each
// document. Only one scan or pick runs at a time. Not reviewed or endorsed by the IRS.
import Foundation
import VisionKit
import WebKit

@MainActor
final class Documents {
    let store = DocumentStore()
    let reader = DocumentReader()
    /// T-INT-06: the crops the confirm screen shows.
    let cropper = PageCropper()
    private var busy = false

    /// Scans a document with the camera and adds it. Where Apple says the scanner is not supported,
    /// nothing is shown and the answer is `scanUnavailable`.
    func scan(from webView: WKWebView?) async -> Result<[String: Any], DocumentError> {
        guard !busy else { return .failure(.busy) }
        busy = true
        defer { busy = false }
        guard VNDocumentCameraViewController.isSupported else { return .failure(.scanUnavailable) }
        guard let presenter = Capture.presenter(for: webView) else { return .failure(.noWindow) }

        let coordinator = ScanCoordinator()
        switch await coordinator.scan(over: presenter) {
        case .cancelled:
            return .failure(.cancelled)
        case .failed:
            return .failure(.scanFailed)
        case .scanned(let images):
            let document = await reader.read(scanNamed: store.nextScanName(), images: images)
            return .success(BridgeJSON.summary(id: store.add(document), document: document))
        }
    }

    /// Lets the user choose files and adds each one, in the order the picker gives them (iOS
    /// decides it, not the order of the taps). A file that cannot be read is added too, with the
    /// reason it was refused. Nothing chosen gives an empty list.
    func pick(from webView: WKWebView?) async -> Result<[[String: Any]], DocumentError> {
        guard !busy else { return .failure(.busy) }
        busy = true
        defer { busy = false }
        guard let presenter = Capture.presenter(for: webView) else { return .failure(.noWindow) }

        let coordinator = PickCoordinator()
        let urls = await coordinator.pick(over: presenter)
        var summaries: [[String: Any]] = []
        for url in urls {
            let document: ReadDocument
            switch await FileLoader.load(url) {
            case .data(let name, let data):
                document = await reader.read(name: name, data: data)
            case .refused(let name, let refusal):
                document = .refused(name: name, kind: .listed(fileNamed: name), because: refusal)
            }
            summaries.append(BridgeJSON.summary(id: store.add(document), document: document))
        }
        return .success(summaries)
    }

    /// The words of one page of a document, counting pages from 1.
    func text(id: String, page: Int) -> Result<[String: Any], DocumentError> {
        store.text(id: id, page: page).map { BridgeJSON.pageText($0) }
    }

    /// The part of a page asked for (T-INT-06), as a picture.
    func crop(_ request: CropRequest) async -> CropAnswer {
        switch store.page(id: request.document, page: request.page) {
        case .failure:
            return .notFound
        case .success(let found):
            guard let jpeg = await cropper.jpeg(request, page: found.page, pdf: found.pdf) else { return .failed }
            // Removed while the crop was made: nothing of it is kept.
            if case .failure = store.page(id: request.document, page: request.page) {
                await cropper.forget()
                return .notFound
            }
            return .jpeg(jpeg)
        }
    }

    func remove(id: String) -> Result<Void, DocumentError> {
        let removed = store.remove(id: id)
        Task { await cropper.forget() }
        return removed
    }
}
