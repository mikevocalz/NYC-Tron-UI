// The SwiftUI environment actions only a view inside the host's scenes can
// read. `.tronSpatialController()` captures them for the coordinator.
#if os(visionOS)
import SwiftUI

struct TronSceneActions {
  let openWindow: OpenWindowAction
  let dismissWindow: DismissWindowAction
  let openImmersiveSpace: OpenImmersiveSpaceAction
  let dismissImmersiveSpace: DismissImmersiveSpaceAction
}
#endif
