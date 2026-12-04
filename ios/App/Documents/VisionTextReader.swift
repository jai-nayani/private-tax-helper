// T-MOB-03 (D-120 b): the words of a picture of a page, with their positions, from Apple's Vision
// text recognition. It runs on the device and sends nothing anywhere. The settings are the ones
// measured on the synthetic document set (tests/documents/dev): the default minimum text height
// (1/32 of the picture) misses small print, so it is lowered to 0.005. Not reviewed or endorsed
// by the IRS.
import CoreGraphics
import Foundation
import Vision

enum VisionTextReader {
    /// The words in `image`, each with its box in the image's pixels (origin at the bottom left)
    /// and the recognizer's confidence for the line it is in. A line is split into words at runs
    /// of spaces.
    static func words(in image: CGImage) async throws -> [Word] {
        var request = RecognizeTextRequest()
        request.recognitionLevel = .accurate
        request.usesLanguageCorrection = false
        request.recognitionLanguages = [Locale.Language(identifier: "en-US")]
        request.minimumTextHeightFraction = 0.005
        let observations = try await request.perform(on: image)

        let imageSize = CGSize(width: image.width, height: image.height)
        var words: [Word] = []
        for observation in observations {
            guard let line = observation.topCandidates(1).first else { continue }
            let text = line.string
            for range in wordRanges(in: text) {
                // A word the recognizer cannot place has no box to give.
                guard let placed = line.boundingBox(for: range) else { continue }
                words.append(Word(
                    text: String(text[range]),
                    box: placed.boundingBox.toImageCoordinates(imageSize, origin: .lowerLeft),
                    confidence: Double(line.confidence)
                ))
            }
        }
        return words
    }

    /// The ranges of the runs of characters between spaces.
    static func wordRanges(in text: String) -> [Range<String.Index>] {
        var ranges: [Range<String.Index>] = []
        var start: String.Index?
        var index = text.startIndex
        while index < text.endIndex {
            if text[index] == " " {
                if let begin = start {
                    ranges.append(begin ..< index)
                    start = nil
                }
            } else if start == nil {
                start = index
            }
            index = text.index(after: index)
        }
        if let begin = start { ranges.append(begin ..< text.endIndex) }
        return ranges
    }
}
