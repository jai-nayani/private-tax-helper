// T-MOB-03: what the page is told about a document: only values WebKit can send, with exactly the
// keys the web side checks for, and numbers rounded.
import CoreGraphics
import Foundation
import Testing
@testable import PrivateTaxHelper

struct BridgeJSONTests {
    private let word = Word(text: "82,965.02", box: CGRect(x: 391.5234, y: 694.7049, width: 44.4812, height: 10.0003), confidence: 0.98765)

    private func read(pages: Int = 1) -> ReadDocument {
        ReadDocument(
            name: "w2.pdf",
            kind: .pdf,
            pages: (1 ... pages).map { number in
                ReadPage(
                    text: PageText(page: number, size: CGSize(width: 612.004, height: 791.996), unit: .pt, source: .pdfText, words: [word, word]),
                    jpeg: nil
                )
            },
            pdf: nil,
            refusal: nil
        )
    }

    @Test func aSummaryHasExactlyTheKeysThePageChecksFor() throws {
        let summary = BridgeJSON.summary(id: "d1", document: read(pages: 2))
        #expect(JSONSerialization.isValidJSONObject(summary))
        #expect(Set(summary.keys) == ["id", "name", "kind", "pages", "refused"])
        #expect(summary["id"] as? String == "d1")
        #expect(summary["name"] as? String == "w2.pdf")
        #expect(summary["kind"] as? String == "pdf")
        #expect(summary["refused"] is NSNull)

        let pages = try #require(summary["pages"] as? [[String: Any]])
        #expect(pages.count == 2)
        let first = pages[0]
        #expect(Set(first.keys) == ["page", "width", "height", "unit", "source", "words"])
        #expect(first["page"] as? Int == 1)
        #expect(first["width"] as? Double == 612)
        #expect(first["height"] as? Double == 792)
        #expect(first["unit"] as? String == "pt")
        #expect(first["source"] as? String == "pdf-text")
        #expect(first["words"] as? Int == 2, "a summary counts the words and does not list them")
        #expect(pages[1]["page"] as? Int == 2)
    }

    @Test func aRefusedDocumentSaysWhy() throws {
        for refusal in Refusal.allCases {
            let summary = BridgeJSON.summary(id: "d2", document: .refused(name: "x.pdf", kind: .pdf, because: refusal))
            #expect(JSONSerialization.isValidJSONObject(summary))
            #expect(summary["refused"] as? [String: String] == ["code": refusal.rawValue])
            #expect((summary["pages"] as? [Any])?.isEmpty == true)
        }
    }

    @Test func aPagesTextGivesEachWordItsBoxRoundedToTwoDecimals() throws {
        let text = BridgeJSON.pageText(try #require(read().pages.first).text)
        #expect(JSONSerialization.isValidJSONObject(text))
        #expect(Set(text.keys) == ["page", "width", "height", "unit", "source", "words"])
        #expect(text["width"] as? Double == 612)
        #expect(text["height"] as? Double == 792)

        let words = try #require(text["words"] as? [[String: Any]])
        #expect(words.count == 2)
        #expect(Set(words[0].keys) == ["text", "bbox", "confidence"])
        #expect(words[0]["text"] as? String == "82,965.02")
        #expect(words[0]["bbox"] as? [Double] == [391.52, 694.7, 44.48, 10])
        #expect(words[0]["confidence"] as? Double == 0.988)
    }

    @Test func aPictureIsMeasuredInPixels() {
        let page = PageText(page: 1, size: CGSize(width: 1600, height: 2100), unit: .px, source: .vision, words: [])
        let text = BridgeJSON.pageText(page)
        #expect(text["unit"] as? String == "px")
        #expect(text["source"] as? String == "vision")
        #expect((text["words"] as? [Any])?.isEmpty == true)
    }
}
