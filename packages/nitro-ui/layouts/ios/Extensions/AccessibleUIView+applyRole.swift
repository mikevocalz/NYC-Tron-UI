// AccessibilityRole -> UIKit. `button`, `tab` and `header` make the view one
// element read by its label; `region` keeps the children reachable and groups
// them under the label; `none` leaves the children as they are.
internal import UIKit

extension AccessibleUIView {
  func apply(role: AccessibilityRole, selected: Bool) {
    var traits: UIAccessibilityTraits = []
    switch role {
    case .none:
      isAccessibilityElement = false
      accessibilityContainerType = .none
    case .region:
      isAccessibilityElement = false
      accessibilityContainerType = .semanticGroup
    case .button, .tab:
      isAccessibilityElement = true
      accessibilityContainerType = .none
      traits.insert(.button)
    case .header:
      isAccessibilityElement = true
      accessibilityContainerType = .none
      traits.insert(.header)
    }
    if selected {
      traits.insert(.selected)
    }
    accessibilityTraits = traits
  }
}
