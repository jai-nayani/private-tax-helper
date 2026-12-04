// T-MOB-03 (D-125 extended): while the app is not active, a window above every other one,
// modals included, shows a plain cover, so the camera or the Files picker is not in the picture
// iOS saves for the app switcher. When the app is active again the cover is gone.
import Testing
import UIKit
@testable import PrivateTaxHelper

@MainActor
struct PrivacyCoverTests {
    private var scenes: [UIWindowScene] {
        UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    }

    /// The visible windows above the alert level: the covers, and whatever else was already there.
    private var windowsAboveAlerts: [UIWindow] {
        scenes.flatMap(\.windows).filter { $0.windowLevel > .alert && !$0.isHidden }
    }

    @Test func putsAWindowAboveEveryModalWhileTheAppIsNotActive() {
        #expect(!scenes.isEmpty, "the tests run in the app, which has a scene")
        let existing = Set(windowsAboveAlerts.map(ObjectIdentifier.init))
        let cover = PrivacyCover()

        cover.update(active: false)
        let added = windowsAboveAlerts.filter { !existing.contains(ObjectIdentifier($0)) }
        #expect(added.count == scenes.count, "one cover window for each scene")
        #expect(added.allSatisfy { $0.rootViewController?.view.accessibilityElementsHidden == true }, "hidden from VoiceOver")

        cover.update(active: true)
        #expect(windowsAboveAlerts.filter { !existing.contains(ObjectIdentifier($0)) }.isEmpty, "no cover is left")
    }

    @Test func makesOneCoverForEachSceneHoweverOftenItIsAskedTo() {
        let before = windowsAboveAlerts.count
        let cover = PrivacyCover()
        cover.update(active: false)
        cover.update(active: false)
        cover.update(active: false)
        #expect(windowsAboveAlerts.count == before + scenes.count)
        cover.update(active: true)
        cover.update(active: true)
        #expect(windowsAboveAlerts.count == before)
    }

    @Test func coversAgainAfterTheAppWasActiveInBetween() {
        let before = windowsAboveAlerts.count
        let cover = PrivacyCover()
        cover.update(active: false)
        cover.update(active: true)
        cover.update(active: false)
        #expect(windowsAboveAlerts.count == before + scenes.count)
        cover.update(active: true)
        #expect(windowsAboveAlerts.count == before)
    }
}
