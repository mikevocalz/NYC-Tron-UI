// Contract permission -> the ARKit provider that backs it. Eye tracking has
// none: visionOS never hands gaze to apps (the system draws hover itself).
#if os(visionOS)
import ARKit

extension TronSpatialPermission {
  var providerKind: TronARKitProviderKind? {
    switch self {
    case .handTracking: .handTracking
    case .sceneUnderstanding: .planeDetection
    case .headTracking, .spatialAnchors: .worldTracking
    case .camera: .cameraFrames
    case .eyeTracking: nil
    }
  }
}
#endif
