// What the coordinator observed, in the order it observed it. JS turns these
// into contract session events (paused/resumed/ended/lost).
public enum TronSpatialEvent: Sendable, Equatable {
  /// The session's own scene (window, volume or immersive space) changed phase.
  case scenePhase(sessionID: String, phase: TronScenePhase)
  /// The host's main window, the one carrying `.tronSpatialController()`.
  case mainPhase(TronScenePhase)
  /// The session's scene went away. `bySystem` is true when the app did not
  /// ask for it: Digital Crown, the window's close button, the system.
  case dismissed(sessionID: String, bySystem: Bool)
  /// ARKit stopped delivering what the session requires.
  case lost(sessionID: String, reason: String)
}
