// Screen-reader semantics for a NitroUI container. The NitroUI 0.3.0
// renderer's View sets no UIKit accessibility properties, so panes, tabs and
// rail items need this to be labelled, selectable and hidden when covered.
internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

final class HybridAccessibleView: HybridAccessibleViewSpec {
  typealias AllowedChildrenType = any View

  let view = AccessibleUIView(frame: .zero)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []

  var accessibilityLabel: String? {
    didSet { view.accessibilityLabel = accessibilityLabel }
  }

  var accessibilityRole: AccessibilityRole = .none {
    didSet { view.apply(role: accessibilityRole, selected: accessibilitySelected) }
  }

  var accessibilitySelected = false {
    didSet { view.apply(role: accessibilityRole, selected: accessibilitySelected) }
  }

  var accessibilityElementsHidden = false {
    didSet { view.accessibilityElementsHidden = accessibilityElementsHidden }
  }

  var accessibilityViewIsModal = false {
    didSet { view.accessibilityViewIsModal = accessibilityViewIsModal }
  }

  var onAccessibilityActivate: (any Callback<(), Void>)? {
    didSet { view.onActivate = onAccessibilityActivate }
  }

  var onAccessibilityEscape: (any Callback<(), Void>)? {
    didSet { view.onEscape = onAccessibilityEscape }
  }
}
