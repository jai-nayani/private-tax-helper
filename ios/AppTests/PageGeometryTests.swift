// T-MOB-03: where a rectangle on a PDF page lands when the page is displayed turned, how numbers
// are rounded for the page's JSON, and the order a page's words are listed in. Hand-worked on a
// letter page (612 x 792 points); the reader tests check the same turns against PDFKit's own
// transform.
import CoreGraphics
import Testing
@testable import PrivateTaxHelper

struct PageGeometryTests {
    private let page = CGSize(width: 612, height: 792)
    private let rect = CGRect(x: 36, y: 744, width: 100, height: 10)

    @Test func turnsARectangleWithThePage() {
        #expect(PageGeometry.displayRect(rect, rotation: 0, pageSize: page) == CGRect(x: 36, y: 744, width: 100, height: 10))
        #expect(PageGeometry.displayRect(rect, rotation: 90, pageSize: page) == CGRect(x: 744, y: 476, width: 10, height: 100))
        #expect(PageGeometry.displayRect(rect, rotation: 180, pageSize: page) == CGRect(x: 476, y: 38, width: 100, height: 10))
        #expect(PageGeometry.displayRect(rect, rotation: 270, pageSize: page) == CGRect(x: 38, y: 36, width: 10, height: 100))
    }

    @Test func treatsAnyOtherRotationAsNone() {
        for rotation in [45, -90, 360, 1] {
            #expect(PageGeometry.displayRect(rect, rotation: rotation, pageSize: page) == rect)
            #expect(PageGeometry.displaySize(page, rotation: rotation) == page)
        }
    }

    @Test func swapsWidthAndHeightForAQuarterTurn() {
        #expect(PageGeometry.displaySize(page, rotation: 0) == CGSize(width: 612, height: 792))
        #expect(PageGeometry.displaySize(page, rotation: 90) == CGSize(width: 792, height: 612))
        #expect(PageGeometry.displaySize(page, rotation: 180) == CGSize(width: 612, height: 792))
        #expect(PageGeometry.displaySize(page, rotation: 270) == CGSize(width: 792, height: 612))
    }

    @Test func fourQuarterTurnsOfARectangleLandInsideTheDisplayedPage() {
        for rotation in [0, 90, 180, 270] {
            let turned = PageGeometry.displayRect(rect, rotation: rotation, pageSize: page)
            let shown = CGRect(origin: .zero, size: PageGeometry.displaySize(page, rotation: rotation))
            #expect(shown.contains(turned), "rotation \(rotation): \(turned) is not inside \(shown)")
            #expect(turned.width * turned.height == rect.width * rect.height)
        }
    }

    @Test func roundsToTwoDecimals() {
        #expect(PageGeometry.rounded(1.234) == 1.23)
        #expect(PageGeometry.rounded(2.346) == 2.35)
        #expect(PageGeometry.rounded(38.39013671875) == 38.39)
        #expect(PageGeometry.rounded(-0.001) == 0)
        #expect(PageGeometry.rounded(612) == 612)
    }

    // MARK: Reading order

    private func word(_ text: String, x: Double, y: Double, height: Double = 10) -> Word {
        Word(text: text, box: CGRect(x: x, y: y, width: 30, height: height), confidence: 1)
    }

    @Test func listsWordsTopToBottomThenLeftToRight() {
        let words = [
            word("C", x: 100, y: 600),
            word("A", x: 200, y: 700),
            word("D", x: 10, y: 800),
            word("B", x: 50, y: 701),  // the same line as "A", a point higher
        ]
        #expect(ReadingOrder.sorted(words).map(\.text) == ["D", "B", "A", "C"])
    }

    @Test func keepsLinesApartThatDifferByMoreThanHalfAHeight() {
        let words = [word("below", x: 10, y: 688), word("above", x: 200, y: 700)]
        #expect(ReadingOrder.sorted(words).map(\.text) == ["above", "below"])
        #expect(!ReadingOrder.sameLine(words[0], words[1]))
        #expect(ReadingOrder.sameLine(word("a", x: 0, y: 700), word("b", x: 90, y: 703)))
    }
}
