import Testing
@testable import PrivateTaxHelper

@Suite("AnswerEndTests")
struct AnswerEndTests {
    @Test func keepsThePreambleAndCutsJunkAfterNestedObject() {
        var end = AnswerEnd()
        let piece = #"Before {"a":{"b":[{"c":"braces } { in string"}]}}"#
        let kept = end.keep(piece + " extra {}")
        #expect(kept == piece)
        #expect(end.ended)
        let ignored = end.keep("another piece")
        #expect(ignored.isEmpty)
    }

    @Test func tracksEscapesAndDepthAcrossPieces() {
        var end = AnswerEnd()
        let pieces = ["preamble ", "{", #""a":""#, "\\", #""}{"#, "\\", "\\", #"","b":"#, "{}"]
        for piece in pieces {
            let kept = end.keep(piece)
            #expect(kept == piece)
            #expect(!end.ended)
        }
        let last = end.keep("}after")
        #expect(last == "}")
        #expect(end.ended)
    }

    @Test func textWithoutAnObjectNeverEnds() {
        var end = AnswerEnd()
        for piece in ["plain text ", "a stray } ", "and more"] {
            let kept = end.keep(piece)
            #expect(kept == piece)
            #expect(!end.ended)
        }
    }
}
