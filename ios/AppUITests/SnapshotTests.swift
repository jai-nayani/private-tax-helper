// T-MOB-09 (D-123 g): when the app leaves the foreground, the screen it shows is a plain cover,
// so the picture iOS saves for the app switcher holds nothing the user entered. When the app
// comes back, the user is on the same screen, and the cover is gone: a tap reaches the page. The
// web view is never removed or reloaded, so this only covers and uncovers; the picture itself is
// checked by ios/scripts/check-snapshot.mjs after the tests.
// T-MOB-03: the Files picker is open when the app leaves the foreground, so the picture must be
// the plain cover with a modal over the screen too, and the picker is still there when the app
// comes back.
import Foundation
import XCTest

final class SnapshotTests: XCTestCase {
    @MainActor
    func testTheCoverStaysUpWhenTheAppLeavesTheForeground() throws {
        let app = XCUIApplication()
        app.launch()
        let start = app.webViews.links["Start"]
        XCTAssertTrue(start.waitForExistence(timeout: 30), "the landing page did not appear")
        start.tap()
        let heading = app.webViews.staticTexts["Add your documents"].firstMatch
        XCTAssertTrue(heading.waitForExistence(timeout: 15), "the documents screen did not appear")

        // T-MOB-03: Apple's Files picker is shown over the screen, so a modal is up when the app
        // leaves the foreground.
        let files = app.webViews.buttons["Choose from Files"]
        XCTAssertTrue(files.waitForExistence(timeout: 15), "the documents screen has no \"Choose from Files\" button")
        files.tap()
        let close = FilesPicker.closeButton(in: app)
        XCTAssertTrue(close.waitForExistence(timeout: 15), "the Files picker did not open")

        // Home takes the app to the background; iOS takes its picture of the screen on the way.
        XCUIDevice.shared.press(.home)
        let background = [XCUIApplication.State.runningBackground, .runningBackgroundSuspended].map(\.rawValue)
        let left = XCTNSPredicateExpectation(predicate: NSPredicate(format: "state IN %@", background), object: app)
        XCTAssertEqual(XCTWaiter.wait(for: [left], timeout: 15), .completed, "the app did not leave the foreground")

        app.activate()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15), "the app did not come back to the foreground")
        XCTAssertTrue(close.waitForExistence(timeout: 15), "the Files picker was not shown again")
        close.tap()
        XCTAssertTrue(heading.waitForExistence(timeout: 15), "the documents screen was not shown again")

        // The cover is gone: a tap on the page reaches it and moves to the next screen.
        let typeW2 = app.webViews.links["Form W-2"]
        XCTAssertTrue(typeW2.waitForExistence(timeout: 15), "the documents screen has no Form W-2 link")
        typeW2.tap()
        XCTAssertTrue(app.webViews.staticTexts["Type in a Form W-2"].firstMatch.waitForExistence(timeout: 15),
                      "a tap after the app came back did not reach the page")
    }
}
