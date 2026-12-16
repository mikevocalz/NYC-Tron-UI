// iPadOS 26 windowed apps show window controls in the top leading corner.
// UIKit reports the space they need as the difference between the safe area
// adapted around them and the plain safe area.
internal import UIKit

extension UIView {
  func windowControlsInsetsRecord() -> WindowControlsInsetsRecord {
    let none = WindowControlsInsetsRecord(leading: 0, trailing: 0, height: 0)
#if compiler(>=6.2)
    guard #available(iOS 26.0, *) else { return none }
    let plain = directionalEdgeInsets(for: .safeArea())
    let horizontal = directionalEdgeInsets(for: .safeArea(cornerAdaptation: .horizontal))
    let vertical = directionalEdgeInsets(for: .safeArea(cornerAdaptation: .vertical))
    return WindowControlsInsetsRecord(
      leading: max(0, horizontal.leading - plain.leading),
      trailing: max(0, horizontal.trailing - plain.trailing),
      height: max(0, vertical.top - plain.top)
    )
#else
    return none
#endif
  }
}
