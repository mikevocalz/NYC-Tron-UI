// Division and occlusion regions of a view, inactive ones included: a flat
// device reports its fold at zero width but still says where it runs.
internal import UIKit

extension UIView {
  func reservedRegionRecords() -> [ReservedRegionRecord] {
#if canImport(UIKit, _version: 9127.0.85)
    guard #available(iOS 27.1, *) else { return [] }
    let regions =
      reservedRegions(kind: .division, options: [.includeInactive])
      + reservedRegions(kind: .occlusion, options: [.includeInactive])
    return regions.map { ReservedRegionRecord(region: $0) }
#else
    return []
#endif
  }
}
