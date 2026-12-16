// T-MOB-03 (D-120 b): the words of a picture of a page, with their positions, from Apple's Vision
// text recognition. It runs on the device and sends nothing anywhere. The settings are the ones
// measured on the synthetic document set (tests/documents/dev): the default minimum text height
// (1/32 of the picture) misses small print, so it is lowered to 0.005. T-MOB-05h (D-130 q): Vision
// often drops the single letter of a Box 12 code next to its amount in a picture, so the row of
// each Box 12 amount that has no code beside it is read a second time as an enlarged crop, and
// the capital letters found there, left of the amount, are added (`BoxTwelveSecondLook`). The
// crops stay in memory. T-MOB-05j (D-130 u): on iOS 27 the recognizer puts stray letters on some
// amounts; when the first pass has any, the picture is read again with the recognizer on the CPU,
// and each such word takes the CPU pass's whole amount at the same place (`AmountRepair`), before
// the second look. Not reviewed or endorsed by the IRS.
import CoreGraphics
import CoreML
import Foundation
import Vision

enum VisionTextReader {
    /// The words in `image`, each with its box in the image's pixels (origin at the bottom left)
    /// and the recognizer's confidence for the line it is in. A line is split into words at runs
    /// of spaces. When the first pass has amount words with stray letters, the picture is read
    /// again on the CPU and those words take its whole amounts at the same place (D-130 u). Then
    /// the row of each Box 12 amount that has no code letter beside it is read again as a crop
    /// enlarged 2 and 3 times, and the code letters found there are added (D-130 q).
    static func words(in image: CGImage) async throws -> [Word] {
        var first = try await recognise(image)
        if AmountRepair.needed(first) {
            try Task.checkCancellation()
            // Deliberately not an error, as for the second look below: the CPU pass only mends
            // words, so if it fails the first pass stands and the guard refuses what it cannot find.
            if let cpu = try? await recognise(image, onCPU: true) {
                first = AmountRepair.repaired(first, from: cpu)
            }
        }
        var all = first
        let size = CGSize(width: image.width, height: image.height)
        for target in BoxTwelveSecondLook.targets(in: first, imageSize: size) {
            try Task.checkCancellation()
            // A target's region has its origin at the bottom left, a CGImage's crop at the top left.
            let region = target.region
            let cut = CGRect(
                x: region.minX,
                y: CGFloat(image.height) - region.maxY,
                width: region.width,
                height: region.height
            )
            // The one place a failure is deliberately not an error: the second look only adds
            // words, so a crop that cannot be cut, enlarged or recognised adds none and the first
            // pass stands.
            guard let crop = image.cropping(to: cut) else { continue }
            for scale in BoxTwelveSecondLook.scales {
                guard let enlarged = enlarge(crop, by: scale) else { continue }
                let found = try? await recognise(enlarged)
                all += BoxTwelveSecondLook.added(from: found ?? [], target: target, scale: scale, existing: all)
            }
        }
        return all
    }

    /// One pass of Vision over `image`: the words with their boxes in its pixels. With `onCPU`,
    /// both of the recognizer's stages run on the CPU (D-130 u); otherwise Vision chooses.
    private static func recognise(_ image: CGImage, onCPU: Bool = false) async throws -> [Word] {
        var request = RecognizeTextRequest()
        request.recognitionLevel = .accurate
        request.usesLanguageCorrection = false
        request.recognitionLanguages = [Locale.Language(identifier: "en-US")]
        request.minimumTextHeightFraction = 0.005
        if onCPU, let cpu = MLComputeDevice.allComputeDevices.first(where: { if case .cpu = $0 { true } else { false } }) {
            request.setComputeDevice(cpu, for: .main)
            request.setComputeDevice(cpu, for: .postProcessing)
        }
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

    /// `image` drawn `scale` times as large on white, with smooth interpolation.
    private static func enlarge(_ image: CGImage, by scale: CGFloat) -> CGImage? {
        let width = Int((CGFloat(image.width) * scale).rounded())
        let height = Int((CGFloat(image.height) * scale).rounded())
        guard width > 0, height > 0,
              let space = CGColorSpace(name: CGColorSpace.sRGB),
              let context = CGContext(
                  data: nil,
                  width: width,
                  height: height,
                  bitsPerComponent: 8,
                  bytesPerRow: 0,
                  space: space,
                  bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
              )
        else { return nil }
        let whole = CGRect(x: 0, y: 0, width: width, height: height)
        context.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
        context.fill(whole)
        context.interpolationQuality = .high
        context.draw(image, in: whole)
        return context.makeImage()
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
