// The four scenes a host app can declare for NYC-Tron spatial sessions, and
// the SwiftUI scene id each one uses. The ids are fixed so the host's App
// body, the coordinator and JS agree without configuration.
public enum TronSceneKind: String, CaseIterable, Sendable {
  case window
  case volume
  case immersiveFull = "immersive-full"
  case immersiveMixed = "immersive-mixed"

  /// Contract mode names (`@nyc-tron/core/spatial-provider` SpatialMode).
  public init?(mode: String) {
    switch mode {
    case "window": self = .window
    case "volume": self = .volume
    case "immersive-vr": self = .immersiveFull
    case "immersive-ar": self = .immersiveMixed
    default: return nil
    }
  }

  /// The id passed to `WindowGroup(id:)`, `ImmersiveSpace(id:)`,
  /// `openWindow(id:value:)` and `openImmersiveSpace(id:)`.
  public var sceneID: String { "nyc-tron.spatial.\(rawValue)" }

  public var mode: String {
    switch self {
    case .window: "window"
    case .volume: "volume"
    case .immersiveFull: "immersive-vr"
    case .immersiveMixed: "immersive-ar"
    }
  }

  public var isImmersive: Bool { self == .immersiveFull || self == .immersiveMixed }
}
