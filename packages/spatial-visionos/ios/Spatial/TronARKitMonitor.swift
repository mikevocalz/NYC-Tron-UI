// Runs the ARKit providers a session requires while its immersive space is
// open, and reports `lost` when ARKit stops delivering them: the user revokes
// hand tracking or world sensing in Settings, or a provider stops with an
// error. ARKit only runs while an immersive space is open, so window and
// volume sessions never start one.
//
// `anchorUpdates` sequences do not throw; failures arrive on `session.events`
// as `dataProviderStateChanged(..., error:)`, which is what this watches.
#if os(visionOS)
import ARKit

@MainActor
final class TronARKitMonitor {
  private var session: ARKitSession?
  private var watcher: Task<Void, Never>?

  func start(
    sessionID: String,
    permissions: [TronSpatialPermission],
    report: @escaping @MainActor (TronSpatialEvent) -> Void
  ) async {
    stop()
    let kinds = Set(permissions.compactMap(\.providerKind)).filter(\.isSupported)
    let providers = kinds.compactMap { $0.makeProvider() }
    guard !providers.isEmpty else { return }
    let watched = Set(kinds.flatMap(\.authorizationTypes))
    let session = ARKitSession()
    self.session = session
    watcher = Task { [weak self] in
      for await event in session.events {
        guard let reason = Self.lossReason(event, watched: watched) else { continue }
        // An event buffered before stop() belongs to a session already closed.
        guard !Task.isCancelled, self?.session === session else { return }
        report(.lost(sessionID: sessionID, reason: reason))
        return
      }
    }
    do {
      try await session.run(providers)
    } catch {
      guard self.session === session else { return }
      report(.lost(sessionID: sessionID, reason: "arkit-run-failed: \(error.localizedDescription)"))
      stop()
    }
  }

  func stop() {
    watcher?.cancel()
    watcher = nil
    session?.stop()
    session = nil
  }

  private static func lossReason(_ event: ARKitSession.Event, watched: Set<ARKitSession.AuthorizationType>) -> String? {
    switch event {
    case .authorizationChanged(let type, let status):
      guard status == .denied, watched.contains(type) else { return nil }
      return "authorization-revoked: \(type)"
    case .dataProviderStateChanged(_, _, let error):
      guard let error else { return nil }
      return "arkit-error: \(error.code): \(error.localizedDescription)"
    @unknown default:
      return nil
    }
  }
}
#endif
