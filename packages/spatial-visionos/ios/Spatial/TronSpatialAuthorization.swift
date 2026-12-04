// ARKitSession.queryAuthorization / requestAuthorization for contract
// permissions. Querying never prompts; requesting prompts once per type the
// user has not decided, and needs NSHandsTrackingUsageDescription /
// NSWorldSensingUsageDescription in Info.plist or ARKit denies it outright.
#if os(visionOS)
import ARKit

enum TronSpatialAuthorization {
  static func reports(for permissions: [TronSpatialPermission], prompt: Bool) async -> [TronPermissionReport] {
    let session = ARKitSession()
    var reports: [TronPermissionReport] = []
    for permission in permissions {
      guard let kind = permission.providerKind, kind.isSupported else {
        reports.append(TronPermissionReport(permission: permission, supported: false, status: .notRequired))
        continue
      }
      let types = kind.authorizationTypes
      let answer = types.isEmpty
        ? [:]
        : prompt
          ? await session.requestAuthorization(for: types)
          : await session.queryAuthorization(for: types)
      let statuses = types.compactMap { answer[$0] }
      reports.append(TronPermissionReport(permission: permission, supported: true, status: TronAuthorizationStatus(statuses)))
    }
    return reports
  }
}
#endif
