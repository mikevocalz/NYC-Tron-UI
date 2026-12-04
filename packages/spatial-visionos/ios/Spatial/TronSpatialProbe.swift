// Capability facts read from the running process. JS derives the contract's
// SpatialCapabilities from them; nothing here is assumed or defaulted to true.
public struct TronSpatialProbe: Sendable, Equatable {
  public var isVisionOS = false
  public var osVersion = ""
  /// `.tronSpatialController()` has captured the SwiftUI scene actions.
  public var controllerAttached = false
  public var supportsMultipleScenes = false
  public var handTrackingSupported = false
  public var worldTrackingSupported = false
  public var planeDetectionSupported = false
  public var sceneReconstructionSupported = false
  public var declaredScenes: [TronSceneKind] = []
  /// One of this package's immersive spaces is open.
  public var immersiveSpaceOpen = false
  /// Some immersive scene is connected that this package did not open
  /// (another library's space, Viro's for example).
  public var foreignImmersiveSpaceOpen = false

  public init() {}
}
