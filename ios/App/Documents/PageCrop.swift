// T-INT-06 (D-132 a): the part of a page the confirm screen shows beside a value, cut from the
// page picture (or the PDF page, drawn) that the app holds in memory, and served to the page at
// app://local/page-crop. What the reader masked stays masked: every word holding "XXX-XX-" is
// painted over, since the picture still shows the number (D-127 d). Nothing is written, logged or
// sent. Not reviewed or endorsed by the IRS.
import CoreGraphics
import Foundation
import ImageIO
import PDFKit

/// One crop asked for, from an address the app checks in every part.
struct CropRequest: Equatable, Sendable {
    let document: String
    /// Counts from 1.
    let page: Int
    /// In the page's unit, from the bottom-left corner of the page as displayed.
    let crop: CGRect
    /// The place to outline, in the same coordinates.
    let mark: CGRect?

    /// app://local/page-crop?document=d1&page=1&crop=x,y,w,h, with &mark=x,y,w,h or without. Any
    /// other name, a name twice or a number written any other way gives nil.
    static func parse(_ url: URL) -> CropRequest? {
        guard LocalAddress.path(of: url) == PageCrop.path,
              let items = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems
        else { return nil }
        var values: [String: String] = [:]
        for item in items {
            guard ["document", "page", "crop", "mark"].contains(item.name), values[item.name] == nil, let value = item.value else { return nil }
            values[item.name] = value
        }
        guard let document = BridgeMessage.documentID(values["document"]),
              let pageText = values["page"], isDigits(pageText), let page = Int(pageText), page >= 1, page <= 10_000,
              let crop = values["crop"].flatMap(rect)
        else { return nil }
        var mark: CGRect?
        if let text = values["mark"] {
            guard let found = rect(text) else { return nil }
            mark = found
        }
        return CropRequest(document: document, page: page, crop: crop, mark: mark)
    }

    private static func isDigits(_ text: String) -> Bool {
        !text.isEmpty && text.utf8.count <= 5 && text.utf8.allSatisfy { $0 >= 0x30 && $0 <= 0x39 }
    }

    /// "x,y,w,h": each up to five digits, with at most two after a point; width and height above 0.
    private static func rect(_ text: String) -> CGRect? {
        let parts = text.split(separator: ",", omittingEmptySubsequences: false)
        guard parts.count == 4 else { return nil }
        var numbers: [Double] = []
        for part in parts {
            let pieces = part.split(separator: ".", omittingEmptySubsequences: false)
            guard pieces.count <= 2, isDigits(String(pieces[0])) else { return nil }
            if pieces.count == 2 {
                guard isDigits(String(pieces[1])), pieces[1].utf8.count <= 2 else { return nil }
            }
            guard let number = Double(part) else { return nil }
            numbers.append(number)
        }
        guard numbers[2] > 0, numbers[3] > 0 else { return nil }
        return CGRect(x: numbers[0], y: numbers[1], width: numbers[2], height: numbers[3])
    }
}

enum CropAnswer: Equatable, Sendable {
    case jpeg(Data)
    case notFound
    case failed
}

enum PageCrop {
    static let path = "page-crop"
    /// The widest crop sent to the page, in pixels.
    static let maxWidth: CGFloat = 1200
    static let jpegQuality = 0.85
    /// What a word holding this is painted over with.
    static let mask = "XXX-XX-"

    /// `rect`, in the coordinates of a page of size `page` (origin bottom left), as whole pixels of
    /// a picture of size `image` (origin top left), cut to it; nil when nothing is left.
    static func pixelRect(_ rect: CGRect, page: CGSize, image: CGSize) -> CGRect? {
        guard page.width > 0, page.height > 0 else { return nil }
        let (sx, sy) = (image.width / page.width, image.height / page.height)
        // A hair of tolerance, so that 150.0000001 does not take one pixel more.
        let slack: CGFloat = 0.000_001
        let left = max(0, (rect.minX * sx + slack).rounded(.down))
        let top = max(0, ((page.height - rect.maxY) * sy + slack).rounded(.down))
        let right = min(image.width, (rect.maxX * sx - slack).rounded(.up))
        let bottom = min(image.height, ((page.height - rect.minY) * sy - slack).rounded(.up))
        guard right - left >= 1, bottom - top >= 1 else { return nil }
        return CGRect(x: left, y: top, width: right - left, height: bottom - top)
    }

