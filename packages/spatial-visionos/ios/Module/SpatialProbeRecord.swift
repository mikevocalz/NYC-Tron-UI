// TronSpatialProbe as JS receives it (src/payload.ts NativeProbe).
import ExpoModulesCore

@Record
struct SpatialProbeRecord {
  var isVisionOS: Bool
  var osVersion: String
  var controllerAttached: Bool
  var supportsMultipleScenes: Bool
  var handTrackingSupported: Bool
  var worldTrackingSupported: Bool
  var planeDetectionSupported: Bool
  var sceneReconstructionSupported: Bool
  var declaredScenes: [String]
  var immersiveSpaceOpen: Bool
  var foreignImmersiveSpaceOpen: Bool
}
