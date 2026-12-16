// An ImmersiveSpace scene for the host's App body. Declaring it registers the
// mode with the coordinator, so detect() reports immersive-vr (`.full`) or
// immersive-ar (`.mixed`) only when the app can actually open it.
#if os(visionOS)
import SwiftUI

public struct TronImmersiveSpace<Content: View>: Scene {
  private let style: TronImmersiveStyle
  private let content: () -> Content
  @State private var selection: any ImmersionStyle

  public init(_ style: TronImmersiveStyle, @ViewBuilder content: @escaping () -> Content) {
    self.style = style
    self.content = content
    _selection = State(initialValue: Self.immersionStyle(style))
    TronSpatialCoordinator.shared.register(style.sceneKind)
  }

  public var body: some Scene {
    ImmersiveSpace(id: style.sceneKind.sceneID) {
      TronSceneContent(kind: style.sceneKind, panel: nil, content: content)
    }
    .immersionStyle(selection: $selection, in: Self.immersionStyle(style))
  }

  private static func immersionStyle(_ style: TronImmersiveStyle) -> any ImmersionStyle {
    switch style {
    case .full: FullImmersionStyle.full
    case .mixed: MixedImmersionStyle.mixed
    }
  }
}
#endif
