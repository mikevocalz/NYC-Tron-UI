// The one entry point the Expo module calls. It compiles on iOS too, where
// every call reports not-this-platform, so one pod serves both destinations.
@MainActor
public enum TronSpatialBridge {
  public static func probe() -> TronSpatialProbe {
#if os(visionOS)
    TronSpatialCoordinator.shared.probe()
#else
    TronSpatialProbe()
#endif
  }

  public static func permissions(_ permissions: [TronSpatialPermission], prompt: Bool) async -> [TronPermissionReport] {
#if os(visionOS)
    await TronSpatialAuthorization.reports(for: permissions, prompt: prompt)
#else
    permissions.map { TronPermissionReport(permission: $0, supported: false, status: .notRequired) }
#endif
  }

  public static func open(_ request: TronOpenRequest) async -> TronOpenOutcome {
#if os(visionOS)
    await TronSpatialCoordinator.shared.open(request)
#else
    .notThisPlatform
#endif
  }

  public static func close(sessionID: String) async {
#if os(visionOS)
    await TronSpatialCoordinator.shared.close(sessionID: sessionID)
#endif
  }

  /// One sink at a time. A JS reload creates a new module before the old one
  /// is destroyed, so `owner` keeps the old one from clearing the new sink.
  public static func setEventSink(_ sink: @escaping @MainActor (TronSpatialEvent) -> Void, owner: ObjectIdentifier) {
#if os(visionOS)
    TronSpatialCoordinator.shared.setEventSink(sink, owner: owner)
#endif
  }

  /// The JS runtime that owned the sessions is gone: close every scene it
  /// opened and drop its sink.
  public static func detach(owner: ObjectIdentifier) async {
#if os(visionOS)
    TronSpatialCoordinator.shared.clearEventSink(owner: owner)
    await TronSpatialCoordinator.shared.closeAll()
#endif
  }
}
