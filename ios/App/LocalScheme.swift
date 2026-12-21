// T-MOB-02 (D-120 a, h): the app's own files at app://local/, served by the app itself. Only
// files listed in the manifest, only to GET, each with the app's Content-Security-Policy, no
// caching and no type sniffing. The web view has no other source: it is never given a network
// address. T-INT-06 adds one address that is not a file, app://local/page-crop, a picture of part
// of a page the app holds in memory (PageCrop.swift). Not reviewed or endorsed by the IRS.
import Foundation
import os
import WebKit

enum LocalAddress {
    static let scheme = "app"
    static let host = "local"

    /// app://local/<path>
    static func url(for path: String) -> URL {
        var components = URLComponents()
        components.scheme = scheme
        components.host = host
        components.path = "/" + path
        guard let url = components.url else { preconditionFailure("not a usable path: \(path)") }
        return url
    }

    static func isLocal(_ url: URL?) -> Bool {
        guard let url else { return false }
        return url.scheme == scheme && url.host() == host && url.port == nil && url.user() == nil
    }

    /// The manifest path an address names, or nil when it is not one of the app's addresses. The
    /// query and the fragment do not choose the file.
    static func path(of url: URL) -> String? {
        guard isLocal(url) else { return nil }
        let path = url.path(percentEncoded: false)
        guard path.hasPrefix("/") else { return nil }
        return String(path.dropFirst())
    }
}

/// One answer to one request, made without WebKit so that it can be tested directly.
struct LocalResponse: Equatable, Sendable {
    let status: Int
    let headers: [String: String]
    let body: Data

    static func answer(_ request: URLRequest, from root: WebRoot) -> LocalResponse {
        guard let url = request.url, let path = LocalAddress.path(of: url) else { return .plain(404, "Not found", root) }
        guard (request.httpMethod ?? "GET") == "GET" else { return .plain(405, "Method not allowed", root) }
        guard let file = root.file(at: path) else { return .plain(404, "Not found", root) }
        let body: Data
        do {
            body = try Data(contentsOf: file)
        } catch {
            // A listed file that cannot be read is a defect in the app's build: report it loudly.
            Logger(subsystem: "PrivateTaxHelper", category: "LocalScheme").error("cannot read listed file \(path, privacy: .public): \(error.localizedDescription, privacy: .public)")
            return .plain(500, "A file of the app could not be read", root)
        }
        var headers = commonHeaders(root)
        headers["Content-Type"] = contentType(of: path)
        headers["Content-Length"] = String(body.count)
        return LocalResponse(status: 200, headers: headers, body: body)
    }

    /// What a request for a page crop needs: an answer to give at once, or the crop to make.
    enum CropCheck: Equatable, Sendable {
        case answer(LocalResponse)
        case crop(CropRequest)
    }

    /// Nil when the request is not for a page crop.
    static func checkCrop(_ request: URLRequest, from root: WebRoot) -> CropCheck? {
        guard let url = request.url, LocalAddress.path(of: url) == PageCrop.path else { return nil }
        guard (request.httpMethod ?? "GET") == "GET" else { return .answer(.plain(405, "Method not allowed", root)) }
        guard let crop = CropRequest.parse(url) else { return .answer(.plain(400, "Not a page crop", root)) }
        return .crop(crop)
    }

    /// The answer to a crop that was made, or not.
    static func crop(_ answer: CropAnswer, from root: WebRoot) -> LocalResponse {
        switch answer {
        case .jpeg(let body):
            var headers = commonHeaders(root)
            headers["Content-Type"] = "image/jpeg"
            headers["Content-Length"] = String(body.count)
            return LocalResponse(status: 200, headers: headers, body: body)
        case .notFound:
            return .plain(404, "Not found", root)
        case .failed:
            return .plain(500, "The page picture could not be made", root)
        }
    }

    static func contentType(of path: String) -> String {
        switch path.split(separator: ".").last.map({ $0.lowercased() }) {
        case "html": "text/html; charset=utf-8"
        case "js", "mjs": "text/javascript; charset=utf-8"
        case "css": "text/css; charset=utf-8"
        case "json": "application/json"
        case "xml": "application/xml"
        case "svg": "image/svg+xml"
        case "png": "image/png"
        case "md", "txt": "text/plain; charset=utf-8"
        default: "application/octet-stream"
        }
    }

    private static func commonHeaders(_ root: WebRoot) -> [String: String] {
        [
            "Content-Security-Policy": root.manifest.csp,
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        ]
    }

    private static func plain(_ status: Int, _ text: String, _ root: WebRoot) -> LocalResponse {
        let body = Data(text.utf8)
        var headers = commonHeaders(root)
        headers["Content-Type"] = "text/plain; charset=utf-8"
        headers["Content-Length"] = String(body.count)
        return LocalResponse(status: status, headers: headers, body: body)
    }
}

/// Answers the web view's requests for app://local/ addresses.
@MainActor
final class LocalSchemeHandler: NSObject, WKURLSchemeHandler {
    private let root: WebRoot
    private let crop: @MainActor (CropRequest) async -> CropAnswer
    /// The crops being made. A task that WebKit stops is taken out, and must never be answered:
    /// WebKit raises an exception if it is.
    private var running: [ObjectIdentifier: Task<Void, Never>] = [:]

    init(root: WebRoot, crop: @escaping @MainActor (CropRequest) async -> CropAnswer = { _ in .notFound }) {
        self.root = root
        self.crop = crop
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: any WKURLSchemeTask) {
        switch LocalResponse.checkCrop(urlSchemeTask.request, from: root) {
        case nil:
            send(LocalResponse.answer(urlSchemeTask.request, from: root), to: urlSchemeTask)
        case .answer(let answer):
            send(answer, to: urlSchemeTask)
        case .crop(let request):
            let id = ObjectIdentifier(urlSchemeTask)
            running[id] = Task { [weak self] in
                guard let self else { return }
                let answer = await self.crop(request)
                guard self.running.removeValue(forKey: id) != nil else { return }
                self.send(LocalResponse.crop(answer, from: self.root), to: urlSchemeTask)
            }
        }
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: any WKURLSchemeTask) {
        running.removeValue(forKey: ObjectIdentifier(urlSchemeTask))?.cancel()
    }

    private func send(_ answer: LocalResponse, to task: any WKURLSchemeTask) {
        guard let url = task.request.url,
              let response = HTTPURLResponse(url: url, statusCode: answer.status, httpVersion: "HTTP/1.1", headerFields: answer.headers) else {
            task.didFailWithError(URLError(.badURL))
            return
        }
        task.didReceive(response)
        task.didReceive(answer.body)
        task.didFinish()
    }
}
