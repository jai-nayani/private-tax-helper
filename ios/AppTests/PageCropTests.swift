// T-INT-06 (D-132 a): the crops the app serves to the confirm screen. Synthetic pictures only.
import CoreGraphics
import Foundation
import ImageIO
import os
import Testing
import WebKit
@testable import PrivateTaxHelper

@MainActor
struct PageCropTests {
    // MARK: The address

    private func parse(_ query: String, path: String = "page-crop") -> CropRequest? {
        URL(string: "app://local/\(path)?\(query)").flatMap(CropRequest.parse)
    }

    @Test func readsAGoodAddress() {
        #expect(parse("document=d1&page=2&crop=1.5,2,3.25,4") == CropRequest(document: "d1", page: 2, crop: CGRect(x: 1.5, y: 2, width: 3.25, height: 4), mark: nil))
        #expect(parse("mark=5,6,7,8&crop=0,0,1,1&page=10000&document=d12")
            == CropRequest(document: "d12", page: 10_000, crop: CGRect(x: 0, y: 0, width: 1, height: 1), mark: CGRect(x: 5, y: 6, width: 7, height: 8)))
    }

    @Test(arguments: [
        "", "document=d1&page=1", "document=d1&crop=1,2,3,4", "page=1&crop=1,2,3,4",
        "document=d01&page=1&crop=1,2,3,4", "document=x&page=1&crop=1,2,3,4",
        "document=d1&page=0&crop=1,2,3,4", "document=d1&page=10001&crop=1,2,3,4", "document=d1&page=1.5&crop=1,2,3,4", "document=d1&page=-1&crop=1,2,3,4",
        "document=d1&page=1&crop=1,2,3", "document=d1&page=1&crop=1,2,3,4,5", "document=d1&page=1&crop=1,2,0,4", "document=d1&page=1&crop=1,2,3,0",
        "document=d1&page=1&crop=-1,2,3,4", "document=d1&page=1&crop=1e3,2,3,4", "document=d1&page=1&crop=1.234,2,3,4", "document=d1&page=1&crop=123456,2,3,4",
        "document=d1&page=1&crop=.5,2,3,4", "document=d1&page=1&crop=1.,2,3,4", "document=d1&page=1&crop=1,2,3,4&mark=1,2",
        "document=d1&page=1&crop=1,2,3,4&crop=1,2,3,4", "document=d1&document=d1&page=1&crop=1,2,3,4", "document=d1&page=1&crop=1,2,3,4&extra=1",
        "document=d1&page=1&crop",
    ])
    func refusesAnyOtherAddress(query: String) {
        #expect(parse(query) == nil)
    }

    @Test func refusesAnotherPathOrOrigin() {
        let query = "document=d1&page=1&crop=1,2,3,4"
        #expect(parse(query, path: "page-crop/x") == nil)
        #expect(parse(query, path: "pagecrop") == nil)
        #expect(URL(string: "app://other/page-crop?\(query)").flatMap(CropRequest.parse) == nil)
    }

    // MARK: Pixels

    @Test func turnsTheOriginFromBottomLeftToTopLeft() {
        let page = CGSize(width: 100, height: 200)
        let image = CGSize(width: 200, height: 400)
        #expect(PageCrop.pixelRect(CGRect(x: 10, y: 20, width: 30, height: 40), page: page, image: image) == CGRect(x: 20, y: 280, width: 60, height: 80))
        #expect(PageCrop.pixelRect(CGRect(x: 90, y: 190, width: 30, height: 40), page: page, image: image) == CGRect(x: 180, y: 0, width: 20, height: 20))
        #expect(PageCrop.pixelRect(CGRect(x: 100, y: 0, width: 5, height: 5), page: page, image: image) == nil)
        #expect(PageCrop.pixelRect(CGRect(x: 0, y: 0, width: 5, height: 5), page: .zero, image: image) == nil)
    }

    // MARK: The picture

    /// A white picture with filled rectangles, given in the picture's own coordinates from the bottom left.
    private static func picture(width: Int, height: Int, _ fills: [(CGRect, CGColor)]) throws -> CGImage {
        let space = try #require(CGColorSpace(name: CGColorSpace.sRGB))
        let context = try #require(CGContext(
            data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
            space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ))
        context.setFillColor(CGColor(srgbRed: 1, green: 1, blue: 1, alpha: 1))
        context.fill(CGRect(x: 0, y: 0, width: width, height: height))
        for (rect, colour) in fills {
            context.setFillColor(colour)
            context.fill(rect)
        }
        return try #require(context.makeImage())
    }

    private static let black = CGColor(srgbRed: 0, green: 0, blue: 0, alpha: 1)
    private static let red = CGColor(srgbRed: 1, green: 0, blue: 0, alpha: 1)

    /// The picture's pixels, row by row from the top, four bytes each.
    private static func pixels(_ image: CGImage) throws -> (width: Int, height: Int, bytes: [UInt8]) {
        let space = try #require(CGColorSpace(name: CGColorSpace.sRGB))
        var bytes = [UInt8](repeating: 0, count: image.width * image.height * 4)
        let drawn = bytes.withUnsafeMutableBytes { buffer -> Bool in
            guard let context = CGContext(
                data: buffer.baseAddress, width: image.width, height: image.height, bitsPerComponent: 8, bytesPerRow: image.width * 4,
                space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
            ) else { return false }
            context.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
            return true
        }
        #expect(drawn)
        return (image.width, image.height, bytes)
    }

    private static func decoded(_ jpeg: Data) throws -> (width: Int, height: Int, bytes: [UInt8]) {
        let source = try #require(CGImageSourceCreateWithData(jpeg as CFData, nil))
        return try pixels(try #require(CGImageSourceCreateImageAtIndex(source, 0, nil)))
    }

    private static func rgb(_ picture: (width: Int, height: Int, bytes: [UInt8]), _ x: Int, _ y: Int) -> (Int, Int, Int) {
        let at = (y * picture.width + x) * 4
        return (Int(picture.bytes[at]), Int(picture.bytes[at + 1]), Int(picture.bytes[at + 2]))
    }

    private static func count(_ picture: (width: Int, height: Int, bytes: [UInt8]), _ wanted: (Int, Int, Int) -> Bool) -> Int {
        var found = 0
        for y in 0 ..< picture.height {
            for x in 0 ..< picture.width {
                let (r, g, b) = rgb(picture, x, y)
                if wanted(r, g, b) { found += 1 }
            }
        }
        return found
    }

    private static func isRed(_ r: Int, _ g: Int, _ b: Int) -> Bool { r > 150 && g < 100 && b < 100 }
    private static func isBlue(_ r: Int, _ g: Int, _ b: Int) -> Bool { b > 150 && r < 100 && g < 160 }

    private static func text(width: CGFloat, height: CGFloat, unit: PageUnit = .px, words: [Word] = []) -> PageText {
        PageText(page: 1, size: CGSize(width: width, height: height), unit: unit, source: .vision, words: words)
    }

    @Test func showsThePartOfThePageAsked() throws {
        // A black square near the top left of a 200 by 100 picture.
        let image = try Self.picture(width: 200, height: 100, [(CGRect(x: 10, y: 70, width: 20, height: 20), Self.black)])
        let jpeg = try #require(PageCrop.jpeg(of: image, text: Self.text(width: 200, height: 100), crop: CGRect(x: 0, y: 60, width: 40, height: 40), mark: nil))
        let shown = try Self.decoded(jpeg)
        #expect((shown.width, shown.height) == (40, 40))
        #expect(Self.rgb(shown, 20, 20).0 < 60)
        #expect(Self.rgb(shown, 3, 3).0 > 200)
        #expect(Self.rgb(shown, 36, 36).0 > 200)
    }

    @Test func makesAWideCropNarrower() throws {
        let image = try Self.picture(width: 3000, height: 200, [])
        let jpeg = try #require(PageCrop.jpeg(of: image, text: Self.text(width: 3000, height: 200), crop: CGRect(x: 0, y: 0, width: 3000, height: 100), mark: nil))
        let shown = try Self.decoded(jpeg)
        #expect((shown.width, shown.height) == (1200, 40))
    }

    @Test func paintsOverAMaskedNumber() throws {
        // What the picture shows under a masked word is the number itself: here, red.
        let box = CGRect(x: 40, y: 40, width: 100, height: 20)
        let image = try Self.picture(width: 200, height: 100, [(box, Self.red)])
        let crop = CGRect(x: 0, y: 0, width: 200, height: 100)
        let bare = try #require(PageCrop.jpeg(of: image, text: Self.text(width: 200, height: 100), crop: crop, mark: nil))
        #expect(Self.count(try Self.decoded(bare), Self.isRed) > 1500)
        let masked = Self.text(width: 200, height: 100, words: [Word(text: "XXX-XX-1234", box: box, confidence: 1)])
        let painted = try #require(PageCrop.jpeg(of: image, text: masked, crop: crop, mark: nil))
        #expect(Self.count(try Self.decoded(painted), Self.isRed) == 0)
    }

    @Test func outlinesTheMarkAndOnlyWhenThereIsOne() throws {
        let image = try Self.picture(width: 200, height: 100, [])
        let crop = CGRect(x: 0, y: 0, width: 200, height: 100)
        let text = Self.text(width: 200, height: 100)
        let plain = try #require(PageCrop.jpeg(of: image, text: text, crop: crop, mark: nil))
        let marked = try #require(PageCrop.jpeg(of: image, text: text, crop: crop, mark: CGRect(x: 50, y: 40, width: 80, height: 16)))
        #expect(Self.count(try Self.decoded(plain), Self.isBlue) == 0)
        #expect(Self.count(try Self.decoded(marked), Self.isBlue) > 200)
    }

    /// A PDF page is drawn, then cut: a black square drawn near its top left is in the crop of that place.
    @Test func cutsAPDFPageWithNoPicture() async throws {
        let data = NSMutableData()
        let consumer = try #require(CGDataConsumer(data: data as CFMutableData))
        var box = CGRect(x: 0, y: 0, width: 612, height: 792)
        let context = try #require(CGContext(consumer: consumer, mediaBox: &box, nil))
        context.beginPDFPage(nil)
        context.setFillColor(Self.black)
        context.fill(CGRect(x: 72, y: 648, width: 72, height: 72))
        context.endPDFPage()
        context.closePDF()

        let page = ReadPage(text: Self.text(width: 612, height: 792, unit: .pt), jpeg: nil)
        let request = CropRequest(document: "d1", page: 1, crop: CGRect(x: 36, y: 612, width: 144, height: 144), mark: nil)
        let cropper = PageCropper()
        let jpeg = try #require(await cropper.jpeg(request, page: page, pdf: data as Data))
        let shown = try Self.decoded(jpeg)
        #expect(Self.rgb(shown, shown.width / 2, shown.height / 2).0 < 60)
        #expect(Self.rgb(shown, 4, 4).0 > 200)
        await cropper.forget()
        #expect(await cropper.jpeg(request, page: page, pdf: nil) == nil)
    }

    // MARK: The answers

    private func root() throws -> WebRoot {
        try TestRoot.root(files: ["index.html": "x"])
    }

    private func request(_ address: String, method: String = "GET") throws -> URLRequest {
        var request = URLRequest(url: try #require(URL(string: address)))
        request.httpMethod = method
        return request
    }

    @Test func checksWhatAPageCropRequestNeeds() throws {
        let root = try root()
        let good = "app://local/page-crop?document=d1&page=1&crop=1,2,3,4"
        #expect(LocalResponse.checkCrop(try request("app://local/index.html"), from: root) == nil)
        #expect(LocalResponse.checkCrop(try request(good), from: root)
            == .crop(CropRequest(document: "d1", page: 1, crop: CGRect(x: 1, y: 2, width: 3, height: 4), mark: nil)))
        let refusals = [(good, "POST", 405), ("app://local/page-crop?document=d1", "GET", 400), ("app://local/page-crop", "GET", 400)]
        for (address, method, status) in refusals {
            guard case .answer(let answer) = LocalResponse.checkCrop(try request(address, method: method), from: root) else {
                Issue.record("expected an answer for \(method) \(address)")
                continue
            }
            #expect(answer.status == status)
            #expect(answer.headers["Content-Security-Policy"] == TestRoot.csp)
            #expect(answer.headers["Cache-Control"] == "no-store")
        }
    }

    @Test func answersWithTheAppsHeaders() throws {
        let root = try root()
        let made = LocalResponse.crop(.jpeg(Data([1, 2, 3])), from: root)
        #expect(made.status == 200)
        #expect(made.body == Data([1, 2, 3]))
        #expect(made.headers == [
            "Content-Security-Policy": TestRoot.csp, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
            "Content-Type": "image/jpeg", "Content-Length": "3",
        ])
        #expect(LocalResponse.crop(.notFound, from: root).status == 404)
        #expect(LocalResponse.crop(.failed, from: root).status == 500)
    }

    // MARK: A task WebKit stops

    /// WebKit's protocol is not tied to the main actor, so the fake holds its calls behind a lock.
    private final class FakeTask: NSObject, WKURLSchemeTask {
        let request: URLRequest
        private let made = OSAllocatedUnfairLock(initialState: [String]())
        var calls: [String] { made.withLock { $0 } }

        init(_ request: URLRequest) {
            self.request = request
        }

        private func note(_ call: String) { made.withLock { $0.append(call) } }
        func didReceive(_ response: URLResponse) { note("response") }
        func didReceive(_ data: Data) { note("data") }
        func didFinish() { note("finish") }
        func didFailWithError(_ error: any Error) { note("fail") }
    }

    /// Holds the crop until the test opens it.
    @MainActor
    private final class Door {
        private var waiting: CheckedContinuation<Void, Never>?
        private(set) var entered = false
        func wait() async {
            await withCheckedContinuation { continuation in
                waiting = continuation
                entered = true
            }
        }

        func open() {
            waiting?.resume()
            waiting = nil
        }
    }

    private func run(stopping: Bool) async throws -> [String] {
        let door = Door()
        let handler = LocalSchemeHandler(root: try root(), crop: { _ in
            await door.wait()
            return .jpeg(Data([1]))
        })
        let task = FakeTask(try request("app://local/page-crop?document=d1&page=1&crop=1,2,3,4"))
        let webView = WKWebView(frame: .zero)
        handler.webView(webView, start: task)
        while !door.entered { await Task.yield() }
        if stopping { handler.webView(webView, stop: task) }
        door.open()
        for _ in 0 ..< 20 { await Task.yield() }
        return task.calls
    }

    @Test func neverAnswersATaskThatWasStopped() async throws {
        #expect(try await run(stopping: true) == [])
        #expect(try await run(stopping: false) == ["response", "data", "finish"])
    }

    // MARK: In the web view

    @Test func thePagesImageLoadsUnderItsSecurityPolicy() async throws {
        let script = """
        const image = new Image();
        image.onload = () => { document.title = `loaded ${image.naturalWidth}x${image.naturalHeight}`; };
        image.onerror = () => { document.title = 'failed'; };
        image.src = '/page-crop?document=d1&page=1&crop=10,10,40,20';
        """
        let directory = try TestRoot.make(
            files: ["index.html": "<!doctype html><title>waiting</title><script src=\"./a.js\"></script>", "a.js": script],
            csp: "default-src 'self'; script-src 'self'; img-src 'self'"
        )
        let app = AppWebView(root: try WebRoot(directory: directory))
        let jpeg = try #require(PageImage.jpeg(of: try Self.picture(width: 100, height: 100, []), quality: 0.9))
        let added = app.bridge.documents.store.add(ReadDocument(
            name: "synthetic", kind: .image, pages: [ReadPage(text: Self.text(width: 100, height: 100), jpeg: jpeg)], pdf: nil, refusal: nil
        ))
        #expect(added == "d1")
        try await app.open("index.html")
        var title: String?
        for _ in 0 ..< 150 {
            title = app.webView.title
            if title?.hasPrefix("loaded") == true || title == "failed" { break }
            try await Task.sleep(for: .milliseconds(100))
        }
        #expect(title == "loaded 40x20")
    }
}
