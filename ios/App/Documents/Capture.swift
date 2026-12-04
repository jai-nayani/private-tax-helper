// T-MOB-03 (D-120 b): the two ways a document gets in: Apple's document scanner (the camera)
// and the Files picker. Each is shown over the app's screen and answers once, when the user is
// done. A file is opened where it is (the picker makes no copy) and read into memory; a scan's
// pictures are never saved to the Photos library. Nothing is written to disk. Not reviewed or
// endorsed by the IRS.
import CoreGraphics
import Foundation
import UIKit
import UniformTypeIdentifiers
import VisionKit
import WebKit

/// What the user did in the scanner.
enum ScanOutcome: Sendable {
    case scanned([CGImage])
    case cancelled
    case failed
}

/// A file the user picked, read, or refused with the reason.
enum LoadedFile: Sendable {
    case data(name: String, Data)
    case refused(name: String, Refusal)
}

enum Capture {
    /// The view controller to show the scanner or the picker from: the one at the top of the
    /// window that holds the web view.
    @MainActor
    static func presenter(for webView: WKWebView?) -> UIViewController? {
        var top = webView?.window?.rootViewController
        while let presented = top?.presentedViewController {
            top = presented
        }
        return top
    }

    /// A page of a scan as an upright picture, no larger than `DocumentReader.maxPixels` on its
    /// longest side. Nil when it cannot be drawn.
    @MainActor
    static func upright(_ image: UIImage) -> CGImage? {
        let pixelsWide = image.size.width * image.scale
        let pixelsHigh = image.size.height * image.scale
        let longest = max(pixelsWide, pixelsHigh)
        guard longest > 0 else { return nil }
        let shrink = min(1, CGFloat(DocumentReader.maxPixels) / longest)
        let size = CGSize(width: (pixelsWide * shrink).rounded(), height: (pixelsHigh * shrink).rounded())
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        let renderer = UIGraphicsImageRenderer(size: size, format: format)
        return renderer.image { _ in
            image.draw(in: CGRect(origin: .zero, size: size))
        }.cgImage
    }
}

/// Shows the document scanner and waits for it to finish.
@MainActor
final class ScanCoordinator: NSObject {
    private var continuation: CheckedContinuation<ScanOutcome, Never>?

    func scan(over presenter: UIViewController) async -> ScanOutcome {
        await withCheckedContinuation { continuation in
            self.continuation = continuation
            let controller = VNDocumentCameraViewController()
            controller.delegate = self
            controller.modalPresentationStyle = .fullScreen
            presenter.present(controller, animated: true)
        }
    }

    /// Answers once; a second call does nothing.
    private func finish(_ outcome: ScanOutcome) {
        guard let continuation else { return }
        self.continuation = nil
        continuation.resume(returning: outcome)
    }
}

/// The scanner does not dismiss itself.
extension ScanCoordinator: @preconcurrency VNDocumentCameraViewControllerDelegate {
    func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFinishWith scan: VNDocumentCameraScan) {
        let images = (0 ..< scan.pageCount).compactMap { Capture.upright(scan.imageOfPage(at: $0)) }
        controller.dismiss(animated: true)
        // A scan with a page that could not be drawn is not passed on with the page missing.
        finish(images.count == scan.pageCount ? .scanned(images) : .failed)
    }

    func documentCameraViewControllerDidCancel(_ controller: VNDocumentCameraViewController) {
        controller.dismiss(animated: true)
        finish(.cancelled)
    }

    /// The error's text is not passed on: the page is told only that the scan failed.
    func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFailWithError error: any Error) {
        controller.dismiss(animated: true)
        finish(.failed)
    }
}

/// Shows the Files picker and waits for the user to choose or cancel.
@MainActor
final class PickCoordinator: NSObject, UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate {
    private var continuation: CheckedContinuation<[URL], Never>?

    /// The files chosen; none when the user cancels or swipes the picker down. The picker opens
    /// each file where it is (`asCopy: false`), so iOS writes no copy of it.
    func pick(over presenter: UIViewController) async -> [URL] {
        await withCheckedContinuation { continuation in
            self.continuation = continuation
            let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.pdf, .image], asCopy: false)
            picker.allowsMultipleSelection = true
            picker.delegate = self
            picker.presentationController?.delegate = self
            presenter.present(picker, animated: true)
        }
    }

    /// Answers once; a second call does nothing.
    private func finish(_ urls: [URL]) {
        guard let continuation else { return }
        self.continuation = nil
        continuation.resume(returning: urls)
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        finish(urls)
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        finish([])
    }

    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
        finish([])
    }
}

enum FileLoader {
    /// Reads a picked file into memory. A file over `DocumentReader.maxBytes` is refused before
    /// it is read; a file that cannot be read is refused as unreadable. Either way the file is
    /// still returned, with its name, so that it is listed and never dropped.
    static func load(_ url: URL) async -> LoadedFile {
        let name = url.lastPathComponent
        let scoped = url.startAccessingSecurityScopedResource()
        defer {
            if scoped { url.stopAccessingSecurityScopedResource() }
        }

        let size: Int?
        do {
            size = try url.resourceValues(forKeys: [.fileSizeKey]).fileSize
        } catch {
            return .refused(name: name, .fileUnreadable)
        }
        if let size, size > DocumentReader.maxBytes { return .refused(name: name, .fileTooLarge) }

        var coordinationError: NSError?
        var loaded: Result<Data, any Error> = .failure(CocoaError(.fileReadUnknown))
        NSFileCoordinator(filePresenter: nil).coordinate(readingItemAt: url, options: .withoutChanges, error: &coordinationError) { readURL in
            loaded = Result { try Data(contentsOf: readURL) }
        }
        guard coordinationError == nil, case .success(let data) = loaded else { return .refused(name: name, .fileUnreadable) }
        return .data(name: name, data)
    }
}
