// T-MOB-03: a Social Security number is never passed on whole. The reader masks every number
// shaped like one, so what is stored and what reaches the page and the model shows at most its
// last four digits (BLUEPRINT). It looks inside a word ("000-12-3456", "000123456") and across
// the words of a line that recognition split ("000-12-" "3456"). Not reviewed or endorsed by the
// IRS.
import CoreGraphics
import Foundation

enum SSNMask {
    /// Words must be in reading order (`ReadingOrder.sorted`), so that the words of a line are
    /// next to each other. Words that are not part of a number shaped like an SSN are returned
    /// unchanged.
    static func apply(_ words: [Word]) -> [Word] {
        mergeAcrossWords(words.map(maskedWord))
    }

    // MARK: Inside one word

    /// "ddd-dd-dddd" and nine digits in a row, each not touching other digits, and not part of an
    /// amount ("123456789.00", "$123456789", "1,234,567.89") or a longer number.
    private static let patterns = [
        "(?<![0-9.,$])([0-9]{3})-([0-9]{2})-([0-9]{4})(?![0-9])",
        "(?<![0-9.,$])[0-9]{9}(?![0-9.,])",
    ]

    private static func maskedWord(_ word: Word) -> Word {
        var result = word
        result.text = maskedText(word.text)
        return result
    }

    private static func maskedText(_ text: String) -> String {
        let result = NSMutableString(string: text)
        for pattern in patterns {
            let expression = regularExpression(pattern)
            let matches = expression.matches(in: result as String, range: NSRange(location: 0, length: result.length))
            // From the end, so that earlier ranges stay valid while the text changes length.
            for match in matches.reversed() {
                let lastFour = String(result.substring(with: match.range).suffix(4))
                result.replaceCharacters(in: match.range, with: mask(lastFour))
            }
        }
        return result as String
    }

    private static func regularExpression(_ pattern: String) -> NSRegularExpression {
        do {
            return try NSRegularExpression(pattern: pattern)
        } catch {
            preconditionFailure("the pattern \(pattern) does not compile: \(error)")
        }
    }

    private static func mask(_ lastFour: String) -> String {
        "XXX-XX-" + lastFour
    }

    // MARK: Across the words of a line

    private static func mergeAcrossWords(_ words: [Word]) -> [Word] {
        var result: [Word] = []
        var index = 0
        while index < words.count {
            if let length = numberLength(at: index, in: words) {
                result.append(merged(words[index ..< index + length]))
                index += length
            } else {
                result.append(words[index])
                index += 1
            }
        }
        return result
    }

    /// How many words from `index` make up one number shaped like an SSN: 3, or 2, or nil.
    private static func numberLength(at index: Int, in words: [Word]) -> Int? {
        for length in [3, 2] where index + length <= words.count {
            let run = Array(words[index ..< index + length])
            guard onOneLine(run) else { continue }
            let texts = run.map(\.text)
            if isDashed(texts.joined()) { return length }
            if length == 3, isDigits(texts[0], count: 3), isDigits(texts[1], count: 2), isDigits(texts[2], count: 4) { return length }
        }
        return nil
    }

    /// Whether neighbouring words share a line (centres closer than half the smaller height) and
    /// sit close together (a gap under 1.5 times the smaller height).
    private static func onOneLine(_ run: [Word]) -> Bool {
        zip(run, run.dropFirst()).allSatisfy { left, right in
            let smaller = min(left.box.height, right.box.height)
            let gap = right.box.minX - left.box.maxX
            return abs(left.box.midY - right.box.midY) < smaller / 2 && gap < 1.5 * smaller
        }
    }

    private static func merged(_ run: ArraySlice<Word>) -> Word {
        let digits = run.map(\.text).joined().filter(\.isNumber)
        let box = run.dropFirst().reduce(run[run.startIndex].box) { $0.union($1.box) }
        let confidence = run.map(\.confidence).min() ?? 0
        return Word(text: mask(String(digits.suffix(4))), box: box, confidence: confidence)
    }

    /// Exactly "ddd-dd-dddd" in ASCII digits.
    private static func isDashed(_ text: String) -> Bool {
        let parts = text.split(separator: "-", omittingEmptySubsequences: false)
        return parts.count == 3 && isDigits(parts[0], count: 3) && isDigits(parts[1], count: 2) && isDigits(parts[2], count: 4)
    }

    private static func isDigits(_ text: some StringProtocol, count: Int) -> Bool {
        text.utf8.count == count && text.utf8.allSatisfy { $0 >= 0x30 && $0 <= 0x39 }
    }
}
