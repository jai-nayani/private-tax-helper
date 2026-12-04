// T-MOB-03 (D-120 b): reads a file, or the pages of a scan, into pages of words with their
// positions. A PDF with a text layer is read from it; anything else is read from a picture with
// Vision. Every page's words go through the SSN mask before the page is returned. All of it runs
// in memory: nothing is written to disk, logged or sent. Not reviewed or endorsed by the IRS.
import CoreGraphics
import Foundation
import ImageIO
import PDFKit
import UniformTypeIdentifiers

struct DocumentReader: Sendable {
    /// A file over this size is refused, unread.
    static let maxBytes = 50 * 1024 * 1024
    /// A document over this many pages is refused.
    static let maxPages = 50
    /// The longest side of a page picture, in pixels.
    static let maxPixels = 4096
    /// A PDF page with fewer non-space characters than this has no usable text layer.
    static let pdfTextMinimumCharacters = 20
    /// The resolution a PDF page without a text layer is drawn at for Vision.
    static let visionDPI = 200.0
    static let jpegQuality = 0.85

    /// Reads a file the user chose. A file that cannot be read comes back as a document with its
    /// refusal and no pages: it is listed, never dropped.
    func read(name: String, data: Data) async -> ReadDocument {
        let listedAs = DocumentKind.listed(fileNamed: name)
        guard data.count <= Self.maxBytes else { return .refused(name: name, kind: listedAs, because: .fileTooLarge) }
        switch FileKind.sniff(data) {
        case .pdf: return await readPDF(name: name, data: data)
        case .image: return await readImage(name: name, data: data)
        case nil: return .refused(name: name, kind: listedAs, because: .fileNotSupported)
        }
    }

    /// Reads the pages of a camera scan. The images must already be upright and no larger than
    /// `maxPixels` on their longest side.
    func read(scanNamed name: String, images: [CGImage]) async -> ReadDocument {
        guard !images.isEmpty else { return .refused(name: name, kind: .scan, because: .noPages) }
        guard images.count <= Self.maxPages else { return .refused(name: name, kind: .scan, because: .tooManyPages) }
        var pages: [ReadPage] = []
        for (index, image) in images.enumerated() {
            guard let page = await readPicture(image, number: index + 1) else {
                return .refused(name: name, kind: .scan, because: .fileUnreadable)
            }
            pages.append(page)
        }
        return ReadDocument(name: name, kind: .scan, pages: pages, pdf: nil, refusal: nil)
    }

    // MARK: PDF

    private func readPDF(name: String, data: Data) async -> ReadDocument {
        guard let document = PDFDocument(data: data) else { return .refused(name: name, kind: .pdf, because: .fileUnreadable) }
        guard !document.isLocked else { return .refused(name: name, kind: .pdf, because: .pdfLocked) }
        let count = document.pageCount
        guard count > 0 else { return .refused(name: name, kind: .pdf, because: .noPages) }
        // Checked before any page is read.
        guard count <= Self.maxPages else { return .refused(name: name, kind: .pdf, because: .tooManyPages) }

        var pages: [ReadPage] = []
        for index in 0 ..< count {
            guard let page = document.page(at: index), let reading = PDFTextReader().read(page, number: index + 1) else {
                return .refused(name: name, kind: .pdf, because: .fileUnreadable)
            }
            switch reading {
            case .text(let text):
                pages.append(ReadPage(text: Self.masked(text), jpeg: nil))
            case .picture(let picture):
                guard let read = await readDrawnPage(picture, number: index + 1) else {
                    return .refused(name: name, kind: .pdf, because: .fileUnreadable)
                }
                pages.append(read)
            }
        }
        return ReadDocument(name: name, kind: .pdf, pages: pages, pdf: data, refusal: nil)
    }

    /// A PDF page that had no text layer, read from its picture. Vision's boxes are in pixels;
    /// they are turned back into points of the displayed page.
    private func readDrawnPage(_ picture: PDFTextReader.Picture, number: Int) async -> ReadPage? {
        guard let jpeg = PageImage.jpeg(of: picture.image, quality: Self.jpegQuality) else { return nil }
        let words = await Self.visionWords(in: picture.image).map { word in
            Word(
                text: word.text,
                box: CGRect(
                    x: word.box.minX / picture.scaleX, y: word.box.minY / picture.scaleY,
                    width: word.box.width / picture.scaleX, height: word.box.height / picture.scaleY
                ),
                confidence: word.confidence
            )
        }
        let text = PageText(page: number, size: picture.size, unit: .pt, source: .vision, words: ReadingOrder.sorted(words))
        return ReadPage(text: Self.masked(text), jpeg: jpeg)
    }

    // MARK: Pictures

    private func readImage(name: String, data: Data) async -> ReadDocument {
        guard let image = PageImage.upright(data, maxPixels: Self.maxPixels), let page = await readPicture(image, number: 1) else {
            return .refused(name: name, kind: .image, because: .fileUnreadable)
        }
        return ReadDocument(name: name, kind: .image, pages: [page], pdf: nil, refusal: nil)
    }

    /// One picture as one page, in pixels.
    private func readPicture(_ image: CGImage, number: Int) async -> ReadPage? {
        guard let jpeg = PageImage.jpeg(of: image, quality: Self.jpegQuality) else { return nil }
        let words = await Self.visionWords(in: image)
        let size = CGSize(width: image.width, height: image.height)
        let text = PageText(page: number, size: size, unit: .px, source: .vision, words: ReadingOrder.sorted(words))
        return ReadPage(text: Self.masked(text), jpeg: jpeg)
    }

    /// The words Vision finds in a picture. When Vision fails, the page has no words: it is kept
    /// with zero words, and the screen shows "no text found" for it.
    private static func visionWords(in image: CGImage) async -> [Word] {
        do {
            return try await VisionTextReader.words(in: image)
        } catch {
            return []
        }
    }

    private static func masked(_ text: PageText) -> PageText {
        PageText(page: text.page, size: text.size, unit: text.unit, source: text.source, words: SSNMask.apply(text.words))
    }
}

/// Pictures of pages, in memory.
enum PageImage {
    /// The first image of a file, upright (its orientation applied) and no larger than
    /// `maxPixels` on its longest side. Never enlarged: the limit is the smaller of `maxPixels`
    /// and the image's own longest side. Nil when ImageIO cannot decode it.
    static func upright(_ data: Data, maxPixels: Int) -> CGImage? {
        guard let source = CGImageSourceCreateWithData(data as CFData, nil),
              let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
              let width = properties[kCGImagePropertyPixelWidth] as? Int,
              let height = properties[kCGImagePropertyPixelHeight] as? Int
        else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: min(maxPixels, max(width, height)),
            kCGImageSourceShouldCacheImmediately: true,
        ]
        return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
    }

    /// A JPEG of `image`, in memory.
    static func jpeg(of image: CGImage, quality: Double) -> Data? {
        let data = NSMutableData()
        guard let destination = CGImageDestinationCreateWithData(data as CFMutableData, UTType.jpeg.identifier as CFString, 1, nil) else { return nil }
        CGImageDestinationAddImage(destination, image, [kCGImageDestinationLossyCompressionQuality: quality] as CFDictionary)
        guard CGImageDestinationFinalize(destination) else { return nil }
        return data as Data
    }
}
