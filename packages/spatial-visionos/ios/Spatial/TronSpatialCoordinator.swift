// Main-actor owner of every NYC-Tron spatial scene the app opens.
//
// SwiftUI scenes exist only in the app's `App.body`, and the actions that
// open them (`openWindow`, `openImmersiveSpace`, ...) only reach views inside
// those scenes. `.tronSpatialController()` hands the actions to this object;
// the scene helpers (`TronImmersiveSpace`, `TronVolume`, `TronWindow`)
// register the scenes the host declared and report each scene's appearance,
// phase and disappearance back here. The Expo module drives it through
// `TronSpatialBridge`. Same approach as Viro's ViroImmersiveCoordinator, with
// scene results reported instead of logged.
#if os(visionOS)
import SwiftUI
import ARKit
import UIKit

@MainActor
public final class TronSpatialCoordinator {
  public static let shared = TronSpatialCoordinator()

  /// How long a window or volume may take to show its content after
  /// `openWindow` before the start counts as failed. `openWindow` returns no
  /// result, so the content's appearance is the only confirmation.
  static let windowAppearTimeout: Duration = .seconds(10)

  private var actions: TronSceneActions?
  private var declared: Set<TronSceneKind> = []
  private var mainPhase: TronScenePhase = .active
  private var immersive: (sessionID: String, kind: TronSceneKind)?
  /// The current immersive session's content has appeared. A disappearance
  /// before that belongs to an earlier space, not this session.
  private var immersiveShown = false
  /// A dismissal the app asked for is in flight; its onDisappear is not the
  /// system's.
  private var dismissingImmersive = false
  private var windows: [String: (kind: TronSceneKind, panel: TronSpatialPanelValue)] = [:]
  private var pendingAppear: [String: CheckedContinuation<Bool, Never>] = [:]
  private var appearTimeouts: [String: Task<Void, Never>] = [:]
  private var sinkOwner: ObjectIdentifier?
  private let monitor = TronARKitMonitor()

  /// Receives every lifecycle fact; the Expo module forwards it to JS.
  private(set) var eventSink: (@MainActor (TronSpatialEvent) -> Void)?

  func setEventSink(_ sink: @escaping @MainActor (TronSpatialEvent) -> Void, owner: ObjectIdentifier) {
    eventSink = sink
    sinkOwner = owner
  }

  /// Clears the sink only if `owner` installed it, so a module torn down
  /// after its replacement attached cannot silence the replacement.
  func clearEventSink(owner: ObjectIdentifier) {
    guard sinkOwner == owner else { return }
    eventSink = nil
    sinkOwner = nil
  }

  private init() {}

  // MARK: Host integration

  /// Called by the scene helpers. A host that declares its own scene with a
  /// `TronSceneKind.sceneID` calls this itself.
  public func register(_ kind: TronSceneKind) {
    declared.insert(kind)
  }

  func attach(_ actions: TronSceneActions, phase: TronScenePhase) {
    self.actions = actions
    mainPhase = phase
  }

  func mainPhaseChanged(_ phase: TronScenePhase) {
    guard phase != mainPhase else { return }
    mainPhase = phase
    eventSink?(.mainPhase(phase))
  }

  // MARK: Reads

  func probe() -> TronSpatialProbe {
    var probe = TronSpatialProbe()
    probe.isVisionOS = true
    probe.osVersion = UIDevice.current.systemVersion
    probe.controllerAttached = actions != nil
    probe.supportsMultipleScenes = UIApplication.shared.supportsMultipleScenes
    probe.handTrackingSupported = HandTrackingProvider.isSupported
    probe.worldTrackingSupported = WorldTrackingProvider.isSupported
    probe.planeDetectionSupported = PlaneDetectionProvider.isSupported
    probe.sceneReconstructionSupported = SceneReconstructionProvider.isSupported
    probe.declaredScenes = TronSceneKind.allCases.filter(declared.contains)
    probe.immersiveSpaceOpen = immersive != nil
    probe.foreignImmersiveSpaceOpen = immersive == nil && UIApplication.shared.hasConnectedImmersiveScene
    return probe
  }

  // MARK: Open and close

  func open(_ request: TronOpenRequest) async -> TronOpenOutcome {
    guard let actions else { return .controllerMissing }
    guard declared.contains(request.kind) else { return .notDeclared }
    if request.kind.isImmersive {
      return await openImmersive(request, actions: actions)
    }
    guard let panel = request.panel else { return .failed("Window and volume sessions need panel geometry") }
    return await openWindow(request.kind, panel: panel, actions: actions)
  }

  func close(sessionID: String) async {
    guard let actions else { return }
    if let current = immersive, current.sessionID == sessionID {
      // Cleared first so the scene's onDisappear reads as app-initiated.
      immersive = nil
      immersiveShown = false
      monitor.stop()
      dismissingImmersive = true
      await actions.dismissImmersiveSpace()
      dismissingImmersive = false
      return
    }
    if let window = windows.removeValue(forKey: sessionID) {
      resolveAppear(sessionID, appeared: false)
      actions.dismissWindow(id: window.kind.sceneID, value: window.panel)
    }
  }

