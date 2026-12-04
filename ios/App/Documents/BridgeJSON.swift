// T-MOB-03 (D-120 a): what the page is told about its documents, as values WebKit can send:
// strings, numbers, null, arrays and dictionaries. A summary says what was found on each page;
// a page's text gives each word with its box [x, y, width, height], in the page's unit, measured
// from the bottom-left corner of the page as displayed. Numbers are rounded to 2 decimals, a
// confidence to 3. Not reviewed or endorsed by the IRS.
import CoreGraphics
import Foundation

enum BridgeJSON {
    /// {id, name, kind, pages: [{page, width, height, unit, source, words}], refused: null | {code}}
    static func summary(id: String, document: ReadDocument) -> [String: Any] {
        let refused: Any
        if let refusal = document.refusal {
            refused = ["code": refusal.rawValue]
        } else {
            refused = NSNull()
        }
        return [
            "id": id,
            "name": document.name,
            "kind": document.kind.rawValue,
            "pages": document.pages.map { pageSummary($0.text) },
            "refused": refused,
        ]
    }

    /// {page, width, height, unit, source, words: [{text, bbox, confidence}]}
    static func pageText(_ text: PageText) -> [String: Any] {
        var json = pageFacts(text)
        json["words"] = text.words.map { word -> [String: Any] in
            [
                "text": word.text,
                "bbox": [word.box.minX, word.box.minY, word.box.width, word.box.height].map { PageGeometry.rounded(Double($0)) },
                "confidence": roundedToThousandths(word.confidence),
            ]
        }
        return json
    }

    private static func pageSummary(_ text: PageText) -> [String: Any] {
        var json = pageFacts(text)
        json["words"] = text.words.count
        return json
    }

    private static func pageFacts(_ text: PageText) -> [String: Any] {
        [
            "page": text.page,
            "width": PageGeometry.rounded(Double(text.size.width)),
            "height": PageGeometry.rounded(Double(text.size.height)),
            "unit": text.unit.rawValue,
            "source": text.source.rawValue,
        ]
    }

    private static func roundedToThousandths(_ value: Double) -> Double {
        (value * 1000).rounded() / 1000
    }
}
