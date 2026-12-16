// One start request after JS validated it.
public struct TronOpenRequest: Sendable {
  public let sessionID: String
  public let kind: TronSceneKind
  /// Present for window and volume sessions.
  public let panel: TronSpatialPanelValue?
  /// ARKit data the session cannot run without. Losing any of it ends the
  /// session as `lost`.
  public let requiredPermissions: [TronSpatialPermission]

  public init(sessionID: String, kind: TronSceneKind, panel: TronSpatialPanelValue?, requiredPermissions: [TronSpatialPermission]) {
    self.sessionID = sessionID
    self.kind = kind
    self.panel = panel
    self.requiredPermissions = requiredPermissions
  }
}
