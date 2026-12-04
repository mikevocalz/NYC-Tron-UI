// A validated start request from JS. Panel fields are empty or zero for
// immersive modes, which take no panel.
import ExpoModulesCore

@Record
struct SpatialOpenRequestRecord {
  var sessionId: String
  var mode: String
  var panelId: String
  var panelRole: String
  var panelWidth: Double
  var panelHeight: Double
  var requiredPermissions: [String]
}
