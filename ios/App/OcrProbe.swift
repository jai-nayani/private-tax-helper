// D-130 t: a diagnosis for Debug builds only. On the iPhone (iOS 27), Apple's text recognition puts
// stray letters after some amounts or in place of their last digit; on the Simulator (iOS 26) it
// does not. This reads the synthetic pictures copied into Documents/ocr-probe/in with the app's
// settings and with variants of them, and saves the words and times of each pass in
// Documents/ocr-probe/out-<tag>, one file per picture, for the Mac to compare. The tag is the
// argument after -ocr-probe. The first pass only, without the Box 12 second look; with the tag
// "reader", the app's settings and then the app's whole reader (T-MOB-05j). Synthetic data only.
// Not reviewed or endorsed by the IRS.
#if DEBUG
import CoreGraphics
import CoreML
import Foundation
import OSLog
import UIKit
import Vision

enum OcrProbe {
    private static let log = Logger(subsystem: "PrivateTaxHelper", category: "OcrProbe")

    struct Pass: Encodable {
        let variant: String
        let milliseconds: Double
        let words: [GateRun.WordRecord]
        let error: String?
    }

    struct Picture: Encodable {
        let file: String
        let pixels: [Int]
        let passes: [Pass]
        let error: String?
    }

    struct Summary: Encodable {
        let variants: [String]
        let defaultAutomaticallyDetectsLanguage: Bool
        let defaultUsesLanguageCorrection: Bool
        let defaultRecognitionLanguages: [String]
        let supportedRecognitionLanguages: [String]
        let iOS: String
        let pictures: Int
        let finished: String
    }

    /// The app's settings (VisionTextReader) and the variants tried against them.
    static let variants: [(name: String, change: @Sendable (inout RecognizeTextRequest) -> Void)] = [
        ("app", { _ in }),
        ("no-auto-language", { $0.automaticallyDetectsLanguage = false }),
        ("language-correction", { $0.usesLanguageCorrection = true }),
        ("cpu-both-stages", { request in
            guard let cpu = MLComputeDevice.allComputeDevices.first(where: { if case .cpu = $0 { true } else { false } }) else { return }
            request.setComputeDevice(cpu, for: .main)
            request.setComputeDevice(cpu, for: .postProcessing)
        }),
    ]

    /// Runs the probe off the main thread, with the screen kept on while it runs.
    static func runAndSave() {
        Task.detached(priority: .userInitiated) {
            await MainActor.run { UIApplication.shared.isIdleTimerDisabled = true }
            await execute()
            await MainActor.run { UIApplication.shared.isIdleTimerDisabled = false }
            log.notice("ocr-probe finished")
        }
    }

    private static func tag() -> String {
        let arguments = ProcessInfo.processInfo.arguments
        guard let index = arguments.firstIndex(of: "-ocr-probe"), index + 1 < arguments.count,
              arguments[index + 1].allSatisfy({ $0.isLetter || $0.isNumber || $0 == "-" })
        else { return "1" }
        return arguments[index + 1]
    }

