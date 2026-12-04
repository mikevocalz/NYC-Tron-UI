// Captures the scene actions and the main window's phase for the
// coordinator. Attach once, to the root view of the host's main window.
#if os(visionOS)
import SwiftUI

struct TronSpatialControllerModifier: ViewModifier {
  @Environment(\.openWindow) private var openWindow
  @Environment(\.dismissWindow) private var dismissWindow
  @Environment(\.openImmersiveSpace) private var openImmersiveSpace
  @Environment(\.dismissImmersiveSpace) private var dismissImmersiveSpace
  @Environment(\.scenePhase) private var scenePhase

  func body(content: Content) -> some View {
    content
      .onAppear {
        let actions = TronSceneActions(
          openWindow: openWindow,
          dismissWindow: dismissWindow,
          openImmersiveSpace: openImmersiveSpace,
          dismissImmersiveSpace: dismissImmersiveSpace
        )
        TronSpatialCoordinator.shared.attach(actions, phase: TronScenePhase(scenePhase))
      }
      .onChange(of: scenePhase) { _, phase in
        TronSpatialCoordinator.shared.mainPhaseChanged(TronScenePhase(phase))
      }
  }
}
#endif
