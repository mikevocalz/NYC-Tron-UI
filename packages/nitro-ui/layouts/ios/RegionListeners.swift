// JS region listeners of one ReservedRegions object. Main thread only.
internal import Foundation
internal import NitroModules

final class RegionListeners {
  private var listeners: [UUID: any Callback<([ReservedRegionRecord]), Void>] = [:]

  var isEmpty: Bool { listeners.isEmpty }

  func add(_ listener: any Callback<([ReservedRegionRecord]), Void>, onRemoved: @escaping () -> Void) -> ListenerSubscription {
    let id = UUID()
    listeners[id] = listener
    let remove: any Callback<(), Void> = .native { [weak self] in
      guard self?.listeners.removeValue(forKey: id) != nil else { return }
      onRemoved()
    }
    return ListenerSubscription(remove: remove)
  }

  func emit(_ records: [ReservedRegionRecord]) {
    let current = Array(listeners.values)
    for listener in current {
      listener.callAndForget(records)
    }
  }
}
