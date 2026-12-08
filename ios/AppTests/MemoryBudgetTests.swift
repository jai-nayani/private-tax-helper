// T-MOB-05a (D-128, D-120 g): the memory rule for loading a model. Not reviewed or endorsed by
// the IRS.
import Testing
@testable import PrivateTaxHelper

@Suite("MemoryBudgetTests")
struct MemoryBudgetTests {
    @Test func theMarginIsHalfAGigabyte() {
        #expect(MemoryBudget.margin == 512 * 1024 * 1024)
    }

    @Test func requiresTheFilesPlusTheMargin() {
        #expect(MemoryBudget.required(fileBytes: 0) == MemoryBudget.margin)
        #expect(MemoryBudget.required(fileBytes: 563_036_064) == 563_036_064 + 536_870_912)
    }

    @Test func noFigureFromiOSMeansAllowed() {
        #expect(MemoryBudget.allows(required: MemoryBudget.required(fileBytes: 10_000_000_000), available: 0))
    }

    @Test func allowsWhenThereIsEnoughAndRefusesWhenThereIsNot() {
        let required = MemoryBudget.required(fileBytes: 700_000_000)
        #expect(MemoryBudget.allows(required: required, available: required + 1))
        #expect(MemoryBudget.allows(required: required, available: required), "exactly enough is enough")
        #expect(!MemoryBudget.allows(required: required, available: required - 1))
        #expect(!MemoryBudget.allows(required: required, available: 1))
    }
}
