// T-MOB-03: reading a file or a scan into pages of words with positions. The refusals, a PDF read
// from its text layer (with its rotation and crop box checked against PDFKit's own transform), a
// PDF with no text layer read from a picture, pictures, EXIF orientation, the size limit, and the
// SSN mask on a real text layer. The documents are the synthetic set in tests/documents/dev.
import CoreGraphics
import Foundation
import ImageIO
import PDFKit
import Testing
import UIKit
import UniformTypeIdentifiers
@testable import PrivateTaxHelper

@Suite("DocumentReaderTests")
struct DocumentReaderTests {
    private let reader = DocumentReader()

    // MARK: Refusals

    private func expectRefused(_ document: ReadDocument, _ refusal: Refusal, kind: DocumentKind, sourceLocation: SourceLocation = #_sourceLocation) {
        #expect(document.refusal == refusal, "refusal", sourceLocation: sourceLocation)
        #expect(document.kind == kind, "kind", sourceLocation: sourceLocation)
        #expect(document.pages.isEmpty, "a refused document has no pages", sourceLocation: sourceLocation)
        #expect(document.pdf == nil, "a refused document has no PDF", sourceLocation: sourceLocation)
    }

    @Test func refusesAFileOverFiftyMegabytes() async {
        let document = await reader.read(name: "big.pdf", data: Data(count: DocumentReader.maxBytes + 1))
        expectRefused(document, .fileTooLarge, kind: .pdf)
    }

    @Test func refusesAFileThatIsNeitherAPDFNorAPicture() async {
        expectRefused(await reader.read(name: "notes.txt", data: Data("hello".utf8)), .fileNotSupported, kind: .image)
        expectRefused(await reader.read(name: "empty.pdf", data: Data()), .fileNotSupported, kind: .pdf)
    }

    @Test func refusesAPDFThatCannotBeOpened() async {
        let document = await reader.read(name: "broken.pdf", data: Data("%PDF-1.4\ngarbage".utf8))
        expectRefused(document, .fileUnreadable, kind: .pdf)
    }

    @Test func refusesAPDFWithAPassword() async throws {
        let data = try Self.makePDF(pages: 1, password: "test")
        expectRefused(await reader.read(name: "locked.pdf", data: data), .pdfLocked, kind: .pdf)
    }

    @Test func refusesAPDFOverFiftyPages() async throws {
        let data = try Self.makePDF(pages: DocumentReader.maxPages + 1)
        expectRefused(await reader.read(name: "long.pdf", data: data), .tooManyPages, kind: .pdf)
    }

    @Test func refusesAScanWithNoPagesOrTooManyPages() async throws {
        expectRefused(await reader.read(scanNamed: "Scan 1", images: []), .noPages, kind: .scan)
        let image = try Self.whiteImage(width: 2, height: 2)
        let tooMany = await reader.read(scanNamed: "Scan 2", images: Array(repeating: image, count: DocumentReader.maxPages + 1))
        expectRefused(tooMany, .tooManyPages, kind: .scan)
    }

    @Test func tellsAPDFFromAPictureByItsBytes() throws {
        #expect(FileKind.sniff(Data("%PDF-1.7\n".utf8)) == .pdf)
        #expect(FileKind.sniff(Data("some preamble\n%PDF-1.4".utf8)) == .pdf)
        #expect(FileKind.sniff(Data(count: 1100) + Data("%PDF-1.4".utf8)) == nil, "the marker must be in the first 1024 bytes")
        let png = try Self.encode(Self.whiteImage(width: 8, height: 8), as: .png)
        #expect(FileKind.sniff(png) == .image)
        #expect(FileKind.sniff(Data("hello".utf8)) == nil)
    }

    // MARK: A PDF with a text layer

    @Test func readsAPDFFromItsTextLayer() async throws {
        let data = try DevSet.data("pdf/w2-grid-01.pdf")
        let document = await reader.read(name: "w2-grid-01.pdf", data: data)
        #expect(document.refusal == nil)
        #expect(document.kind == .pdf)
        #expect(document.pdf == data)
        #expect(document.pages.count == 1)
        let page = try #require(document.pages.first)
        #expect(page.jpeg == nil, "a page read from its text layer keeps no picture")
        #expect(page.text.page == 1)
        #expect(page.text.unit == .pt)
        #expect(page.text.source == .pdfText)
        #expect(page.text.size == CGSize(width: 612, height: 792))
        #expect(page.text.words.contains { $0.text == "SYNTHETIC" })
        #expect(page.text.words.allSatisfy { $0.confidence == 1 })
    }

