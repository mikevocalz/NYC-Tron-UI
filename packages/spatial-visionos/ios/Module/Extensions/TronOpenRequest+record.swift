// The JS record -> TronOpenRequest. Nil for a mode this module does not know,
// which JS validation should already have refused.
extension TronOpenRequest {
  init?(record: SpatialOpenRequestRecord) {
    guard let kind = TronSceneKind(mode: record.mode) else { return nil }
    let panel = kind.isImmersive
      ? nil
      : TronSpatialPanelValue(
        sessionID: record.sessionId,
        panelID: record.panelId,
        role: record.panelRole,
        widthMeters: record.panelWidth,
        heightMeters: record.panelHeight
      )
    self.init(
      sessionID: record.sessionId,
      kind: kind,
      panel: panel,
      requiredPermissions: record.requiredPermissions.compactMap(TronSpatialPermission.init(rawValue:))
    )
  }
}
