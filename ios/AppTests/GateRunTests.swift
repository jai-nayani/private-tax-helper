// T-MOB-05b (D-120 i): the G-RT run's own parts, without a model: the launch options, the page text
// the model is given, the picture scaling, the set bundled into the app, and the saved result's
// format. Runs in `corepack pnpm ios:test`. Synthetic data only. Debug builds only. Not reviewed or
// endorsed by the IRS.
#if DEBUG
import CoreGraphics
import CryptoKit
import Foundation
import Testing
@testable import PrivateTaxHelper

struct GateRunTests {
    private static func word(_ text: String, x: CGFloat, y: CGFloat = 0, width: CGFloat = 40, height: CGFloat = 10) -> Word {
        Word(text: text, box: CGRect(x: x, y: y, width: width, height: height), confidence: 1)
    }

    private static func picture(_ width: Int, _ height: Int) throws -> CGImage {
        let context = try #require(CGContext(
            data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
            space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ))
        context.setFillColor(CGColor(red: 1, green: 0, blue: 0, alpha: 1))
        context.fill(CGRect(x: 0, y: 0, width: width, height: height))
        return try #require(context.makeImage())
    }

    @Test func theOptionsTakeTheLimitAndTheModelAndRefuseBadValues() {
        #expect(GateRun.parse(["-g-rt"]) == GateRun.Options(limit: nil, modelID: nil))
        #expect(GateRun.parse(["-g-rt", "-g-rt-limit", "2", "-g-rt-model", "qwen3.5-0.8b"]) == GateRun.Options(limit: 2, modelID: "qwen3.5-0.8b"))
        #expect(GateRun.parse(["-g-rt-limit"]) == nil)
        #expect(GateRun.parse(["-g-rt-limit", "0"]) == nil)
        #expect(GateRun.parse(["-g-rt-limit", "two"]) == nil)
        #expect(GateRun.parse(["-g-rt-model"]) == nil)
    }

    @Test func theAdapterFlagTakesNoValueAndWithoutItTheRunIsNotOfTheAdapter() {
        #expect(GateRun.parse(["-g-rt"])?.readingAdapter == false)
        #expect(GateRun.parse(["-g-rt", "-g-rt-limit", "2", "-g-rt-model", "qwen3.5-0.8b"])?.readingAdapter == false)
        #expect(GateRun.parse(["-g-rt", "-g-rt-adapter"]) == GateRun.Options(limit: nil, modelID: nil, readingAdapter: true))
        #expect(GateRun.parse(["-g-rt-adapter"])?.readingAdapter == true)
        // Combined with the other options, in any order; the flag takes none of their values.
        let expected = GateRun.Options(limit: 2, modelID: "qwen3.5-0.8b", readingAdapter: true)
        #expect(GateRun.parse(["-g-rt", "-g-rt-adapter", "-g-rt-limit", "2", "-g-rt-model", "qwen3.5-0.8b"]) == expected)
        #expect(GateRun.parse(["-g-rt", "-g-rt-limit", "2", "-g-rt-model", "qwen3.5-0.8b", "-g-rt-adapter"]) == expected)
        // The other options keep their rules beside it.
        #expect(GateRun.parse(["-g-rt-adapter", "-g-rt-limit"]) == nil)
        #expect(GateRun.parse(["-g-rt-adapter", "-g-rt-limit", "0"]) == nil)
        #expect(GateRun.parse(["-g-rt-adapter", "-g-rt-model"]) == nil)
    }

    @Test func thePageTextWritesLinesAndMarksWideGapsOnlyInLinesGaps() {
        let words = [
            Self.word("Box", x: 0), Self.word("1", x: 45), Self.word("87908.29", x: 0, y: -20),
            Self.word("A", x: 0, y: -40), Self.word("B", x: 100, y: -40),
        ]
        #expect(GateRun.pageText(words, layout: "lines") == "Box 1\n87908.29\nA B")
        #expect(GateRun.pageText(words, layout: "lines-gaps") == "Box 1\n87908.29\nA | B")
        #expect(GateRun.pageText(words, layout: "columns") == nil)
        // Too few neighbours to measure a tilt: the words stay as they are.
        #expect(GateRun.levelled(words) == words)
        #expect(GateRun.pageText(words, layout: "lines-gaps-level") == "Box 1\n87908.29\nA | B")
    }

    /// A word 100 wide and 10 high whose left end is at `along` on a line at `line`, the page then
    /// turned by `degrees` about its origin, as Vision boxes it: the upright box around the tilted word.
    private static func tiltedWord(_ text: String, along: Double, line: Double, degrees: Double) -> Word {
        let (width, height) = (100.0, 10.0)
        let angle = degrees * Double.pi / 180
        let (x, y) = (along + width / 2, line + height / 2)
        let centre = (x: x * cos(angle) - y * sin(angle), y: x * sin(angle) + y * cos(angle))
        let boxWidth = width * cos(angle) + height * abs(sin(angle))
        let boxHeight = width * abs(sin(angle)) + height * cos(angle)
        return Word(text: text, box: CGRect(x: centre.x - boxWidth / 2, y: centre.y - boxHeight / 2, width: boxWidth, height: boxHeight), confidence: 1)
    }

    @Test func theLevelLayoutKeepsALineThatIsTiltedInAPhotoAsOneLine() {
        // Two lines of five words, 40 apart, on a page turned by 6 degrees (the photos of
        // tests/documents/dev are turned by 2 to 6.5): from one word to the next the line rises by
        // more than half a box's height, so reading order alone breaks the lines apart.
        let tilted = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"].enumerated().map { index, text in
            Self.tiltedWord(text, along: Double(110 * (index % 5)), line: index < 5 ? 200 : 160, degrees: 6)
        }
        #expect(GateRun.pageText(ReadingOrder.sorted(tilted), layout: "lines-gaps") != "a b c d e\nf g h i j")
        #expect(GateRun.pageText(tilted, layout: "lines-gaps-level") == "a b c d e\nf g h i j")
        #expect(GateRun.pageText(tilted.reversed(), layout: "lines-gaps-level") == "a b c d e\nf g h i j")
        // Turned the other way, too.
        let other = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"].enumerated().map { index, text in
            Self.tiltedWord(text, along: Double(110 * (index % 5)), line: index < 5 ? 200 : 160, degrees: -6)
        }
        #expect(GateRun.pageText(other, layout: "lines-gaps-level") == "a b c d e\nf g h i j")
    }

    @Test func aPictureIsScaledToItsLongestSideAndNeverEnlarged() throws {
        let tall = try Self.picture(1600, 2100)
        let small = try #require(GateRun.downscaled(tall, maxSide: 1024))
        #expect(small.height == 1024)
        // 1600 * 1024 / 2100 is 780.2; the width is kept to within a pixel.
        #expect(abs(small.width - 780) <= 1)
        let same = try Self.picture(500, 400)
        let unchanged = try #require(GateRun.downscaled(same, maxSide: 1024))
        #expect(unchanged.width == 500)
        #expect(unchanged.height == 400)
    }

    @Test func theBundledSetDecodesAndItsDocumentsAreTheOnesItNames() throws {
        let folder = try #require(Bundle.main.resourceURL?.appending(path: "web/tools/g-rt", directoryHint: .isDirectory))
        let set = try JSONDecoder().decode(GateRun.GateSet.self, from: Data(contentsOf: folder.appending(path: "set.json")))
        #expect(set.promptVersion == "v3")
        #expect(set.explain.items.count == 30)
        #expect(set.read.documents.count == 46)
        for document in set.read.documents {
            let bytes = try Data(contentsOf: folder.appending(path: document.file))
            let digest = SHA256.hash(data: bytes).map { String(format: "%02x", $0) }.joined()
            #expect(digest == document.sha256, "\(document.id)")
            for page in document.pages {
                #expect(["W-2", "1099-INT", "1099-DIV"].contains(page.form), "\(document.id)")
            }
        }
    }

    @Test func aSavedResultEncodesAndDecodesUnchanged() throws {
        let load = LoadReport(modelID: "qwen3.5-0.8b", gpu: true, loadMs: 1.5, fileBytes: 10, availableBefore: 5, availableAfter: 4, footprintAfter: 3)
        let report = GenerateReport(text: "Plain words.", promptTokens: 1, promptMs: 2, firstTokenMs: 3, generatedTokens: 4, generateMs: 5, stopReason: .endOfText, footprintPeak: 6)
        let result = GateRun.Result(
            device: "iPhone17,2", iOS: "27.2", modelID: "qwen3.5-0.8b", promptVersion: "v1", setSha256: "ab",
            started: "2026-12-09T00:00:00Z", finished: true, limit: nil, load: load, error: nil,
            explain: [GateRun.ExplainRecord(id: "e01", afterLoad: true, availableBefore: 1, thermal: "nominal", report: report, error: nil)],
            read: [GateRun.ReadRecord(
                option: "A", document: "w2-grid-01", kind: "pdf", page: 1, form: "W-2", textMs: 2.5,
                pageSize: [612, 792], unit: "pt", source: "pdf-text",
                words: [GateRun.WordRecord(text: "82,965.02", box: [1, 2, 3, 4], confidence: 1)],
                imagePixels: nil, afterLoad: false, availableBefore: 1, thermal: "fair", report: report, error: nil
            )]
        )
        let decoded = try JSONDecoder().decode(GateRun.Result.self, from: JSONEncoder().encode(result))
        #expect(decoded == result)
    }

    @Test func aResultWithoutTheAdapterIsSavedWithNoKeyForItAndOneWithItKeepsIt() throws {
        let load = LoadReport(modelID: "qwen3.5-0.8b", gpu: true, loadMs: 1.5, fileBytes: 10, availableBefore: 5, availableAfter: 4, footprintAfter: 3)
        var result = GateRun.Result(
            device: "iPhone17,2", iOS: "27.2", modelID: "qwen3.5-0.8b", promptVersion: "v3", setSha256: "ab",
            started: "2026-12-09T00:00:00Z", finished: true, limit: nil, load: load, error: nil, explain: [], read: []
        )
        #expect(result.readingAdapter == nil)

        // No adapter: no key for it anywhere, and none in the load report for the image encoder
        // or the adapter either, so the saved file is what it was before this card.
        let plain = try #require(String(data: JSONEncoder().encode(result), encoding: .utf8))
        #expect(!plain.contains("readingAdapter"))
        #expect(!plain.contains("imageEncoder"))

        // With one: its file, size and SHA-256 are kept, and so is what the load was asked for.
        let adapter = GateRun.AdapterRecord(file: "qwen3.5-0.8b-reading-d130m.gguf", bytes: 10_627_392, sha256: String(repeating: "c", count: 64))
        result.readingAdapter = adapter
        result.load = LoadReport(
            modelID: "qwen3.5-0.8b", gpu: false, loadMs: 1.5, fileBytes: 12, availableBefore: 0, availableAfter: 0, footprintAfter: 3,
            imageEncoder: false, readingAdapter: true
        )
        let data = try JSONEncoder().encode(result)
        let text = try #require(String(data: data, encoding: .utf8))
        #expect(text.contains("readingAdapter"))
        let decoded = try JSONDecoder().decode(GateRun.Result.self, from: data)
        #expect(decoded == result)
        #expect(decoded.readingAdapter == adapter)
        #expect(decoded.load?.readingAdapter == true)
        #expect(decoded.load?.imageEncoder == false)

        // A saved file from before the card, with neither key, still reads: the defaults.
        let before = try JSONDecoder().decode(GateRun.Result.self, from: JSONEncoder().encode(GateRun.Result(
            device: "iPhone17,2", iOS: "27.2", modelID: "qwen3.5-0.8b", promptVersion: "v3", setSha256: "ab",
            started: "2026-12-09T00:00:00Z", finished: true, limit: nil, load: load, error: nil, explain: [], read: []
        )))
        #expect(before.readingAdapter == nil)
        #expect(before.load?.imageEncoder == true)
        #expect(before.load?.readingAdapter == false)
    }
}
#endif
