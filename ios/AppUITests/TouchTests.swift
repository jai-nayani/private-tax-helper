// T-MOB-02: the app answers touch. The screens run inside the app's web view, and a tap moves
// from the landing page to "Add your documents". This found a crash: a web view made before its
// window existed brought the app down on the first touch.
import XCTest

final class TouchTests: XCTestCase {
    @MainActor
    func testTheScreensAnswerTouchInsideTheApp() throws {
        let app = XCUIApplication()
        app.launch()
        let start = app.webViews.links["Start"]
        XCTAssertTrue(start.waitForExistence(timeout: 30), "the landing page did not appear")
        start.tap()
        let heading = app.webViews.staticTexts["Add your documents"].firstMatch
        XCTAssertTrue(heading.waitForExistence(timeout: 15), "the documents screen did not appear")
        XCTAssertEqual(app.state, .runningForeground)
    }
}