    @Test func listsAPDFsWordsInReadingOrder() async throws {
        let data = try DevSet.data("pdf/w2-grid-01.pdf")
        let document = await reader.read(name: "w2-grid-01.pdf", data: data)
        let page = try #require(document.pages.first)
        let words = page.text.words
        #expect(words == ReadingOrder.sorted(words))
    }

    @Test func turnsWordsWithThePagesRotation() async throws {
        let original = try DevSet.data("pdf/w2-grid-01.pdf")
        let source = try #require(PDFDocument(data: original))
        let sourcePage = try #require(source.page(at: 0))
        sourcePage.rotation = 90
        let turned = try #require(source.dataRepresentation())

        let document = await reader.read(name: "turned.pdf", data: turned)
        let read = try #require(document.pages.first).text
        #expect(read.size == CGSize(width: 792, height: 612))
        let expected = try Self.wordsAsPDFKitPlacesThem(in: turned)
        #expect(!expected.isEmpty)
        #expect(Self.unmatched(read.words, against: expected) == [])
    }

    @Test func measuresFromTheCropBox() async throws {
        let original = try DevSet.data("pdf/w2-grid-01.pdf")
        let source = try #require(PDFDocument(data: original))
        let sourcePage = try #require(source.page(at: 0))
        sourcePage.setBounds(CGRect(x: 36, y: 36, width: 540, height: 720), for: .cropBox)
        let cropped = try #require(source.dataRepresentation())

        let document = await reader.read(name: "cropped.pdf", data: cropped)
        let read = try #require(document.pages.first).text
        #expect(read.size == CGSize(width: 540, height: 720))
        let expected = try Self.wordsAsPDFKitPlacesThem(in: cropped)
        #expect(!expected.isEmpty)
        #expect(Self.unmatched(read.words, against: expected) == [])
    }

    @Test @MainActor func masksAnSSNInATextLayer() async throws {
        let renderer = UIGraphicsPDFRenderer(bounds: CGRect(x: 0, y: 0, width: 612, height: 792))
        let font = try #require(UIFont(name: "Helvetica", size: 12))
        let data = renderer.pdfData { context in
            context.beginPage()
            ("SSN 000-12-3456 SAMPLE TEST NOTE" as NSString).draw(at: CGPoint(x: 72, y: 72), withAttributes: [.font: font])
        }
        let document = await reader.read(name: "ssn.pdf", data: data)
        let page = try #require(document.pages.first)
        #expect(page.text.source == .pdfText)
        let words = page.text.words.map(\.text)
        #expect(words.contains("XXX-XX-3456"), "words read: \(words)")
        #expect(!words.contains { $0.contains("000-12") }, "words read: \(words)")
    }

    // MARK: A PDF that is only a picture

    @Test func readsAPDFWithoutATextLayerFromAPicture() async throws {
        let picture = try Self.render(pdf: DevSet.data("pdf/w2-grid-01.pdf"), dpi: 150)
        let scanned = try Self.makePDF(pages: 1, image: picture)
        let document = await reader.read(name: "scanned.pdf", data: scanned)
        let page = try #require(document.pages.first)
        #expect(page.text.source == .vision)
        #expect(page.text.unit == .pt)
        #expect(page.text.size == CGSize(width: 612, height: 792))
        #expect(page.jpeg != nil, "a page read from a picture keeps it")

        let manifest = try DevSet.manifest()
        let entry = try #require(manifest.documents.first { $0.id == "w2-grid-01" })
        var found = 0
        var total = 0
        for form in entry.forms ?? [] {
            for (field, places) in form.regions where RegionCategory(key: field) == .amount {
                for place in places {
                    total += 1
                    if Matching.read(page.text.words, inside: Matching.area(of: place.bbox)).text == place.text { found += 1 }
                }
            }
        }
        #expect(total > 0)
        #expect(found * 100 >= total * 95, "amounts found in the picture: \(found) of \(total)")
    }

