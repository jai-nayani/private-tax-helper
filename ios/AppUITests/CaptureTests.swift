// T-MOB-03: adding a document in the app. "Scan with the camera" opens Apple's scanner over the
// app; the Simulator gives it no picture, so the test closes it, and nothing is added. "Choose from
// Files" opens Apple's picker over the app, and closing the picker without choosing leaves the list
// as it was.
import XCTest

final class CaptureTests: XCTestCase {
    @MainActor
    private func openTheDocumentsScreen() -> XCUIApplication {
        let app = XCUIApplication()
        app.launch()
        let start = app.webViews.links["Start"]
        XCTAssertTrue(start.waitForExistence(timeout: 30), "the landing page did not appear")
        start.tap()
        let heading = app.webViews.staticTexts["Add your documents"].firstMatch
        XCTAssertTrue(heading.waitForExistence(timeout: 15), "the documents screen did not appear")
        return app
    }

    /// Apple's scanner, not the app, asks for the camera and says when it cannot use it: the
    /// test answers the camera question with "Don't Allow" when iOS asks it, accepts the scanner's
    /// own message, then closes the scanner. Whether the scanner then reports a cancel or a
    /// failure is Apple's choice, so either sentence is accepted; both add nothing.
    @MainActor
    func testTheScannerOpensOverTheAppAndClosesWithNothingAdded() throws {
        let app = openTheDocumentsScreen()
        let scan = app.webViews.buttons["Scan with the camera"]
        XCTAssertTrue(scan.waitForExistence(timeout: 15), "the documents screen has no \"Scan with the camera\" button")
        scan.tap()

        // The scanner's close button (measured on the iOS 26 Simulator: labelled "Cancel").
        let close = app.buttons["Cancel"]
        XCTAssertTrue(close.waitForExistence(timeout: 15), "the scanner did not open")
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let dontAllow = springboard.alerts.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Don")).firstMatch
        if dontAllow.waitForExistence(timeout: 5) {
            dontAllow.tap()
        }
        let ok = app.alerts.buttons["OK"]
        if ok.waitForExistence(timeout: 5) {
            ok.tap()
        }
        // A tap while the scanner's message is going away can be lost: tap until the scanner closes.
        for _ in 0 ..< 3 where close.exists {
            if close.isHittable { close.tap() }
            _ = close.waitForNonExistence(timeout: 5)
        }
        XCTAssertFalse(close.exists, "the scanner did not close")

        XCTAssertTrue(app.webViews.staticTexts["No documents yet."].firstMatch.waitForExistence(timeout: 15),
                      "the documents screen was not shown again, or a document was added")
        let notice = app.webViews.staticTexts.matching(NSPredicate(format: "label IN %@", [
            "No document added.",
            "The document could not be read. Try again, or type the boxes in.",
        ])).firstMatch
        XCTAssertTrue(notice.waitForExistence(timeout: 15), "the screen did not say what happened to the scan")
        XCTAssertTrue(scan.isEnabled, "the scan button stayed disabled after the scanner closed")
    }

    @MainActor
    func testTheFilesPickerOpensAndCloses() throws {
        let app = openTheDocumentsScreen()
        let files = app.webViews.buttons["Choose from Files"]
        XCTAssertTrue(files.waitForExistence(timeout: 15), "the documents screen has no \"Choose from Files\" button")
        files.tap()
        let close = FilesPicker.closeButton(in: app)
        XCTAssertTrue(close.waitForExistence(timeout: 15), "the Files picker did not open")
        close.tap()
        XCTAssertTrue(app.webViews.staticTexts["No documents yet."].firstMatch.waitForExistence(timeout: 15),
                      "the documents screen was not shown again, or a document was added")
        XCTAssertTrue(app.webViews.staticTexts["No document added."].firstMatch.waitForExistence(timeout: 15),
                      "the screen did not say that no document was added")
    }
}
