// T-MOB-03 (D-125 extended): while the app is not active, a window above every other one shows
// a plain cover. The cover over the root view (T-MOB-09) does not reach a modal, so the
// camera or the Files picker, shown over the app, would otherwise be in the picture iOS saves for
// the app switcher. This window is above the modals too. Not reviewed or endorsed by the IRS.
import UIKit

@MainActor
final class PrivacyCover {
    private var covers: [UIWindowScene: UIWindow] = [:]

    /// While `active` is false, every scene has a cover window over everything else; when the app
    /// is active again, the covers are hidden and dropped.
    func update(active: Bool) {
        if active {
            for window in covers.values {
                window.isHidden = true
            }
            covers.removeAll()
            return
        }
        for case let scene as UIWindowScene in UIApplication.shared.connectedScenes where covers[scene] == nil {
            let window = UIWindow(windowScene: scene)
            window.windowLevel = .alert + 1
            let controller = UIViewController()
            controller.view.backgroundColor = .systemBackground
            controller.view.accessibilityElementsHidden = true
            window.rootViewController = controller
            window.isHidden = false
            covers[scene] = window
        }
    }
}