    // MARK: Pictures

    @Test func readsAPictureFromItsPixels() async throws {
        let manifest = try DevSet.manifest()
        let entry = try #require(manifest.documents.first { $0.id == "w2-grid-01-folded-photo" })
        let width = try #require(entry.width)
        let height = try #require(entry.height)
        let data = try DevSet.data(entry.file)
        let document = await reader.read(name: "photo.jpg", data: data)
        #expect(document.refusal == nil)
        #expect(document.kind == .image)
        #expect(document.pdf == nil)
        let page = try #require(document.pages.first)
        #expect(page.text.unit == .px)
        #expect(page.text.source == .vision)
        #expect(page.text.size == CGSize(width: width, height: height))
        #expect(page.jpeg != nil)
        #expect(page.text.words.count > 50)
    }

    @Test func readsAPictureUprightWhateverItsOrientationTag() async throws {
        let sideways = try Self.encode(Self.whiteImage(width: 200, height: 100), as: .jpeg, properties: [kCGImagePropertyOrientation: 6])
        let document = await reader.read(name: "sideways.jpg", data: sideways)
        let page = try #require(document.pages.first)
        #expect(page.text.size == CGSize(width: 100, height: 200), "orientation 6 turns the picture a quarter turn")
    }

    @Test func shrinksALargePictureToFourThousandAndNinetySixPixels() async throws {
        let wide = try Self.encode(Self.whiteImage(width: 5000, height: 100), as: .png)
        let document = await reader.read(name: "wide.png", data: wide)
        let page = try #require(document.pages.first)
        #expect(page.text.size.width == 4096)
    }

    @Test func doesNotEnlargeASmallPicture() async throws {
        let small = try Self.encode(Self.whiteImage(width: 300, height: 200), as: .png)
        let document = await reader.read(name: "small.png", data: small)
        let page = try #require(document.pages.first)
        #expect(page.text.size == CGSize(width: 300, height: 200))
    }

    @Test func readsTheImagesOfAScanAsPages() async throws {
        let images = [try Self.whiteImage(width: 300, height: 400), try Self.whiteImage(width: 320, height: 420)]
        let document = await reader.read(scanNamed: "Scan 1", images: images)
        #expect(document.refusal == nil)
        #expect(document.kind == .scan)
        #expect(document.name == "Scan 1")
        #expect(document.pages.map(\.text.page) == [1, 2])
        #expect(document.pages.map(\.text.size) == [CGSize(width: 300, height: 400), CGSize(width: 320, height: 420)])
        #expect(document.pages.allSatisfy { $0.text.unit == .px && $0.text.source == .vision && $0.jpeg != nil })
    }

    // MARK: Splitting text into words

    @Test func splitsAVisionLineIntoWordsAtSpaces() {
        let line = "TEST  FERN CO 20 "
        #expect(VisionTextReader.wordRanges(in: line).map { String(line[$0]) } == ["TEST", "FERN", "CO", "20"])
        #expect(VisionTextReader.wordRanges(in: "   ").isEmpty)
        #expect(VisionTextReader.wordRanges(in: "").isEmpty)
    }

    @Test func splitsAPDFsTextAtAnyWhiteSpace() {
        let text = "A B\nC\t\u{00A0}D  82,965.02\r\n" as NSString
        #expect(PDFTextReader.wordRanges(in: text).map { text.substring(with: $0) } == ["A", "B", "C", "D", "82,965.02"])
        #expect(PDFTextReader.nonSpaceCount(in: text) == 13)
        #expect(PDFTextReader.wordRanges(in: "" as NSString).isEmpty)
    }

    // MARK: Helpers

