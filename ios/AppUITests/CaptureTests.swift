// T-MOB-03: adding a document in the app. A Simulator has no camera, so "Scan with the camera"
// says so on the screen and shows nothing over it. "Choose from Files" opens Apple's picker over
// the app, and closing the picker without choosing leaves the list as it was.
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

    @MainActor
    func testTheCameraIsNotAvailableOnASimulator() throws {
        let app = openTheDocumentsScreen()
        let scan = app.webViews.buttons["Scan with the camera"]
        XCTAssertTrue(scan.waitForExistence(timeout: 15), "the documents screen has no \"Scan with the camera\" button")
        scan.tap()
        let message = app.webViews.staticTexts["The camera scanner is not available on this iPhone. Choose from Files instead."].firstMatch
        XCTAssertTrue(message.waitForExistence(timeout: 15), "the screen did not say that the scanner is not available")
        XCTAssertTrue(app.webViews.staticTexts["No documents yet."].firstMatch.exists, "a document was added")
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
