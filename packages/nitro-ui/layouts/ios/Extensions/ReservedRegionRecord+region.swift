// UIView.ReservedRegion -> the record JS receives. UIKit regions carry no
// orientation, state, occlusion type or separating flag; those stay nil.
internal import UIKit

#if canImport(UIKit, _version: 9127.0.85)
@available(iOS 27.1, *)
extension ReservedRegionRecord {
  init(region: UIView.ReservedRegion) {
    self.init(
      kind: region.kind == .division ? "division" : "occlusion",
      x: region.frame.origin.x,
      y: region.frame.origin.y,
      width: region.frame.size.width,
      height: region.frame.size.height,
      margins: RegionMargins(insets: region.margins),
      active: region.isActive,
      orientation: nil,
      state: nil,
      occlusionType: nil,
      separating: nil
    )
  }
}
#endif
