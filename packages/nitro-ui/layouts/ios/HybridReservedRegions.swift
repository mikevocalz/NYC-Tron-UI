// NitroUI side of reserved regions, ported from @nyc-tron/reserved-regions
// (ios/NYCTronReservedRegionsModule.swift).
//
// iOS 27.1 reports where a fold divides the window and where the camera
// occludes it through `UIView.reservedRegions(kind:options:)`. UIKit posts no
// change notification for them, so `query()` is a read and the change
// listener never fires here; JS re-queries when the root view resizes.
//
// SDK gate: SDKs before 27.1 do not declare UIView.ReservedRegion, and an
// @available check cannot rescue a compile-time reference to a missing type.
// `canImport(UIKit, _version:)` reads the SDK's UIKit module version (27.1
// ships 9127.0.85).
//
// NitroUI calls into native code on the main thread, so UIKit is read
// directly and the promises resolve before returning.
internal import NitroModules
internal import UIKit

final class HybridReservedRegions: HybridReservedRegionsSpec {
  func query() throws -> any Promise<[ReservedRegionRecord]> {
    let promise: any Promise<[ReservedRegionRecord]> = .pending()
    promise.resolve(result: UIWindow.keyRootView?.reservedRegionRecords() ?? [])
    return promise
  }

  func addOnChangedListener(listener: any Callback<([ReservedRegionRecord]), Void>) throws -> ListenerSubscription {
    let remove: any Callback<(), Void> = .native {}
    return ListenerSubscription(remove: remove)
  }

  func windowControlsInsets() throws -> any Promise<WindowControlsInsetsRecord> {
    let none = WindowControlsInsetsRecord(leading: 0, trailing: 0, height: 0)
    let promise: any Promise<WindowControlsInsetsRecord> = .pending()
    promise.resolve(result: UIWindow.keyRootView?.windowControlsInsetsRecord() ?? none)
    return promise
  }
}
