// T-MOB-03: the button that closes the Files picker, for the UI tests that open it. The picker is
// Apple's own screen; the iOS 26 picker's close button has been called "Cancel" and "Close".
import XCTest

enum FilesPicker {
    @MainActor
    static func closeButton(in app: XCUIApplication) -> XCUIElement {
        app.buttons.matching(NSPredicate(format: "label IN %@", ["Cancel", "Close"])).firstMatch
    }
}
