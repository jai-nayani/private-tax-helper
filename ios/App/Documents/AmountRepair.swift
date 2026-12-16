// T-MOB-05j (D-130 u): on iOS 27, Apple's text recognition puts stray letters after some amounts
// in a picture, or in place of their last digit (`55974.49šźš`, `1851.3łą`); on iOS 26 it does
// not. Stripping them is unsafe, because the digit before them is often misread too. A second
// pass with the recognizer on the CPU puts them on different words, so each amount word with stray
// letters takes the text of the CPU pass's whole amount at the same place, when there is one; its
// box and confidence stay. A word with no such amount stays as it is, for the reading guard to
// refuse. Measured on the phone over 382 synthetic pictures outside the gate: 282 of 283
// replacements were the printed value. Not reviewed or endorsed by the IRS.
import CoreGraphics
import Foundation

enum AmountRepair {
    /// A replacement's box must overlap the word's by more than this share (intersection over union).
    static let minimumOverlap: CGFloat = 0.5

    /// Whether `text` holds an amount with stray letters: a digit, a point and a digit, and a
    /// character outside printable ASCII.
    static func hasStrayLetters(_ text: String) -> Bool {
        text.range(of: "[0-9]\\.[0-9]", options: .regularExpression) != nil
            && text.unicodeScalars.contains { $0.value < 0x20 || $0.value > 0x7E }
    }

    /// Whether `text` is a whole amount with two decimals and nothing else: an optional dollar
    /// sign, a digit, digits and commas, a point and two digits.
    static func isWholeAmount(_ text: String) -> Bool {
        text.range(of: "^\\$?[0-9][0-9,]*\\.[0-9]{2}$", options: .regularExpression) != nil
    }

    /// The area two boxes share, as a share of the area they cover together (0 to 1).
    static func overlap(_ a: CGRect, _ b: CGRect) -> CGFloat {
        let shared = a.intersection(b)
        guard !shared.isNull, shared.width > 0, shared.height > 0 else { return 0 }
        let both = shared.width * shared.height
        let union = a.width * a.height + b.width * b.height - both
        return union > 0 ? both / union : 0
    }

    /// Whether any word of `words` needs the CPU pass.
    static func needed(_ words: [Word]) -> Bool {
        words.contains { hasStrayLetters($0.text) }
    }

    /// `first` with each amount word with stray letters given the text of the whole amount of
    /// `other` whose box overlaps it most, by more than `minimumOverlap`. Every other word, and
    /// every box and confidence, stays as it is.
    static func repaired(_ first: [Word], from other: [Word]) -> [Word] {
        let candidates = other.filter { isWholeAmount($0.text) }
        return first.map { word in
            guard hasStrayLetters(word.text) else { return word }
            let best = candidates
                .map { (word: $0, share: overlap($0.box, word.box)) }
                .filter { $0.share > minimumOverlap }
                .max { $0.share < $1.share }
            guard let best else { return word }
            var fixed = word
            fixed.text = best.word.text
            return fixed
        }
    }
}