    /// The crop of `image`, a picture of a page whose words are `text`, as a JPEG.
    static func jpeg(of image: CGImage, text: PageText, crop: CGRect, mark: CGRect?) -> Data? {
        let imageSize = CGSize(width: image.width, height: image.height)
        guard let pixels = pixelRect(crop, page: text.size, image: imageSize), let cut = image.cropping(to: pixels) else { return nil }
        let scale = min(1, maxWidth / pixels.width)
        let width = max(1, Int((pixels.width * scale).rounded()))
        let height = max(1, Int((pixels.height * scale).rounded()))
        guard let space = CGColorSpace(name: CGColorSpace.sRGB),
              let context = CGContext(
                  data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                  space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
              )
        else { return nil }
        context.draw(cut, in: CGRect(x: 0, y: 0, width: width, height: height))

        // Where a page rectangle lands in the output: its origin is the crop's bottom-left corner.
        let (sx, sy) = (imageSize.width / text.size.width, imageSize.height / text.size.height)
        let origin = CGPoint(x: pixels.minX / sx, y: text.size.height - pixels.maxY / sy)
        let outX = CGFloat(width) / pixels.width * sx
        let outY = CGFloat(height) / pixels.height * sy
        func output(_ rect: CGRect) -> CGRect {
            CGRect(x: (rect.minX - origin.x) * outX, y: (rect.minY - origin.y) * outY, width: rect.width * outX, height: rect.height * outY)
        }

        context.setFillColor(CGColor(srgbRed: 0.25, green: 0.25, blue: 0.25, alpha: 1))
        for word in text.words where word.text.contains(mask) {
            let grow = word.box.height * 0.1
            context.fill(output(word.box.insetBy(dx: -grow, dy: -grow)).integral)
        }
        if let mark {
            let grow = mark.height * 0.25
            let outline = output(mark.insetBy(dx: -grow, dy: -grow))
            context.setStrokeColor(CGColor(srgbRed: 0.04, green: 0.38, blue: 0.84, alpha: 1))
            context.setLineWidth(max(2, output(mark).height / 8))
            context.stroke(outline)
        }
        guard let result = context.makeImage() else { return nil }
        return PageImage.jpeg(of: result, quality: jpegQuality)
    }
}

/// Makes the crops, off the main thread. Keeps the picture of one page, the last one asked for,
/// so that a screen of crops from one page decodes it once.
actor PageCropper {
    private var held: (document: String, page: Int, image: CGImage)?

    func jpeg(_ request: CropRequest, page: ReadPage, pdf: Data?) -> Data? {
        guard let image = picture(document: request.document, page: page, pdf: pdf) else { return nil }
        return PageCrop.jpeg(of: image, text: page.text, crop: request.crop, mark: request.mark)
    }

    func forget() {
        held = nil
    }

    /// The page's own picture, or for a PDF page read from its text layer, the page drawn.
    private func picture(document: String, page: ReadPage, pdf: Data?) -> CGImage? {
        if let held, held.document == document, held.page == page.text.page { return held.image }
        let image: CGImage?
        if let jpeg = page.jpeg {
            image = CGImageSourceCreateWithData(jpeg as CFData, nil).flatMap { CGImageSourceCreateImageAtIndex($0, 0, nil) }
        } else {
            image = pdf.flatMap { PDFDocument(data: $0)?.page(at: page.text.page - 1) }.flatMap { PDFTextReader.picture(of: $0)?.image }
        }
        guard let image else { return nil }
        held = (document, page.text.page, image)
        return image
    }
}
