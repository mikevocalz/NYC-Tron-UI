// SwiftUI.ScenePhase -> TronScenePhase. Unknown future phases read as
// inactive: the scene is not known to be in front, and not known to be gone.
import SwiftUI

extension TronScenePhase {
  init(_ phase: ScenePhase) {
    switch phase {
    case .active: self = .active
    case .background: self = .background
    case .inactive: self = .inactive
    @unknown default: self = .inactive
    }
  }
}
