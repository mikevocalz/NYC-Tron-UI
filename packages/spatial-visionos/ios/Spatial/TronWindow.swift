// A secondary window for `window` sessions. Each session opens its own
// instance, keyed by TronSpatialPanelValue, sized to the panel in meters.
#if os(visionOS)
import SwiftUI

public struct TronWindow<Content: View>: Scene {
  private let content: (TronSpatialPanelValue) -> Content

  public init(@ViewBuilder content: @escaping (TronSpatialPanelValue) -> Content) {
    self.content = content
    TronSpatialCoordinator.shared.register(.window)
  }

  public var body: some Scene {
    WindowGroup(id: TronSceneKind.window.sceneID, for: TronSpatialPanelValue.self) { $panel in
      if let panel {
        TronSceneContent(kind: .window, panel: panel) { content(panel) }
      }
    }
    .windowResizability(.contentSize)
  }
}
#endif
