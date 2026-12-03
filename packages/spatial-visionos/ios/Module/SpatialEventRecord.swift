// One TronSpatialEvent as JS receives it on the "event" channel. Fields that
// do not apply to the event type are empty strings or false.
import ExpoModulesCore

@Record
struct SpatialEventRecord {
  var type: String
  var sessionId: String
  var phase: String
  var bySystem: Bool
  var reason: String
}
