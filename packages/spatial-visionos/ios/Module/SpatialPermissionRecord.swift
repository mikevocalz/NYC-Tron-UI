// One TronPermissionReport as JS receives it (src/payload.ts NativePermission).
import ExpoModulesCore

@Record
struct SpatialPermissionRecord {
  var permission: String
  var supported: Bool
  var status: String
}
