// T-MOB-02: the app answers touch. The screens run inside the app's web view, and a tap moves
// from the landing page through the questions to "Add your documents". This found a crash: a web view made before its
// window existed brought the app down on the first touch.
import XCTest

final class TouchTests: XCTestCase {
    @MainActor
    func testTheScreensAnswerTouchInsideTheApp() throws {
        let app = XCUIApplication()
        Questions.openTheDocumentsScreen(app)
        XCTAssertEqual(app.state, .runningForeground)
    }
}
