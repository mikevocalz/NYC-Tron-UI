// The UIKit view behind AccessibleView. It lays out like any NitroUI
// container and answers VoiceOver's activate and escape actions through the
// closures its hybrid object sets.
internal import NitroModules
internal import UIKit

final class AccessibleUIView: UIView {
  var onActivate: (any Callback<(), Void>)?
  var onEscape: (any Callback<(), Void>)?

  override func accessibilityActivate() -> Bool {
    guard let onActivate else { return false }
    onActivate.callAndForget()
    return true
  }

  override func accessibilityPerformEscape() -> Bool {
    guard let onEscape else { return false }
    onEscape.callAndForget()
    return true
  }
}
