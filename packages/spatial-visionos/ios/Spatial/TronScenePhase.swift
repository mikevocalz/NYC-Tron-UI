// SwiftUI ScenePhase as JS receives it. JS decides what a phase means for a
// session (see src/mapping.ts phaseEvent), so native reports facts only.
public enum TronScenePhase: String, Sendable {
  case active
  case inactive
  case background
}
