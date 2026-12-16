// ARKit statuses for every authorization type a provider needs, folded into
// one: any denial denies, any undecided type still prompts.
#if os(visionOS)
import ARKit

extension TronAuthorizationStatus {
  init(_ statuses: [ARKitSession.AuthorizationStatus]) {
    if statuses.isEmpty {
      self = .notRequired
    } else if statuses.contains(.denied) {
      self = .denied
    } else if statuses.contains(.notDetermined) {
      self = .notDetermined
    } else {
      self = .allowed
    }
  }
}
#endif
