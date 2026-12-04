// T-MOB-03: what a file is, from its bytes and not from its name: a PDF, a picture iOS can
// decode, or neither. Not reviewed or endorsed by the IRS.
import Foundation
import ImageIO

enum FileKind: Equatable, Sendable {
    case pdf
    case image

    /// A PDF when "%PDF-" is in the first 1024 bytes (a few files have a short preamble), a
    /// picture when ImageIO can open it and finds at least one image, otherwise nil.
    static func sniff(_ data: Data) -> FileKind? {
        if data.prefix(1024).range(of: Data("%PDF-".utf8)) != nil { return .pdf }
        guard let source = CGImageSourceCreateWithData(data as CFData, nil), CGImageSourceGetCount(source) > 0 else { return nil }
        return .image
    }
}
