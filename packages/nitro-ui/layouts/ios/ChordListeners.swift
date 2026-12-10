// JS chord listeners of one HardwareKeys object. Main thread only: NitroUI
// calls in there and UIKit delivers key commands there.
internal import Foundation
internal import NitroModules

final class ChordListeners {
  private var listeners: [UUID: any Callback<(KeyChordRecord), Void>] = [:]

  func add(_ listener: any Callback<(KeyChordRecord), Void>) -> ListenerSubscription {
    let id = UUID()
    listeners[id] = listener
    let remove: any Callback<(), Void> = .native { [weak self] in
      self?.listeners.removeValue(forKey: id)
    }
    return ListenerSubscription(remove: remove)
  }

  func emit(_ chord: KeyChordRecord) {
    let current = Array(listeners.values)
    for listener in current {
      listener.callAndForget(chord)
    }
  }
}
