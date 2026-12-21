// T-MOB-06: the page text moved out of the Debug-only harness must be the text the harness wrote.
#if DEBUG
import CoreGraphics
import Testing
@testable import PrivateTaxHelper

struct ModelPageTextTests {
    private static let words = ReadingOrder.sorted([
        ("Box", 10, 100), ("1", 40, 100), ("87908.29", 10, 80), ("A", 10, 60), ("B", 200, 62), ("tilted", 10, 40), ("line", 60, 43), ("here", 110, 46),
    ].map { text, x, y in Word(text: text, box: CGRect(x: x, y: y, width: 40, height: 10), confidence: 1) })

    @Test(arguments: ["lines", "lines-gaps", "lines-gaps-level", "columns"])
    func writesWhatTheHarnessWrote(layout: String) {
        #expect(ModelPageText.pageText(Self.words, layout: layout) == GateRun.pageText(Self.words, layout: layout))
    }
}
#endif
