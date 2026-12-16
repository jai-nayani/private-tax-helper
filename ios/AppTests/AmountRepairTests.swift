// T-MOB-05j (D-130 u): which words have stray letters, what counts as a whole amount, how boxes
// overlap, and which word of the CPU pass mends a word of the first pass. Hand-worked on made-up
// words (20 pixel line height); the stray-letter forms are the kind the iPhone's recognizer gave
// on synthetic pictures, nothing read from a document.
import CoreGraphics
import Testing
@testable import PrivateTaxHelper

@Suite("AmountRepairTests")
struct AmountRepairTests {
    private func word(_ text: String, _ x: CGFloat, _ y: CGFloat = 100, _ w: CGFloat = 80, _ h: CGFloat = 20, confidence: Double = 1) -> Word {
        Word(text: text, box: CGRect(x: x, y: y, width: w, height: h), confidence: confidence)
    }

    // MARK: hasStrayLetters

    @Test(arguments: ["55974.49šźš", "1851.3łą", "$17,685.8₴šŚš", "3,318.6łł", "776.2ął", "$468.40Ś"])
    func findsStrayLettersOnAnAmount(_ text: String) {
        #expect(AmountRepair.hasStrayLetters(text))
    }

    @Test(arguments: ["55974.49", "$1,234.56", "•", "José", "Copу", "12a", "0000Oąłą", "1.5"])
    func leavesOtherWordsAlone(_ text: String) {
        #expect(!AmountRepair.hasStrayLetters(text))
    }

    // MARK: isWholeAmount

    @Test(arguments: ["$1,234.56", "1234.56", "0.07", "$47,002.00"])
    func acceptsAWholeAmount(_ text: String) {
        #expect(AmountRepair.isWholeAmount(text))
    }

    @Test(arguments: ["7985.6", "1,046.4łł", "1232.19ś", ",12.34", "12.345", "$", "1,234.56|", "34085.38SAMPLE", ""])
    func refusesAnythingElse(_ text: String) {
        #expect(!AmountRepair.isWholeAmount(text))
    }

    // MARK: overlap

    @Test func overlapOfTheSameBoxIsOne() {
        let box = CGRect(x: 10, y: 10, width: 80, height: 20)
        #expect(AmountRepair.overlap(box, box) == 1)
    }

    @Test func overlapOfSeparateOrTouchingBoxesIsZero() {
        let a = CGRect(x: 0, y: 0, width: 80, height: 20)
        #expect(AmountRepair.overlap(a, CGRect(x: 200, y: 0, width: 80, height: 20)) == 0)
        #expect(AmountRepair.overlap(a, CGRect(x: 80, y: 0, width: 80, height: 20)) == 0)
    }

    @Test func overlapIsTheSharedAreaOverTheCoveredArea() {
        // Shifted by a quarter of the width: shared 60 x 20 = 1,200; covered 1,600 + 1,600 - 1,200 = 2,000.
        let a = CGRect(x: 0, y: 0, width: 80, height: 20)
        let b = CGRect(x: 20, y: 0, width: 80, height: 20)
        #expect(AmountRepair.overlap(a, b) == 0.6)
    }

    // MARK: needed

    @Test func theCPUPassIsNeededOnlyForStrayLetters() {
        #expect(!AmountRepair.needed([word("Wages", 10), word("55974.49", 400)]))
        #expect(AmountRepair.needed([word("Wages", 10), word("55974.49šźš", 400)]))
        #expect(!AmountRepair.needed([]))
    }

    // MARK: repaired

    @Test func takesTheCPUAmountAndKeepsBoxAndConfidence() {
        let junk = word("1851.3łą", 400, confidence: 0.75)
        let fixed = AmountRepair.repaired([junk], from: [word("1851.38", 402, 101, 78, 21)])
        #expect(fixed == [Word(text: "1851.38", box: junk.box, confidence: 0.75)])
    }

    @Test func leavesAWordWithNoCPUAmountAtItsPlace() {
        let junk = word("55974.49šźš", 400)
        #expect(AmountRepair.repaired([junk], from: [word("55974.49", 900)]) == [junk])
        #expect(AmountRepair.repaired([junk], from: []) == [junk])
    }

    @Test func refusesACPUWordThatIsNotAWholeAmount() {
        let junk = word("1,046.4łł", 400)
        #expect(AmountRepair.repaired([junk], from: [word("1,046.4ł", 400)]) == [junk])
        #expect(AmountRepair.repaired([junk], from: [word("1232.19ś", 400)]) == [junk])
        #expect(AmountRepair.repaired([junk], from: [word("Wages", 400)]) == [junk])
    }

    @Test func anOverlapOfExactlyHalfIsNotEnough() {
        // A box half the width, inside the word's: shared 800, covered 1,600: overlap 0.5.
        let junk = word("1851.3łą", 0, 100, 80, 20)
        let half = word("1851.38", 0, 100, 40, 20)
        #expect(AmountRepair.overlap(junk.box, half.box) == 0.5)
        #expect(AmountRepair.repaired([junk], from: [half]) == [junk])
    }

    @Test func takesTheCPUAmountThatOverlapsMost() {
        let junk = word("6476.6łął", 400)
        let near = word("6476.67", 410)
        let nearer = word("6476.61", 402)
        let fixed = AmountRepair.repaired([junk], from: [near, nearer])
        #expect(fixed.map(\.text) == ["6476.61"])
    }

    @Test func leavesCleanWordsAsTheyAreWhateverTheCPUReads() {
        let words = [word("Wages", 100), word("1,046.41", 400), word("2,845.5ął", 600)]
        let cpu = [word("Wages", 100), word("1,046.4łł", 400), word("2,845.54", 600)]
        #expect(AmountRepair.repaired(words, from: cpu).map(\.text) == ["Wages", "1,046.41", "2,845.54"])
    }

    @Test func mendsEachWordOnItsOwnAndKeepsTheOrder() {
        let words = [word("3,926.3łź", 100), word("Box", 300), word("2,845.5ął", 600)]
        let cpu = [word("2,845.54", 600), word("3,926.38", 100)]
        #expect(AmountRepair.repaired(words, from: cpu).map(\.text) == ["3,926.38", "Box", "2,845.54"])
    }
}
