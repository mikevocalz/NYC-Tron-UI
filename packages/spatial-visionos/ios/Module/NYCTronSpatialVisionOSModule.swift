// The Expo Modules 2 face of @nyc-tron/spatial-visionos. Every call goes to
// TronSpatialBridge (ios/Spatial), which holds the SwiftUI, ARKit and UIKit
// code and reports not-this-platform on iOS.
import ExpoModulesCore

@ExpoModule("NYCTronSpatialVisionOS")
public final class NYCTronSpatialVisionOSModule: Module {
  @Event("event")
  var onEvent: (SpatialEventRecord) -> Void

  @JS
  @MainActor
  func probe() async -> SpatialProbeRecord {
    attachSink()
    return SpatialProbeRecord(probe: TronSpatialBridge.probe())
  }

  @JS
  @MainActor
  func queryPermissions(_ names: [String]) async -> [SpatialPermissionRecord] {
    await permissions(names, prompt: false)
  }

  @JS
  @MainActor
  func requestPermissions(_ names: [String]) async -> [SpatialPermissionRecord] {
    await permissions(names, prompt: true)
  }

  @JS
  @MainActor
  func open(_ request: SpatialOpenRequestRecord) async -> SpatialOpenResultRecord {
    attachSink()
    guard let request = TronOpenRequest(record: request) else {
      return SpatialOpenResultRecord(outcome: TronOpenOutcome.notDeclared.code, message: "Unknown mode")
    }
    return SpatialOpenResultRecord(outcome: await TronSpatialBridge.open(request))
  }

  @JS
  @MainActor
  func close(_ sessionId: String) async {
    await TronSpatialBridge.close(sessionID: sessionId)
  }

  // A JS reload tears the module down; the scenes it opened would otherwise
  // stay on screen with no owner and every later immersive start would be busy.
  public override func willDestroy() {
    let owner = ObjectIdentifier(self)
    Task { @MainActor in await TronSpatialBridge.detach(owner: owner) }
  }

  @MainActor
  private func permissions(_ names: [String], prompt: Bool) async -> [SpatialPermissionRecord] {
    let known = names.compactMap(TronSpatialPermission.init(rawValue:))
    return await TronSpatialBridge.permissions(known, prompt: prompt).map(SpatialPermissionRecord.init(report:))
  }

  @MainActor
  private func attachSink() {
    TronSpatialBridge.setEventSink({ [weak self] event in self?.onEvent(SpatialEventRecord(event: event)) }, owner: ObjectIdentifier(self))
  }
}
