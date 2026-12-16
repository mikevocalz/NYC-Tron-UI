// NitroUI side of hardware keys, ported from @nyc-tron/hardware-keys
// (ios/NYCTronHardwareKeysModule.swift). Registered bindings become
// UIKeyCommands on the key window's root view controller, so they show in the
// iPad Command-key overlay; recording reads UIPress keys through a hidden
// first responder. HardwareKeyRouter owns that UIKit state; this object owns
// its JS listeners. NitroUI calls in on the main thread.
internal import Foundation
internal import NitroModules
internal import UIKit

final class HybridHardwareKeys: HybridHardwareKeysSpec {
  private let listeners = ChordListeners()

  override init() throws {
    try super.init()
    HardwareKeyRouter.shared.subscribe(listeners)
  }

  // UIKey needs iOS 13.4; NitroUI's floor is iOS 16.
  var isSupported: Bool { true }

  func setBindings(bindings: [KeyBindingRecord]) throws {
    HardwareKeyRouter.shared.setBindings(bindings)
  }

  func setRecording(active: Bool) throws {
    HardwareKeyRouter.shared.setRecording(active)
  }

  func addOnChordListener(listener: any Callback<(KeyChordRecord), Void>) throws -> ListenerSubscription {
    return listeners.add(listener)
  }
}