  /// Closes every session this coordinator opened (the JS runtime that owned
  /// them is going away).
  func closeAll() async {
    if let current = immersive { await close(sessionID: current.sessionID) }
    for sessionID in Array(windows.keys) { await close(sessionID: sessionID) }
  }

  private func openImmersive(_ request: TronOpenRequest, actions: TronSceneActions) async -> TronOpenOutcome {
    // One immersive space per app. Viro's (or anyone's) open space wins;
    // report busy instead of fighting it for the slot.
    if immersive != nil || UIApplication.shared.hasConnectedImmersiveScene { return .busy }
    immersive = (request.sessionID, request.kind)
    immersiveShown = false
    let result = await actions.openImmersiveSpace(id: request.kind.sceneID)
    switch result {
    case .opened:
      guard immersive?.sessionID == request.sessionID else {
        // close() ran while the space was opening; nothing owns it now.
        dismissingImmersive = true
        await actions.dismissImmersiveSpace()
        dismissingImmersive = false
        return .failed("The session was closed while its immersive space was opening")
      }
      await monitor.start(sessionID: request.sessionID, permissions: request.requiredPermissions) { [weak self] event in
        self?.eventSink?(event)
      }
      return .opened
    case .userCancelled:
      immersive = nil
      return .userCancelled
    case .error:
      immersive = nil
      return UIApplication.shared.hasConnectedImmersiveScene
        ? .busy
        : .failed("openImmersiveSpace(id: \(request.kind.sceneID)) returned .error")
    @unknown default:
      immersive = nil
      return .failed("openImmersiveSpace returned an unknown result")
    }
  }

  private func openWindow(_ kind: TronSceneKind, panel: TronSpatialPanelValue, actions: TronSceneActions) async -> TronOpenOutcome {
    guard UIApplication.shared.supportsMultipleScenes else {
      return .failed("UIApplicationSupportsMultipleScenes is false")
    }
    let sessionID = panel.sessionID
    guard windows[sessionID] == nil, pendingAppear[sessionID] == nil else {
      return .failed("Session \(sessionID) is already open")
    }
    windows[sessionID] = (kind, panel)
    let appeared = await withCheckedContinuation { (continuation: CheckedContinuation<Bool, Never>) in
      pendingAppear[sessionID] = continuation
      actions.openWindow(id: kind.sceneID, value: panel)
      appearTimeouts[sessionID] = Task { [weak self] in
        try? await Task.sleep(for: Self.windowAppearTimeout)
        guard !Task.isCancelled else { return }
        self?.resolveAppear(sessionID, appeared: false)
      }
    }
    guard appeared, windows[sessionID] != nil else {
      // A window that shows up after the timeout must not stay on screen
      // without a session.
      if windows.removeValue(forKey: sessionID) != nil {
        actions.dismissWindow(id: kind.sceneID, value: panel)
      }
      return .failed("The \(kind.rawValue) scene did not appear")
    }
    return .opened
  }

  private func resolveAppear(_ sessionID: String, appeared: Bool) {
    appearTimeouts.removeValue(forKey: sessionID)?.cancel()
    pendingAppear.removeValue(forKey: sessionID)?.resume(returning: appeared)
  }

  // MARK: Scene reports (from TronSceneContent)

  func sceneAppeared(_ kind: TronSceneKind, panel: TronSpatialPanelValue?) {
    if kind.isImmersive {
      if immersive?.kind == kind, !dismissingImmersive { immersiveShown = true }
      return
    }
    guard let panel else { return }
    guard windows[panel.sessionID] != nil else {
      // Shown after its start timed out or after close(): no session owns it.
      actions?.dismissWindow(id: kind.sceneID, value: panel)
      return
    }
    resolveAppear(panel.sessionID, appeared: true)
  }

  func scenePhaseChanged(_ kind: TronSceneKind, sessionID: String?, phase: TronScenePhase) {
    guard let id = resolveSession(kind, sessionID: sessionID) else { return }
    eventSink?(.scenePhase(sessionID: id, phase: phase))
  }

  /// The system took the scene away (Digital Crown, the close control, a
  /// crash of the scene) unless `close(sessionID:)` already forgot it.
  func sceneDisappeared(_ kind: TronSceneKind, sessionID: String?) {
    // An app-requested dismissal, or a late disappearance of an earlier
    // space before the current one appeared, is not the system's doing.
    if kind.isImmersive, dismissingImmersive || !immersiveShown { return }
    guard let id = resolveSession(kind, sessionID: sessionID) else { return }
    if kind.isImmersive {
      immersive = nil
      immersiveShown = false
      monitor.stop()
    } else {
      windows.removeValue(forKey: id)
      resolveAppear(id, appeared: false)
    }
    eventSink?(.dismissed(sessionID: id, bySystem: true))
  }

  private func resolveSession(_ kind: TronSceneKind, sessionID: String?) -> String? {
    if kind.isImmersive {
      guard let current = immersive, current.kind == kind else { return nil }
      return current.sessionID
    }
    guard let sessionID, windows[sessionID]?.kind == kind else { return nil }
    return sessionID
  }
}
#endif
