// A volumetric window for `volume` sessions. Width and height follow the
// panel; depth comes from the host, because SpatialPanelSpec has no depth.
#if os(visionOS)
import SwiftUI

public struct TronVolume<Content: View>: Scene {
  private let depthMeters: Double
  private let content: (TronSpatialPanelValue) -> Content

  public init(depthMeters: Double = 0.4, @ViewBuilder content: @escaping (TronSpatialPanelValue) -> Content) {
    self.depthMeters = depthMeters
    self.content = content
    TronSpatialCoordinator.shared.register(.volume)
  }

  public var body: some Scene {
    WindowGroup(id: TronSceneKind.volume.sceneID, for: TronSpatialPanelValue.self) { $panel in
      if let panel {
        TronSceneContent(kind: .volume, panel: panel) { content(panel) }
      }
    }
    .windowStyle(.volumetric)
    .defaultSize(width: 0.6, height: 0.6, depth: depthMeters, in: .meters)
    .windowResizability(.contentSize)
  }
}
#endif
