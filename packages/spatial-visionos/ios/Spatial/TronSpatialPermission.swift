// Contract permission names (`SpatialPermission` in @nyc-tron/core).
public enum TronSpatialPermission: String, CaseIterable, Sendable {
  case handTracking = "hand-tracking"
  case sceneUnderstanding = "scene-understanding"
  case eyeTracking = "eye-tracking"
  case headTracking = "head-tracking"
  case spatialAnchors = "spatial-anchors"
  case camera
}
