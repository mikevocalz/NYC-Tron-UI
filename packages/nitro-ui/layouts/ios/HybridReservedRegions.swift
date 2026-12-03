// NitroUI side of reserved regions, ported from @nyc-tron/reserved-regions
// (ios/NYCTronReservedRegionsModule.swift).
//
// iOS 27.1 reports where a fold divides the window and where the camera
// occludes it through `UIView.reservedRegions(kind:options:)`, with no change
// notification. While listeners exist, a hidden observer view in the key
// window re-reads the regions after every layout and safe-area pass and
// reports a changed list. A read made during the resize itself can still
// return the previous panel's regions, which is why the observer exists.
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
  private let listeners = RegionListeners()
  private var observer: ReservedRegionsObserverView?
  private var lastReported: [ReservedRegionRecord]?

  func query() throws -> any Promise<[ReservedRegionRecord]> {
    let promise: any Promise<[ReservedRegionRecord]> = .pending()
    promise.resolve(result: UIWindow.keyRootView?.reservedRegionRecords() ?? [])
    return promise
  }

  func addOnChangedListener(listener: any Callback<([ReservedRegionRecord]), Void>) throws -> ListenerSubscription {
    let subscription = listeners.add(listener) { [weak self] in
      guard let self, self.listeners.isEmpty else { return }
      self.stopObserving()
    }
    startObserving()
    return subscription
  }

  func windowControlsInsets() throws -> any Promise<WindowControlsInsetsRecord> {
    let none = WindowControlsInsetsRecord(leading: 0, trailing: 0, height: 0)
    let promise: any Promise<WindowControlsInsetsRecord> = .pending()
    promise.resolve(result: UIWindow.keyRootView?.windowControlsInsetsRecord() ?? none)
    return promise
  }

  private func startObserving() {
    guard let window = UIWindow.keyRootView?.window else { return }
    if let observer, observer.window === window { return }
    stopObserving()
    let view = ReservedRegionsObserverView(frame: window.bounds)
    view.onLayout = { [weak self] in self?.reportIfChanged() }
    window.addSubview(view)
    observer = view
  }

  private func stopObserving() {
    observer?.onLayout = nil
    observer?.removeFromSuperview()
    observer = nil
    lastReported = nil
  }

  private func reportIfChanged() {
    let records = UIWindow.keyRootView?.reservedRegionRecords() ?? []
    guard records != lastReported else { return }
    lastReported = records
    listeners.emit(records)
  }
}
