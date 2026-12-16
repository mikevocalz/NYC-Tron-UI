// The ARKit data provider that backs a contract permission. Several
// permissions share one provider (head tracking and anchors both come from
// world tracking), so the monitor runs each kind once.
#if os(visionOS)
import ARKit

enum TronARKitProviderKind: Hashable, Sendable {
  case handTracking
  case planeDetection
  case worldTracking
  case cameraFrames

  var isSupported: Bool {
    switch self {
    case .handTracking: HandTrackingProvider.isSupported
    case .planeDetection: PlaneDetectionProvider.isSupported
    case .worldTracking: WorldTrackingProvider.isSupported
    case .cameraFrames:
      if #available(visionOS 2.0, *) { CameraFrameProvider.isSupported } else { false }
    }
  }

  var authorizationTypes: [ARKitSession.AuthorizationType] {
    switch self {
    case .handTracking: HandTrackingProvider.requiredAuthorizations
    case .planeDetection: PlaneDetectionProvider.requiredAuthorizations
    case .worldTracking: WorldTrackingProvider.requiredAuthorizations
    case .cameraFrames:
      if #available(visionOS 2.0, *) { CameraFrameProvider.requiredAuthorizations } else { [] }
    }
  }

  /// A provider the lifecycle monitor can run. Camera frames need a format
  /// choice that belongs to the app, so the monitor never runs them.
  func makeProvider() -> (any DataProvider)? {
    switch self {
    case .handTracking: HandTrackingProvider()
    case .planeDetection: PlaneDetectionProvider(alignments: [.horizontal, .vertical])
    case .worldTracking: WorldTrackingProvider()
    case .cameraFrames: nil
    }
  }
}
#endif
