// T-MOB-05h (D-130 q): which Box 12 amounts in a picture get a second look for their code letter,
// the crop each one is cut to, and which of the words found in the enlarged crop are added back.
// Hand-worked on made-up words (1600 x 2100 picture, 20 pixel line height), nothing read
// from a document.
import CoreGraphics
import Testing
@testable import PrivateTaxHelper

@Suite("BoxTwelveSecondLookTests")
struct BoxTwelveSecondLookTests {
    private let picture = CGSize(width: 1600, height: 2100)

    private func word(_ text: String, _ x: CGFloat, _ y: CGFloat, _ w: CGFloat = 40, _ h: CGFloat = 20) -> Word {
        Word(text: text, box: CGRect(x: x, y: y, width: w, height: h), confidence: 1)
    }

    private var label: Word { word("12c", 100, 100, 30, 20) }
    private var amount: Word { word("$7,569.68", 400, 100, 80, 20) }

    private func targets(_ words: [Word], in size: CGSize? = nil) -> [BoxTwelveSecondLook.Target] {
        BoxTwelveSecondLook.targets(in: words, imageSize: size ?? picture)
    }

    // MARK: targets

    @Test func findsTheAmountNextToALabelAndItsRegion() {
        let found = targets([label, amount])
        #expect(found.count == 1)
        #expect(found.first?.amount == amount)
        #expect(found.first?.region == CGRect(x: 160, y: 90, width: 330, height: 40))
    }

    @Test func acceptsLabelsTwelveAToDInEitherCase() {
        #expect(targets([word("12C", 100, 100, 30, 20), amount]).count == 1)
        #expect(targets([word("12a", 100, 100, 30, 20), amount]).count == 1)
        for text in ["12", "12e", "12ab"] {
            #expect(targets([word(text, 100, 100, 30, 20), amount]).isEmpty)
        }
        #expect(targets([amount]).isEmpty)
    }

    @Test func limitsTheDistanceToThirtyHeights() {
        // The label ends at 130; 30 heights is 600.
        #expect(targets([label, word("$7,569.68", 729, 100, 80, 20)]).count == 1)
        #expect(targets([label, word("$7,569.68", 730, 100, 80, 20)]).isEmpty)
    }

    @Test func limitsTheHeightToThreeHeightsBetweenMiddles() {
        // The label's middle is at 110; 3 heights is 60.
        #expect(targets([label, word("$7,569.68", 400, 159, 80, 20)]).count == 1)
        #expect(targets([label, word("$7,569.68", 400, 160, 80, 20)]).isEmpty)
        #expect(targets([label, word("$7,569.68", 400, 41, 80, 20)]).count == 1)
        #expect(targets([label, word("$7,569.68", 400, 40, 80, 20)]).isEmpty)
    }

    @Test func ignoresALabelToTheRightOfTheAmount() {
        #expect(targets([word("12c", 600, 100, 30, 20), amount]).isEmpty)
    }

    @Test func skipsAnAmountThatAlreadyHasACodeJustLeftOfIt() {
        #expect(targets([label, word("C", 350, 100, 20, 20), amount]).isEmpty)
        #expect(targets([label, word("C", 200, 100, 20, 20), amount]).count == 1)
        #expect(targets([label, word("DD", 350, 100, 20, 20), amount]).isEmpty)
        #expect(targets([label, word("c", 350, 100, 20, 20), amount]).count == 1)
        #expect(targets([label, word("Copy", 330, 100, 40, 20), amount]).count == 1)
    }

    @Test func recognisesTheWaysAnAmountIsPrinted() {
        for text in ["7,569.68", "$7,569.68", "7569.68"] {
            #expect(targets([label, word(text, 400, 100, 80, 20)]).count == 1)
        }
        for text in ["7569", "12.5", "A12.50"] {
            #expect(targets([label, word(text, 400, 100, 80, 20)]).isEmpty)
        }
    }

    @Test func keepsTheRegionInsideThePicture() {
        let small = targets([label, amount], in: CGSize(width: 450, height: 125))
        #expect(small.first?.region == CGRect(x: 160, y: 90, width: 290, height: 35))
        let corner = targets([word("12c", 0, 2, 40, 20), word("1,000.00", 50, 2, 80, 20)])
        #expect(corner.first?.region == CGRect(x: 0, y: 0, width: 140, height: 32))
    }

    @Test func givesOneTargetPerAmountInTheOrderOfTheWords() {
        let first = word("$1.00", 400, 100, 80, 20)
        let second = word("$2.00", 520, 100, 80, 20)
        let found = targets([label, first, second])
        #expect(found.map(\.amount) == [first, second])
    }

    // MARK: added

    private var target: BoxTwelveSecondLook.Target {
        BoxTwelveSecondLook.Target(amount: amount, region: CGRect(x: 160, y: 90, width: 330, height: 40))
    }

    private func added(_ found: [Word], existing: [Word] = [], scale: CGFloat = 3) -> [Word] {
        BoxTwelveSecondLook.added(from: found, target: target, scale: scale, existing: existing)
    }

    @Test func mapsAFoundWordBackIntoThePicture() {
        let kept = added([word("C", 600, 30, 36, 60)])
        #expect(kept.count == 1)
        #expect(kept.first?.text == "C")
        #expect(kept.first?.box == CGRect(x: 360, y: 100, width: 12, height: 20))
        #expect(kept.first?.confidence == 1)
    }

    @Test func keepsOnlyOneOrTwoCapitalLetters() {
        for text in ["ABC", "c", "12c"] {
            #expect(added([word(text, 600, 30, 36, 60)]).isEmpty)
        }
        #expect(added([word("DD", 600, 30, 36, 60)]).map(\.text) == ["DD"])
    }

    @Test func dropsAWordNotLeftOfTheAmountOrNotOnItsRow() {
        // Crop x 1020 maps to x 500, right of the amount's left edge (400).
        #expect(added([word("C", 1020, 30, 36, 60)]).isEmpty)
        // Crop y 210 maps to y 160, a whole height and more above the amount's middle.
        #expect(added([word("C", 600, 210, 36, 60)]).isEmpty)
    }

    @Test func trimsTheText() {
        #expect(added([word(" C ", 600, 30, 36, 60)]).map(\.text) == ["C"])
    }

    @Test func leavesOutAWordThatIsAlreadyThere() {
        #expect(added([word("C", 600, 30, 36, 60)], existing: [word("C", 362, 102, 12, 20)]).isEmpty)
        #expect(added([word("C", 600, 30, 36, 60)], existing: [word("C", 200, 100, 12, 20)]).count == 1)
    }

    @Test func addsTheSameWordOnlyOnceAcrossTheTwoScales() {
        let first = BoxTwelveSecondLook.added(
            from: [word("C", 600, 30, 36, 60)], target: target, scale: 3, existing: []
        )
        #expect(first.count == 1)
        let second = BoxTwelveSecondLook.added(
            from: [word("C", 400, 20, 24, 40)], target: target, scale: 2, existing: first
        )
        #expect(second.isEmpty)
    }
}
