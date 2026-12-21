// T-MOB-03 (D-120 b): the words of a PDF page, with their positions, from the PDF's own text
// layer through Apple's PDFKit. A page whose text layer is missing or nearly empty (a scan saved
// as a PDF) is instead drawn as a picture, for the Vision reader. Positions are in PDF points,
// measured from the bottom-left corner of the page as displayed: the crop box, turned by the
// page's rotation. Not reviewed or endorsed by the IRS.
import CoreGraphics
import Foundation
import PDFKit

struct PDFTextReader: Sendable {
    /// A page that has no usable text layer, drawn as the displayed page for Vision.
    struct Picture: Sendable {
        let image: CGImage
        /// The displayed page, in points.
        let size: CGSize
        /// Pixels per point, along each side.
        let scaleX: CGFloat
        let scaleY: CGFloat
    }

    enum Reading: Sendable {
        /// The text layer was used: its words, in the displayed page's points.
        case text(PageText)
        /// There was no usable text layer.
        case picture(Picture)
    }

    /// Reads one page, counting from 1 as `number`. Nil when the page cannot be read or drawn
    /// (the document is then listed as unreadable).
    func read(_ page: PDFPage, number: Int) -> Reading? {
        let crop = page.bounds(for: .cropBox)
        let rotation = page.rotation
        let size = PageGeometry.displaySize(crop.size, rotation: rotation)

        let text = (page.string ?? "") as NSString
        if Self.nonSpaceCount(in: text) >= DocumentReader.pdfTextMinimumCharacters {
            let words = Self.words(on: page, text: text, crop: crop, rotation: rotation)
            return .text(PageText(page: number, size: size, unit: .pt, source: .pdfText, words: ReadingOrder.sorted(words)))
        }
        return Self.picture(of: page, crop: crop, rotation: rotation, size: size).map(Reading.picture)
    }

    // MARK: The text layer

    /// The number of UTF-16 units of `text` that are not white space.
    static func nonSpaceCount(in text: NSString) -> Int {
        let whitespace = CharacterSet.whitespacesAndNewlines
        return (0 ..< text.length).reduce(0) { count, index in
            isWhitespace(text.character(at: index), in: whitespace) ? count : count + 1
        }
    }

    /// The ranges of the maximal runs of units that are not white space.
    static func wordRanges(in text: NSString) -> [NSRange] {
        let whitespace = CharacterSet.whitespacesAndNewlines
        var ranges: [NSRange] = []
        var start: Int?
        for index in 0 ..< text.length {
            if isWhitespace(text.character(at: index), in: whitespace) {
                if let begin = start {
                    ranges.append(NSRange(location: begin, length: index - begin))
                    start = nil
                }
            } else if start == nil {
                start = index
            }
        }
        if let begin = start { ranges.append(NSRange(location: begin, length: text.length - begin)) }
        return ranges
    }

    /// A unit that is half of a surrogate pair is not white space.
    private static func isWhitespace(_ unit: unichar, in whitespace: CharacterSet) -> Bool {
        guard let scalar = Unicode.Scalar(unit) else { return false }
        return whitespace.contains(scalar)
    }

    /// The words of the page's text layer inside the crop box, turned to the displayed page. Each
    /// word is positioned by `selection(for:)` on its range in `page.string`: PDFKit's
    /// `characterBounds(at:)` does not line up with that string (14 of 319 regions right on the
    /// synthetic set; `selection(for:)` 319 of 319).
    private static func words(on page: PDFPage, text: NSString, crop: CGRect, rotation: Int) -> [Word] {
        let cropInPage = CGRect(origin: .zero, size: crop.size)
        var words: [Word] = []
        for range in wordRanges(in: text) {
            // A range PDFKit cannot select has no place to give, so it is not a word of the page.
            guard let selection = page.selection(for: range) else { continue }
            let lines = selection.selectionsByLine()
            if lines.count > 1 {
                for line in lines {
                    let string = (line.string ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
                    addWord(string, bounds: line.bounds(for: page), to: &words, crop: crop, inside: cropInPage, rotation: rotation)
                }
            } else {
                addWord(text.substring(with: range), bounds: selection.bounds(for: page), to: &words, crop: crop, inside: cropInPage, rotation: rotation)
            }
        }
        return words
    }

    /// Adds a word unless its bounds are empty or its centre is outside the crop box. `bounds`
    /// is in the page's own coordinates; the word is added in those of the displayed page.
    private static func addWord(_ string: String, bounds: CGRect, to words: inout [Word], crop: CGRect, inside cropInPage: CGRect, rotation: Int) {
        guard !string.isEmpty, !bounds.isEmpty else { return }
        let local = bounds.offsetBy(dx: -crop.minX, dy: -crop.minY)
        guard cropInPage.contains(CGPoint(x: local.midX, y: local.midY)) else { return }
        words.append(Word(text: string, box: PageGeometry.displayRect(local, rotation: rotation, pageSize: crop.size), confidence: 1))
    }

    // MARK: A page without a text layer

    /// Any page drawn as it is displayed, as for a page without a text layer (T-INT-06 cuts the
    /// confirm screen's crops from it).
    static func picture(of page: PDFPage) -> Picture? {
        let crop = page.bounds(for: .cropBox)
        let rotation = page.rotation
        return picture(of: page, crop: crop, rotation: rotation, size: PageGeometry.displaySize(crop.size, rotation: rotation))
    }

    /// The displayed page drawn on white, at 200 dpi but never beyond `DocumentReader.maxPixels`
    /// on its longest side, with the page's rotation applied so that the picture and the words
    /// read from it share one orientation.
    private static func picture(of page: PDFPage, crop: CGRect, rotation: Int, size: CGSize) -> Picture? {
        guard let drawable = page.pageRef, crop.width > 0, crop.height > 0 else { return nil }
        let longest = Double(max(crop.width, crop.height))
        let scale = min(DocumentReader.visionDPI / 72, Double(DocumentReader.maxPixels) / longest)
        let width = max(1, Int((Double(size.width) * scale).rounded()))
        let height = max(1, Int((Double(size.height) * scale).rounded()))
        guard let space = CGColorSpace(name: CGColorSpace.sRGB),
              let context = CGContext(
                  data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                  space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
              )
        else { return nil }

        // The rounding of the picture's size to whole pixels makes the scale a hair different
        // along each side; the words read from the picture are divided by the same numbers.
        let scaleX = CGFloat(width) / size.width
        let scaleY = CGFloat(height) / size.height
        context.setFillColor(CGColor(srgbRed: 1, green: 1, blue: 1, alpha: 1))
        context.fill(CGRect(x: 0, y: 0, width: width, height: height))
        // Each call applies to the point before the ones above it: crop box to the origin, then
        // turn, then scale to pixels.
        context.scaleBy(x: scaleX, y: scaleY)
        context.concatenate(PageGeometry.displayTransform(rotation: rotation, pageSize: crop.size))
        context.translateBy(x: -crop.minX, y: -crop.minY)
        context.drawPDFPage(drawable)
        guard let image = context.makeImage() else { return nil }
        return Picture(image: image, size: size, scaleX: scaleX, scaleY: scaleY)
    }
}
