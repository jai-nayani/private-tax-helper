// T-MOB-03: a number shaped like a Social Security number is masked to its last four digits,
// inside a word and across the words of a line, and nothing else is touched. The numbers here are
// made up (area 000 is never issued).
import CoreGraphics
import Testing
@testable import PrivateTaxHelper

struct SSNMaskTests {
    private func word(_ text: String, x: Double, y: Double = 700, width: Double = 30, confidence: Double = 1) -> Word {
        Word(text: text, box: CGRect(x: x, y: y, width: width, height: 10), confidence: confidence)
    }

    private func masked(_ texts: [String]) -> [String] {
        SSNMask.apply(texts.enumerated().map { word($1, x: Double($0) * 100) }).map(\.text)
    }

    // MARK: Inside one word

    @Test func masksANumberWithDashesAndOneWithoutThem() {
        #expect(masked(["000-12-3456"]) == ["XXX-XX-3456"])
        #expect(masked(["000123456"]) == ["XXX-XX-3456"])
        #expect(masked(["SSN:000-12-3456"]) == ["SSN:XXX-XX-3456"])
        #expect(masked(["(000123456)"]) == ["(XXX-XX-3456)"])
        #expect(masked(["000-12-3456/000-12-3457"]) == ["XXX-XX-3456/XXX-XX-3457"])
    }

    @Test func leavesNoPartOfTheNumberButTheLastFour() {
        let text = masked(["000-12-3456"])[0]
        #expect(!text.contains("000"))
        #expect(!text.contains("12"))
        #expect(text.hasSuffix("3456"))
    }

    @Test func leavesWhatIsNotAnSSNAlone() {
        for text in ["00-0000012", "1,234,567.89", "123456789.00", "$123456789", "1234567890", "12345678",
                     "000-12-34567", "0000-12-3456", "2026", "82,965.02", "XXX-XX-3456", ""] {
            #expect(masked([text]) == [text], "\(text) must not change")
        }
    }

    @Test func keepsTheWordsBoxAndConfidence() {
        let original = word("000-12-3456", x: 50, confidence: 0.7)
        let result = SSNMask.apply([original])
        #expect(result.count == 1)
        #expect(result[0].box == original.box)
        #expect(result[0].confidence == 0.7)
    }

    // MARK: Across the words of a line

    @Test func joinsAnSSNThatRecognitionSplit() {
        let result = SSNMask.apply([word("000-12-", x: 100, confidence: 1), word("3456", x: 132, confidence: 0.8)])
        #expect(result.map(\.text) == ["XXX-XX-3456"])
        #expect(result[0].box == CGRect(x: 100, y: 700, width: 62, height: 10))
        #expect(result[0].confidence == 0.8)
    }

    @Test func joinsThreePiecesWithOrWithoutDashes() {
        let withDashes = SSNMask.apply([word("000-", x: 100), word("12-", x: 132), word("3456", x: 164)])
        #expect(withDashes.map(\.text) == ["XXX-XX-3456"])
        #expect(withDashes[0].box == CGRect(x: 100, y: 700, width: 94, height: 10))

        let bare = SSNMask.apply([word("000", x: 100, width: 20), word("12", x: 125, width: 14), word("3456", x: 144, confidence: 0.6)])
        #expect(bare.map(\.text) == ["XXX-XX-3456"])
        #expect(bare[0].box == CGRect(x: 100, y: 700, width: 74, height: 10))
        #expect(bare[0].confidence == 0.6)
    }

    @Test func keepsTheWordsAroundTheNumberInOrder() {
        let result = SSNMask.apply([
            word("SSN", x: 10, width: 20), word("000-12-", x: 100), word("3456", x: 132), word("1.00", x: 200),
        ])
        #expect(result.map(\.text) == ["SSN", "XXX-XX-3456", "1.00"])
    }

    @Test func leavesPiecesOnDifferentLinesOrFarApart() {
        let twoLines = SSNMask.apply([word("000-12-", x: 100, y: 700), word("3456", x: 132, y: 650)])
        #expect(twoLines.map(\.text) == ["000-12-", "3456"])

        // A gap of 70 points is far more than 1.5 times the 10 point height.
        let farApart = SSNMask.apply([word("000-12-", x: 100), word("3456", x: 200)])
        #expect(farApart.map(\.text) == ["000-12-", "3456"])
    }

    @Test func leavesPiecesThatDoNotMakeTheShapeEvenWhenTheyAreNextToEachOther() {
        let tooLong = SSNMask.apply([word("0000", x: 100), word("12", x: 132), word("3456", x: 164)])
        #expect(tooLong.map(\.text) == ["0000", "12", "3456"])
        let tooShort = SSNMask.apply([word("000-", x: 100), word("12", x: 132)])
        #expect(tooShort.map(\.text) == ["000-", "12"])
        let amounts = SSNMask.apply([word("82,965.02", x: 100), word("9,126.15", x: 140)])
        #expect(amounts.map(\.text) == ["82,965.02", "9,126.15"])
    }
}
