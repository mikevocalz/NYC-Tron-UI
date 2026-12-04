// A hidden, window-sized view that reports every layout pass of the key
// window. UIKit posts no reserved-region change notification, and a read
// made while the window is resizing (a fold or unfold) still returns the
// previous panel's regions. Layout and safe-area passes run after UIKit
// applies the new geometry, so the regions are read again from here.
internal import UIKit

final class ReservedRegionsObserverView: UIView {
  var onLayout: (() -> Void)?

  override init(frame: CGRect) {
    super.init(frame: frame)
    isHidden = true
    isUserInteractionEnabled = false
    accessibilityElementsHidden = true
    autoresizingMask = [.flexibleWidth, .flexibleHeight]
  }

  required init?(coder: NSCoder) {
    fatalError("ReservedRegionsObserverView is created in code only")
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    onLayout?()
  }

  override func safeAreaInsetsDidChange() {
    super.safeAreaInsetsDidChange()
    onLayout?()
  }

  override func traitCollectionDidChange(_ previousTraitCollection: UITraitCollection?) {
    super.traitCollectionDidChange(previousTraitCollection)
    onLayout?()
  }
}
