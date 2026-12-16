// The key window's root view: the coordinate space the NitroUI root lays out
// in, and the view whose reserved regions matter to layout.
internal import UIKit

extension UIWindow {
  static var keyRootView: UIView? {
    keyRootViewController?.view
  }

  static var keyRootViewController: UIViewController? {
    UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap { $0.windows }
      .first { $0.isKeyWindow }?
      .rootViewController
  }
}
