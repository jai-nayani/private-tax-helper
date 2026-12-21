// T-APP-02 (D-134): Start leads to the questions, and the documents screen comes after them. Every
// UI test that needs the documents screen answers "None of these" to each group on the way.
import XCTest

enum Questions {
    /// How many groups of questions there are (packages/app/src/questions.ts).
    static let groups = 8

    /// Opens the app, answers the questions and returns once the documents screen shows.
    @MainActor
    static func openTheDocumentsScreen(_ app: XCUIApplication) {
        app.launch()
        let start = app.webViews.links["Start"]
        XCTAssertTrue(start.waitForExistence(timeout: 30), "the landing page did not appear")
        start.tap()
        XCTAssertTrue(app.webViews.staticTexts["A few questions first"].firstMatch.waitForExistence(timeout: 15), "the questions did not appear")

        let none = app.webViews.switches.matching(NSPredicate(format: "label BEGINSWITH %@", "None of these: "))
        XCTAssertTrue(none.firstMatch.waitForExistence(timeout: 15), "the questions have no \"None of these\"")
        XCTAssertEqual(none.count, groups)
        for index in 0 ..< groups {
            none.element(boundBy: index).tap()
        }
        app.webViews.buttons["Continue"].tap()
        XCTAssertTrue(app.webViews.staticTexts["Add your documents"].firstMatch.waitForExistence(timeout: 15), "the documents screen did not appear")
        // The questions end far down a long page; the next screen opens at its top all the same.
        XCTAssertTrue(app.webViews.links["Private Tax Helper (working name)"].firstMatch.isHittable, "the documents screen did not open at its top")
    }
}
