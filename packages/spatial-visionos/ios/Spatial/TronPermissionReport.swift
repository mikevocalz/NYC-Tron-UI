// What the running device says about one contract permission.
public struct TronPermissionReport: Sendable, Equatable {
  public let permission: TronSpatialPermission
  /// The data provider behind the permission reports `isSupported` true.
  public let supported: Bool
  public let status: TronAuthorizationStatus

  public init(permission: TronSpatialPermission, supported: Bool, status: TronAuthorizationStatus) {
    self.permission = permission
    self.supported = supported
    self.status = status
  }
}
