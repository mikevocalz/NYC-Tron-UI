// TronOpenOutcome -> the JS record.
extension SpatialOpenResultRecord {
  init(outcome: TronOpenOutcome) {
    self.init(outcome: outcome.code, message: outcome.message)
  }
}
