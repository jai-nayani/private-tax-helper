// T-MOB-05h (D-130 q): the second look at a W-2's Box 12 codes in a picture. Apple Vision drops
// the single letter of a code (C, D, E, J) next to a Box 12 amount about 45% of the time on photos
// and scans; reading the row of the amount again, as an enlarged crop, finds it in about 80% of
// those cases. This file holds only the decisions: which amounts to look at again, and which of
// the words found in the crop to add. The cutting, enlarging and recognising are in
// `VisionTextReader`. All boxes are in the picture's pixels with the origin at the bottom left (as
// `Word.box` is). Nothing here leaves the device. Not reviewed or endorsed by the IRS.
import CoreGraphics
import Foundation

enum BoxTwelveSecondLook {
    /// The enlargements tried for each crop, in order.
    static let scales: [CGFloat] = [2, 3]

    /// An amount to look at again, and the part of the picture to cut for it.
    struct Target: Equatable {
        let amount: Word
        /// In the picture's pixels, whole numbers, inside the picture.
        let region: CGRect
    }

    /// The Box 12 amounts in `words` that have no code letter beside them: an amount with a
    /// "12a" to "12d" label to its left (less than 30 heights away, within 3 heights up or down)
    /// and no one or two capital letters just to its left. One target per amount, in the order of
    /// `words`.
    static func targets(in words: [Word], imageSize: CGSize) -> [Target] {
        let labels = words.filter { matches(trimmed($0.text), "^12[a-dA-D]$") }
        guard !labels.isEmpty else { return [] }
        let codes = words.filter { matches(trimmed($0.text), "^[A-Z]{1,2}$") }
        var targets: [Target] = []
        for amount in words where isAmount(amount.text) {
            let box = amount.box
            let height = box.height
            let hasLabel = labels.contains { label in
                label.box.maxX <= box.minX + 5
                    && box.minX - label.box.maxX < 30 * height
                    && abs(label.box.midY - box.midY) < 3 * height
            }
            guard hasLabel else { continue }
            let hasCode = codes.contains { code in
                code.box.maxX <= box.minX + 5
                    && box.minX - code.box.maxX < 4 * height
                    && abs(code.box.midY - box.midY) < 0.6 * height
            }
            if hasCode { continue }
            let x0 = max(0, box.minX - 12 * height).rounded(.down)
            let x1 = min(imageSize.width, box.maxX + 10).rounded(.up)
            let y0 = max(0, box.minY - 0.5 * height).rounded(.down)
            let y1 = min(imageSize.height, box.maxY + 0.5 * height).rounded(.up)
            targets.append(Target(
                amount: amount,
                region: CGRect(x: x0, y: y0, width: x1 - x0, height: y1 - y0)
            ))
        }
        return targets
    }

    /// The words to add from one crop. `found` are the words recognised in the crop enlarged by
    /// `scale`, with their boxes in the enlarged crop's pixels. Each is mapped back into the
    /// picture and kept only when it is one or two capital letters, stands left of the amount on
    /// its row, and is not already in `existing` (or kept earlier in this call) at about the same
    /// place. The kept words come in the order of `found`.
    static func added(from found: [Word], target: Target, scale: CGFloat, existing: [Word]) -> [Word] {
        let amount = target.amount.box
        let region = target.region
        let near = 0.6 * amount.height
        var kept: [Word] = []
        for word in found {
            let text = trimmed(word.text)
            guard matches(text, "^[A-Z]{1,2}$") else { continue }
            let box = CGRect(
                x: region.minX + word.box.minX / scale,
                y: region.minY + word.box.minY / scale,
                width: word.box.width / scale,
                height: word.box.height / scale
            )
            guard box.midX < amount.minX, abs(box.midY - amount.midY) < amount.height else { continue }
            let known = (existing + kept).contains { other in
                trimmed(other.text) == text
                    && abs(other.box.midX - box.midX) <= near
                    && abs(other.box.midY - box.midY) <= near
            }
            if known { continue }
            kept.append(Word(text: text, box: box, confidence: word.confidence))
        }
        return kept
    }

    /// An amount as a Box 12 amount is printed: digits, a point and two decimals, with any "$",
    /// commas and spaces left out.
    private static func isAmount(_ text: String) -> Bool {
        let bare = text.filter { $0 != "$" && $0 != "," && !$0.isWhitespace }
        return matches(bare, "^[0-9]{1,10}\\.[0-9]{2}$")
    }

    private static func trimmed(_ text: String) -> String {
        text.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private static func matches(_ text: String, _ pattern: String) -> Bool {
        text.range(of: pattern, options: .regularExpression) != nil
    }
}
