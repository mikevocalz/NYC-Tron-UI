// Wraps the host's content in every Tron scene. It reports the scene's
// appearance, phase and disappearance to the coordinator, and sizes window
// and volume content to the panel's meters with the device's own
// meters-to-points conversion.
#if os(visionOS)
import SwiftUI

struct TronSceneContent<Content: View>: View {
  let kind: TronSceneKind
  let panel: TronSpatialPanelValue?
  @ViewBuilder let content: () -> Content

  @Environment(\.scenePhase) private var scenePhase
  @Environment(\.physicalMetrics) private var metrics

  var body: some View {
    sized(content())
      .onAppear {
        TronSpatialCoordinator.shared.sceneAppeared(kind, panel: panel)
        TronSpatialCoordinator.shared.scenePhaseChanged(kind, sessionID: panel?.sessionID, phase: TronScenePhase(scenePhase))
      }
      .onChange(of: scenePhase) { _, phase in
        TronSpatialCoordinator.shared.scenePhaseChanged(kind, sessionID: panel?.sessionID, phase: TronScenePhase(phase))
      }
      .onDisappear {
        TronSpatialCoordinator.shared.sceneDisappeared(kind, sessionID: panel?.sessionID)
      }
  }

  @ViewBuilder
  private func sized(_ view: Content) -> some View {
    if let panel {
      view.frame(
        width: metrics.convert(panel.widthMeters, from: .meters),
        height: metrics.convert(panel.heightMeters, from: .meters)
      )
    } else {
      view
    }
  }
}
#endif
