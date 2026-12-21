// T-MOB-05b (D-129), moved here by T-MOB-06 (D-131): the text of a page as the reading model is
// given it. Exactly what gate G-RT measured: change nothing here without measuring again. Pure
// functions; nothing is written, logged or sent. Not reviewed or endorsed by the IRS.
import CoreGraphics
import Foundation

enum ModelPageText {
    /// The page's text as the model is given it: words on one line joined by a space, lines joined by
    /// a newline. "lines-gaps" also writes " | " where two words on one line are far apart.
    /// "lines-gaps-level" first turns the words so that the page's lines are level, then puts them in
    /// reading order again: a line that is tilted in a photo stays one line (D-129). Any other layout
    /// is nil. For "lines" and "lines-gaps" the words must already be in reading order.
    static func pageText(_ words: [Word], layout: String) -> String? {
        switch layout {
        case "lines": return joined(words, gaps: false)
        case "lines-gaps": return joined(words, gaps: true)
        case "lines-gaps-level": return joined(ReadingOrder.sorted(levelled(words)), gaps: true)
        default: return nil
        }
    }

    private static func joined(_ words: [Word], gaps: Bool) -> String {
        var text = ""
        for (index, word) in words.enumerated() {
            if index > 0 {
                let previous = words[index - 1]
                if ReadingOrder.sameLine(previous, word) {
                    let gap = word.box.minX - previous.box.maxX
                    let wide = gaps && gap > 1.5 * max(previous.box.height, word.box.height)
                    text += wide ? " | " : " "
                } else {
                    text += "\n"
                }
            }
            text += word.text
        }
        return text
    }

    /// The words turned about the page's origin by the tilt of its lines, so that the lines are level.
    /// The tilt is the median slope from each word to its nearest neighbour on its right (at most two
    /// heights away, and less than a height above or below); with fewer than 8 such pairs the words
    /// are returned as they are. A word keeps its width; its height loses what the tilt added to its
    /// box (the box of a tilted word is taller than the word by about its width times the tilt).
    static func levelled(_ words: [Word]) -> [Word] {
        var slopes: [Double] = []
        for word in words {
            var nearest: (gap: Double, slope: Double)?
            for other in words where other.box.minX > word.box.midX {
                let height = Double(max(word.box.height, other.box.height))
                let gap = Double(other.box.minX - word.box.maxX)
                let rise = Double(other.box.midY - word.box.midY)
                let run = Double(other.box.midX - word.box.midX)
                guard gap >= -height / 2, gap < 2 * height, abs(rise) < height, run > 0 else { continue }
                if let current = nearest, current.gap <= gap { continue }
                nearest = (gap, rise / run)
            }
            if let nearest { slopes.append(nearest.slope) }
        }
        guard slopes.count >= 8 else { return words }
        let tilt = atan(slopes.sorted()[slopes.count / 2])
        let (sine, cosine) = (sin(tilt), cos(tilt))
        return words.map { word in
            let x = Double(word.box.midX)
            let y = Double(word.box.midY)
            let width = Double(word.box.width)
            let height = max(Double(word.box.height) - width * abs(sine), Double(word.box.height) * 0.3)
            let centre = CGPoint(x: x * cosine + y * sine, y: -x * sine + y * cosine)
            return Word(
                text: word.text,
                box: CGRect(x: centre.x - width / 2, y: centre.y - height / 2, width: width, height: height),
                confidence: word.confidence
            )
        }
    }
}
