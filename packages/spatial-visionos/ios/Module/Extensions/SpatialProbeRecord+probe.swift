// TronSpatialProbe -> the JS record.
extension SpatialProbeRecord {
  init(probe: TronSpatialProbe) {
    self.init(
      isVisionOS: probe.isVisionOS,
      osVersion: probe.osVersion,
      controllerAttached: probe.controllerAttached,
      supportsMultipleScenes: probe.supportsMultipleScenes,
      handTrackingSupported: probe.handTrackingSupported,
      worldTrackingSupported: probe.worldTrackingSupported,
      planeDetectionSupported: probe.planeDetectionSupported,
      sceneReconstructionSupported: probe.sceneReconstructionSupported,
      declaredScenes: probe.declaredScenes.map(\.rawValue),
      immersiveSpaceOpen: probe.immersiveSpaceOpen,
      foreignImmersiveSpaceOpen: probe.foreignImmersiveSpaceOpen
    )
  }
}
