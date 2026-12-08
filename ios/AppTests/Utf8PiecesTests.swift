// T-MOB-05a (D-128): a model's token can end inside a character; the text comes out in whole
// characters. Not reviewed or endorsed by the IRS.
import Testing
@testable import PrivateTaxHelper

@Suite("Utf8PiecesTests")
struct Utf8PiecesTests {
    @Test func asciiPassesThrough() {
        var pieces = Utf8Pieces()
        #expect(pieces.append(Array("Hello".utf8)) == "Hello")
        #expect(pieces.append(Array(", world".utf8)) == ", world")
        #expect(pieces.finish() == "")
    }

    @Test func aTwoByteCharacterSplitInTwoComesOutWhole() {
        var pieces = Utf8Pieces()
        #expect(pieces.append([0xC3]) == "")
        #expect(pieces.append([0xA9]) == "é")
        #expect(pieces.finish() == "")
    }

    @Test func anEmojiSplitAfterItsFirstByteComesOutWhole() {
        var pieces = Utf8Pieces()
        let bytes = Array("😀".utf8)
        #expect(bytes == [0xF0, 0x9F, 0x98, 0x80])
        #expect(pieces.append(Array(bytes[0 ..< 1])) == "")
        #expect(pieces.append(Array(bytes[1...])) == "😀")
    }

    @Test func aCharacterSplitInThreeComesOutOnlyWhenItIsComplete() {
        var pieces = Utf8Pieces()
        let bytes = Array("€".utf8)   // E2 82 AC
        #expect(pieces.append([bytes[0]]) == "")
        #expect(pieces.append([bytes[1]]) == "")
        #expect(pieces.append([bytes[2]]) == "€")
    }

    @Test func textBeforeAnUnfinishedCharacterIsNotHeldBack() {
        var pieces = Utf8Pieces()
        #expect(pieces.append(Array("caf".utf8) + [0xC3]) == "caf")
        #expect(pieces.append([0xA9, 0x21]) == "é!")
    }

    @Test func aLoneLeadByteAtTheEndBecomesAReplacementCharacter() {
        var pieces = Utf8Pieces()
        #expect(pieces.append([0xC3]) == "")
        #expect(pieces.finish() == "\u{FFFD}")
        #expect(pieces.finish() == "", "nothing is held after finish")
    }

    @Test func bytesThatNoLaterByteCanCompleteAreNotHeldForever() {
        var pieces = Utf8Pieces()
        let text = pieces.append([0x80, 0x80, 0x80, 0x80])
        #expect(!text.isEmpty, "four stray continuation bytes are text (replacement characters), not held")
        #expect(text.allSatisfy { $0 == "\u{FFFD}" })
        #expect(pieces.finish() == "")
    }
}
