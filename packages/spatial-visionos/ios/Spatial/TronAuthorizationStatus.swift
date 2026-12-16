// One permission's ARKit authorization, before JS maps it to a contract state.
// `notRequired`: the data provider needs no authorization type at all.
public enum TronAuthorizationStatus: String, Sendable {
  case allowed
  case denied
  case notDetermined
  case notRequired
}