    /// The words of the first page as PDFKit places them, through its own transform from the page
    /// to the displayed page (rotation and crop box): what the reader's positions must equal.
    private static func wordsAsPDFKitPlacesThem(in data: Data) throws -> [(text: String, box: CGRect)] {
        let document = try #require(PDFDocument(data: data))
        let page = try #require(document.page(at: 0))
        let crop = page.bounds(for: .cropBox)
        let transform = page.transform(for: .cropBox)
        let text = (page.string ?? "") as NSString
        return PDFTextReader.wordRanges(in: text).compactMap { range in
            guard let selection = page.selection(for: range) else { return nil }
            let bounds = selection.bounds(for: page)
            guard !bounds.isEmpty, crop.contains(CGPoint(x: bounds.midX, y: bounds.midY)) else { return nil }
            return (text.substring(with: range), bounds.applying(transform))
        }
    }

    /// The words that have no counterpart (same text, same box within 0.02 points) among
    /// `expected`, and the expected words left over. Empty when the two agree one for one.
    private static func unmatched(_ words: [Word], against expected: [(text: String, box: CGRect)]) -> [String] {
        var remaining = expected
        var failures: [String] = []
        for word in words {
            if let index = remaining.firstIndex(where: { $0.text == word.text && close($0.box, word.box) }) {
                remaining.remove(at: index)
            } else {
                failures.append("read \(word.text) at \(word.box)")
            }
        }
        return failures + remaining.map { "missing \($0.text) at \($0.box)" }
    }

    private static func close(_ a: CGRect, _ b: CGRect) -> Bool {
        abs(a.minX - b.minX) <= 0.02 && abs(a.minY - b.minY) <= 0.02 && abs(a.width - b.width) <= 0.02 && abs(a.height - b.height) <= 0.02
    }

    /// A PDF of letter pages: blank, or each with `image` filling it; locked with `password` when
    /// one is given.
    private static func makePDF(pages: Int, password: String? = nil, image: CGImage? = nil) throws -> Data {
        let data = NSMutableData()
        let consumer = try #require(CGDataConsumer(data: data as CFMutableData))
        var box = CGRect(x: 0, y: 0, width: 612, height: 792)
        var info: [CFString: Any] = [:]
        if let password {
            info[kCGPDFContextUserPassword] = password
            info[kCGPDFContextOwnerPassword] = password
        }
        let created = CGContext(consumer: consumer, mediaBox: &box, info as CFDictionary)
        let context = try #require(created)
        for _ in 0 ..< pages {
            context.beginPDFPage(nil)
            if let image { context.draw(image, in: box) }
            context.endPDFPage()
        }
        context.closePDF()
        return data as Data
    }

    /// The first page of a PDF drawn on white at `dpi`.
    private static func render(pdf data: Data, dpi: Double) throws -> CGImage {
        let provider = try #require(CGDataProvider(data: data as CFData))
        let document = try #require(CGPDFDocument(provider))
        let page = try #require(document.page(at: 1))
        let box = page.getBoxRect(.mediaBox)
        let scale = dpi / 72
        let space = try #require(CGColorSpace(name: CGColorSpace.sRGB))
        let context = try #require(CGContext(
            data: nil, width: Int(box.width * scale), height: Int(box.height * scale), bitsPerComponent: 8, bytesPerRow: 0,
            space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ))
        context.setFillColor(CGColor(srgbRed: 1, green: 1, blue: 1, alpha: 1))
        context.fill(CGRect(x: 0, y: 0, width: context.width, height: context.height))
        context.scaleBy(x: scale, y: scale)
        context.drawPDFPage(page)
        return try #require(context.makeImage())
    }

    private static func whiteImage(width: Int, height: Int) throws -> CGImage {
        let space = try #require(CGColorSpace(name: CGColorSpace.sRGB))
        let context = try #require(CGContext(
            data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
            space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ))
        context.setFillColor(CGColor(srgbRed: 1, green: 1, blue: 1, alpha: 1))
        context.fill(CGRect(x: 0, y: 0, width: width, height: height))
        return try #require(context.makeImage())
    }

    private static func encode(_ image: CGImage, as type: UTType, properties: [CFString: Any] = [:]) throws -> Data {
        let data = NSMutableData()
        let destination = try #require(CGImageDestinationCreateWithData(data as CFMutableData, type.identifier as CFString, 1, nil))
        CGImageDestinationAddImage(destination, image, properties as CFDictionary)
        try #require(CGImageDestinationFinalize(destination), "the picture could not be encoded")
        return data as Data
    }
}