    private static func execute() async {
        let root = URL.documentsDirectory.appending(path: "ocr-probe")
        let input = root.appending(path: "in")
        let probeTag = tag()
        let output = root.appending(path: "out-" + probeTag)
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        do {
            try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        } catch {
            log.error("ocr-probe: no output folder: \(error.localizedDescription, privacy: .public)")
            return
        }
        let names = ((try? FileManager.default.contentsOfDirectory(atPath: input.path)) ?? [])
            .filter { ["jpg", "jpeg", "png"].contains(URL(fileURLWithPath: $0).pathExtension.lowercased()) }
            .sorted()
        for name in names {
            let target = output.appending(path: name + ".json")
            // A picture already done is skipped, so a run that was stopped can be started again.
            if FileManager.default.fileExists(atPath: target.path) { continue }
            let picture: Picture
            if let data = try? Data(contentsOf: input.appending(path: name)),
               let image = PageImage.upright(data, maxPixels: DocumentReader.maxPixels) {
                var passes: [Pass] = []
                // With the tag "reader": the app's settings, then the app's whole reader (T-MOB-05j).
                let chosen = probeTag == "reader" ? variants.filter { $0.name == "app" } : variants
                for variant in chosen {
                    let start = ContinuousClock.now
                    do {
                        let words = try await recognise(image, change: variant.change)
                        passes.append(Pass(variant: variant.name, milliseconds: milliseconds(since: start), words: words, error: nil))
                    } catch {
                        passes.append(Pass(variant: variant.name, milliseconds: milliseconds(since: start), words: [], error: String(describing: error)))
                    }
                }
                if probeTag == "reader" {
                    let start = ContinuousClock.now
                    do {
                        let words = try await VisionTextReader.words(in: image)
                        passes.append(Pass(variant: "reader", milliseconds: milliseconds(since: start), words: words.map(record), error: nil))
                    } catch {
                        passes.append(Pass(variant: "reader", milliseconds: milliseconds(since: start), words: [], error: String(describing: error)))
                    }
                }
                picture = Picture(file: name, pixels: [image.width, image.height], passes: passes, error: nil)
            } else {
                picture = Picture(file: name, pixels: [], passes: [], error: "OCR_PROBE_UNREADABLE")
            }
            do {
                try encoder.encode(picture).write(to: target, options: .atomic)
            } catch {
                log.error("ocr-probe: \(name, privacy: .public) not saved: \(error.localizedDescription, privacy: .public)")
            }
        }
        let fresh = RecognizeTextRequest()
        let system = await MainActor.run { UIDevice.current.systemVersion }
        let summary = Summary(
            variants: probeTag == "reader" ? ["app", "reader"] : variants.map(\.name),
            defaultAutomaticallyDetectsLanguage: fresh.automaticallyDetectsLanguage,
            defaultUsesLanguageCorrection: fresh.usesLanguageCorrection,
            defaultRecognitionLanguages: fresh.recognitionLanguages.map(\.maximalIdentifier),
            supportedRecognitionLanguages: fresh.supportedRecognitionLanguages.map(\.maximalIdentifier),
            iOS: system,
            pictures: names.count,
            finished: ISO8601DateFormatter().string(from: Date())
        )
        do {
            try encoder.encode(summary).write(to: output.appending(path: "done.json"), options: .atomic)
        } catch {
            log.error("ocr-probe: summary not saved: \(error.localizedDescription, privacy: .public)")
        }
    }

    private static func record(_ word: Word) -> GateRun.WordRecord {
        GateRun.WordRecord(
            text: word.text,
            box: [Double(word.box.minX), Double(word.box.minY), Double(word.box.width), Double(word.box.height)],
            confidence: word.confidence
        )
    }

    /// VisionTextReader's first pass with `change` applied to its request.
    private static func recognise(_ image: CGImage, change: @Sendable (inout RecognizeTextRequest) -> Void) async throws -> [GateRun.WordRecord] {
        var request = RecognizeTextRequest()
        request.recognitionLevel = .accurate
        request.usesLanguageCorrection = false
        request.recognitionLanguages = [Locale.Language(identifier: "en-US")]
        request.minimumTextHeightFraction = 0.005
        change(&request)
        let observations = try await request.perform(on: image)
        let imageSize = CGSize(width: image.width, height: image.height)
        var words: [GateRun.WordRecord] = []
        for observation in observations {
            guard let line = observation.topCandidates(1).first else { continue }
            let text = line.string
            for range in VisionTextReader.wordRanges(in: text) {
                guard let placed = line.boundingBox(for: range) else { continue }
                let box = placed.boundingBox.toImageCoordinates(imageSize, origin: .lowerLeft)
                words.append(GateRun.WordRecord(
                    text: String(text[range]),
                    box: [Double(box.minX), Double(box.minY), Double(box.width), Double(box.height)],
                    confidence: Double(line.confidence)
                ))
            }
        }
        return words
    }

    private static func milliseconds(since start: ContinuousClock.Instant) -> Double {
        let parts = (ContinuousClock.now - start).components
        return Double(parts.seconds) * 1_000 + Double(parts.attoseconds) / 1_000_000_000_000_000
    }
}
#endif
