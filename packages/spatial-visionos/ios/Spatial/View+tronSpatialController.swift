// Public entry for host apps: `RCTMainWindow(moduleName:) { $0.tronSpatialController() }`
// or `ContentView().tronSpatialController()` in a plain SwiftUI app.
#if os(visionOS)
import SwiftUI

public extension View {
  /// Lets @nyc-tron/spatial-visionos open and close the scenes declared with
  /// `TronWindow`, `TronVolume` and `TronImmersiveSpace`. Apply once, to the
  /// main window's root view.
  func tronSpatialController() -> some View {
    modifier(TronSpatialControllerModifier())
  }
}
#endif
