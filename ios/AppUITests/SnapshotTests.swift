// T-MOB-09 (D-123 g): when the app leaves the foreground, the screen it shows is a plain cover,
// so the picture iOS saves for the app switcher holds nothing the user entered. When the app
// comes back, the user is on the same screen, with what they entered. The web view is never
// removed or reloaded, so this only covers and uncovers; the picture itself is checked by
// ios/scripts/check-snapshot.mjs after the tests.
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

        XCUIDevice.shared.press(.home)
        XCTAssertTrue(app.waitUntil { $0.state == .runningBackground || $0.state == .runningBackgroundSuspended },
                      timeout: 15, "the app did not leave the foreground")
        app.activate()
        XCTAssertTrue(app.waitUntil { $0.state == .runningForeground },
                      timeout: 15, "the app did not come back to the foreground")
        XCTAssertTrue(heading.exists, "the documents screen was not shown again after the cover")
        XCTAssertEqual(app.state, .runningForeground)
    }
}
