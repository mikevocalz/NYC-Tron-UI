// TronPermissionReport -> the JS record.
extension SpatialPermissionRecord {
  init(report: TronPermissionReport) {
    self.init(permission: report.permission.rawValue, supported: report.supported, status: report.status.rawValue)
  }
}
