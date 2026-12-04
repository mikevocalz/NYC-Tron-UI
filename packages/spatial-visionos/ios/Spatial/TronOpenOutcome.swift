// Result of asking SwiftUI to open a session's scene. `code` is the string JS
// maps to a contract start result (src/mapping.ts toStartFallback).
public enum TronOpenOutcome: Sendable, Equatable {
  /// `OpenImmersiveSpaceAction.Result.opened`, or the window's content appeared.
  case opened
  /// `OpenImmersiveSpaceAction.Result.userCancelled`.
  case userCancelled
  /// `OpenImmersiveSpaceAction.Result.error`, or a window that never appeared.
  case failed(String)
  /// The host's App body does not declare the scene for this mode.
  case notDeclared
  /// No view carries `.tronSpatialController()`, so there are no scene actions.
  case controllerMissing
  /// An immersive space is already open (ours or another library's).
  case busy
  case notThisPlatform

  public var code: String {
    switch self {
    case .opened: "opened"
    case .userCancelled: "user-cancelled"
    case .failed: "error"
    case .notDeclared: "not-declared"
    case .controllerMissing: "controller-missing"
    case .busy: "busy"
    case .notThisPlatform: "not-this-platform"
    }
  }

  public var message: String {
    if case .failed(let message) = self { return message }
    return ""
  }
}
