// The two immersion styles the contract has modes for. `.full` hides
// passthrough (immersive-vr); `.mixed` keeps it (immersive-ar).
public enum TronImmersiveStyle: Sendable {
  case full
  case mixed

  public var sceneKind: TronSceneKind {
    switch self {
    case .full: .immersiveFull
    case .mixed: .immersiveMixed
    }
  }
}
