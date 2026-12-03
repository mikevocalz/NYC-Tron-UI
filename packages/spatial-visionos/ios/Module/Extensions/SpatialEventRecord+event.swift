// TronSpatialEvent -> the JS record.
extension SpatialEventRecord {
  init(event: TronSpatialEvent) {
    switch event {
    case .scenePhase(let sessionID, let phase):
      self.init(type: "scene-phase", sessionId: sessionID, phase: phase.rawValue, bySystem: false, reason: "")
    case .mainPhase(let phase):
      self.init(type: "main-phase", sessionId: "", phase: phase.rawValue, bySystem: false, reason: "")
    case .dismissed(let sessionID, let bySystem):
      self.init(type: "dismissed", sessionId: sessionID, phase: "", bySystem: bySystem, reason: "")
    case .lost(let sessionID, let reason):
      self.init(type: "lost", sessionId: sessionID, phase: "", bySystem: false, reason: reason)
    }
  }
}
