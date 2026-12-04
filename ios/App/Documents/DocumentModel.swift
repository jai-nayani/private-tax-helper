// T-MOB-03: the types a read document is made of: words with their positions on a page, the
// pages, the document, why a file was refused, and the errors the page can see. All of it is
// plain values held in memory only; nothing here is written anywhere. Not reviewed or endorsed
// by the IRS.
import CoreGraphics
import Foundation

/// What a page's width, height and word boxes are measured in.
enum PageUnit: String, Sendable {
    /// PDF points (1/72 inch): a page of a PDF.
    case pt
    /// Pixels: a photo or a scanned page.
    case px
}

/// Where a page's words came from.
enum TextSource: String, Sendable {
    /// The PDF's own text layer.
    case pdfText = "pdf-text"
    /// Apple's Vision text recognition, read from a picture of the page.
    case vision
}

/// One word and where it is.
struct Word: Equatable, Sendable {
    var text: String
    /// In the page's unit, with the origin at the bottom-left corner of the page as it is
    /// displayed (after the page's rotation).
    var box: CGRect
    /// 0 to 1. A word from a PDF's text layer is 1.
    var confidence: Double
}

/// The words of one page.
struct PageText: Equatable, Sendable {
    /// Counts from 1.
    let page: Int
    /// The page as displayed (after its rotation), in `unit`.
    let size: CGSize
    let unit: PageUnit
    let source: TextSource
    /// Top to bottom, then left to right (`ReadingOrder`).
    let words: [Word]
}

enum DocumentKind: String, Sendable {
    case pdf
    case image
    case scan

    /// The kind a file that was refused is listed as. The Files picker offers PDFs and pictures,
    /// so a name that does not end in .pdf is listed as a picture.
    static func listed(fileNamed name: String) -> DocumentKind {
        name.lowercased().hasSuffix(".pdf") ? .pdf : .image
    }
}

/// Why a file cannot be read. The web side has the sentence for each code.
enum Refusal: String, Error, Sendable, CaseIterable {
    case fileTooLarge = "FILE_TOO_LARGE"
    case fileNotSupported = "FILE_NOT_SUPPORTED"
    case fileUnreadable = "FILE_UNREADABLE"
    case pdfLocked = "PDF_LOCKED"
    case tooManyPages = "TOO_MANY_PAGES"
    case noPages = "NO_PAGES"
}

struct ReadPage: Sendable {
    let text: PageText
    /// The page as a picture (JPEG): for the pages of a photo or a scan, and for a PDF page that
    /// had no text layer and was read from a picture. Nil for a PDF page read from its text layer
    /// (the PDF itself is kept).
    let jpeg: Data?
}

struct ReadDocument: Sendable {
    let name: String
    let kind: DocumentKind
    let pages: [ReadPage]
    /// The PDF's bytes, for a PDF.
    let pdf: Data?
    /// Nil when the document was read. A refused document has no pages and no PDF.
    let refusal: Refusal?

    static func refused(name: String, kind: DocumentKind, because refusal: Refusal) -> ReadDocument {
        ReadDocument(name: name, kind: kind, pages: [], pdf: nil, refusal: refusal)
    }
}

/// What can go wrong between the page's request and the answer. The raw value is what the page
/// receives as the error.
enum DocumentError: String, Error, Sendable, CustomStringConvertible {
    case busy = "DOCUMENT_BUSY"
    case cancelled = "DOCUMENT_CANCELLED"
    case scanUnavailable = "DOCUMENT_SCAN_UNAVAILABLE"
    case scanFailed = "DOCUMENT_SCAN_FAILED"
    case noWindow = "DOCUMENT_NO_WINDOW"
    case notFound = "DOCUMENT_NOT_FOUND"
    case pageNotFound = "DOCUMENT_PAGE_NOT_FOUND"
    case refused = "DOCUMENT_REFUSED"

    var description: String { rawValue }
}

/// The order a page's words are listed in: top to bottom, then left to right. Words whose
/// vertical centres differ by less than half the smaller height are on one line.
enum ReadingOrder {
    static func sorted(_ words: [Word]) -> [Word] {
        let byHeight = words.sorted { $0.box.midY > $1.box.midY }
        var lines: [[Word]] = []
        for word in byHeight {
            if let last = lines.last?.last, sameLine(last, word) {
                lines[lines.count - 1].append(word)
            } else {
                lines.append([word])
            }
        }
        return lines.flatMap { line in line.sorted { $0.box.minX < $1.box.minX } }
    }

    /// Whether two words are on one line: centres closer than half the smaller height.
    static func sameLine(_ a: Word, _ b: Word) -> Bool {
        abs(a.box.midY - b.box.midY) < min(a.box.height, b.box.height) / 2
    }
}
