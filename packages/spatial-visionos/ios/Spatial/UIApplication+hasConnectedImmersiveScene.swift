// Whether any immersive space scene is connected right now. visionOS allows
// one open immersive space per app; if this is true and the space is not
// ours, another library (Viro's ImmersiveSpace, for one) owns it.
#if os(visionOS)
import UIKit

extension UIApplication {
  var hasConnectedImmersiveScene: Bool {
    connectedScenes.contains { $0.session.role == .immersiveSpaceApplication && $0.activationState != .unattached }
  }
}
#endif
