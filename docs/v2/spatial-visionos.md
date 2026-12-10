# visionOS spatial provider

Package: `@nyc-tron/spatial-visionos` (`packages/spatial-visionos`). It implements `SpatialProvider` from `@nyc-tron/core/spatial-provider` with SwiftUI scenes and ARKit for visionOS. Nothing in this package has run on a visionOS simulator or an Apple Vision Pro; see [What is verified](#what-is-verified).

## Layout

- `ios/Spatial/`: Swift that imports only SwiftUI, ARKit and UIKit. `TronSpatialCoordinator` (main actor) opens and closes scenes and tracks their phase; `TronSpatialAuthorization` wraps `ARKitSession.queryAuthorization(for:)` / `requestAuthorization(for:)`; `TronARKitMonitor` watches `ARKitSession.events` while a session runs; `TronImmersiveSpace`, `TronVolume`, `TronWindow` and `.tronSpatialController()` are what the host app adds. Every visionOS-only file sits behind `#if os(visionOS)`. `TronSpatialBridge` compiles on iOS too and answers not-this-platform there.
- `ios/Module/`: the Expo Modules 2 module `NYCTronSpatialVisionOS` (`@ExpoModule`, `@JS`, `@Event("event")`, `@Record`s). It only converts records and calls `TronSpatialBridge`.
- `src/payload.ts` parses native payloads; `src/mapping.ts` maps them to the contract; `src/provider.ts` is the provider; `src/index.ts` (web and default) has no native import and reports not-this-platform; `src/index.native.ts` finds the module through `globalThis.expoV2` or `requireOptionalNativeModule`.
- Podspec: `platforms = { ios: '16.4', visionos: '1.0' }`. `Package.swift`: `.iOS("16.4"), .visionOS("1.0")`. visionOS 1.0 is the lowest SDK the sources need; they type-check at `arm64-apple-xros1.0`.

## Host integration

SwiftUI scenes can only be declared in the app's `App` body, and `openWindow` / `openImmersiveSpace` only reach views inside those scenes. The host does two things:

1. Declares the scenes it supports. Each helper registers its mode with the coordinator when the App body builds it, so `detect()` reports only modes the app can open.
2. Attaches `.tronSpatialController()` once, to the main window's root view. It captures `openWindow`, `dismissWindow`, `openImmersiveSpace`, `dismissImmersiveSpace` and the main window's `scenePhase`. Without it `detect()` reports no modes (`controllerAttached: false`).

React Native visionOS host (`RCTMainWindow` from react-native-visionos):

```swift
import SwiftUI
import React
import React_RCTSwiftExtensions
import NYCTronSpatialVisionOS
import RealityKit

@main
struct HostApp: App {
  @UIApplicationDelegateAdaptor var delegate: AppDelegate

  var body: some SwiftUI.Scene {   // RealityKit also declares Scene
    RCTMainWindow(moduleName: "HostApp") { root in
      root.tronSpatialController()
    }
    TronWindow { panel in PanelView(panel: panel) }              // mode "window"
    TronVolume(depthMeters: 0.4) { panel in ModelVolume(panel: panel) } // mode "volume"
    TronImmersiveSpace(.full) { RealityView { content in /* full scene */ } }   // "immersive-vr"
    TronImmersiveSpace(.mixed) { RealityView { content in /* passthrough scene */ } } // "immersive-ar"
  }
}
```

A plain SwiftUI app writes `WindowGroup { ContentView().tronSpatialController() }` instead of `RCTMainWindow`. Declare only the scenes the app has content for. A host that declares its own scene under a Tron id (`TronSceneKind.immersiveFull.sceneID` and so on) calls `TronSpatialCoordinator.shared.register(.immersiveFull)` itself.

`TronWindow` and `TronVolume` content receives `TronSpatialPanelValue` (session id, panel id, role, width and height in meters) and is framed to the panel's meters with the device's `physicalMetrics`. Volume depth comes from `depthMeters`, because `SpatialPanelSpec` has no depth.

### Viro and other immersive spaces

visionOS allows one open immersive space per app. Before opening, the coordinator checks `UIApplication.shared.connectedScenes` for a scene whose session role is `.immersiveSpaceApplication`. If one is connected and it is not ours (Viro's `ImmersiveSpace(id: "ViroImmersive")`, say), `start()` returns `{ kind: "fallback", reason: "busy" }` without calling `openImmersiveSpace`. If `openImmersiveSpace` returns `.error` while such a scene is connected, the result is also `busy`. The package does not import or depend on Viro.

### Info.plist

ARKit denies hand tracking and world sensing without a prompt when these keys are missing. Add them with the app's own wording, for example in `app.json`:

```json
{ "expo": { "ios": { "infoPlist": {
  "NSHandsTrackingUsageDescription": "Hand tracking lets you grab and move panels.",
  "NSWorldSensingUsageDescription": "World sensing places panels on your walls and tables."
} } } }
```

Windows and volumes also need `UIApplicationSupportsMultipleScenes` true (the SwiftUI app template sets it). The package ships no config plugin: the repo's package rules require every export to resolve to compiled ESM in `dist`, and an Expo config plugin must be CommonJS.

## Capabilities

`detect()` reads, on every call:

| Fact | Source |
| --- | --- |
| `handTrackingSupported` | `HandTrackingProvider.isSupported` |
| `worldTrackingSupported` | `WorldTrackingProvider.isSupported` |
| `planeDetectionSupported` | `PlaneDetectionProvider.isSupported` |
| `sceneReconstructionSupported` | `SceneReconstructionProvider.isSupported` |
| `supportsMultipleScenes` | `UIApplication.shared.supportsMultipleScenes` |
| `declaredScenes` | scenes registered by the helpers |
| `controllerAttached` | `.tronSpatialController()` captured the actions |
| `immersiveSpaceOpen` / `foreignImmersiveSpaceOpen` | coordinator state / connected immersive scenes |

Modes: `window` and `volume` need their scene declared, the controller attached and multiple scenes; `immersive-vr` (`.full`) and `immersive-ar` (`.mixed`) need their scene declared and the controller attached. No modes on visionOS is `reason: "feature-missing"`; any other platform is `not-this-platform`.

## Permissions

| Contract | ARKit provider | Authorization |
| --- | --- | --- |
| `hand-tracking` | `HandTrackingProvider` | `.handTracking` |
| `scene-understanding` | `PlaneDetectionProvider` | `.worldSensing` |
| `head-tracking`, `spatial-anchors` | `WorldTrackingProvider` | `WorldTrackingProvider.requiredAuthorizations` |
| `camera` | `CameraFrameProvider` (visionOS 2, enterprise) | `.cameraAccess` |
| `eye-tracking` | none: visionOS does not give gaze to apps | `unsupported` |

`.allowed` and "no authorization required" map to `granted`, `.denied` to `denied`, `.notDetermined` to `prompt`, and a provider whose `isSupported` is false to `unsupported`. `start()` prompts for required permissions still at `prompt`, then refuses with `permission-denied` (or `feature-missing` for unsupported ones). ARKit runs only while an immersive space is open, so a `window` or `volume` request that requires ARKit-backed permissions returns `feature-missing`.

## Lifecycle

| Native fact | Contract |
| --- | --- |
| `OpenImmersiveSpaceAction.Result.opened`, or window content appeared | `started` |
| `.userCancelled`, `.error`, window content not shown within 10 s | fallback `start-failed` |
| scene not declared / controller missing / immersive scene connected | fallback `mode-unsupported` / `feature-missing` / `busy` |
| session scene `scenePhase` `.inactive` | `paused` (`system`) |
| session scene `.background`, main window active | `paused` (`hidden`) |
| session scene and main window both `.background` | `paused` (`app-background`) |
| session scene back to `.active` | `resumed` |
| scene disappeared without `end()` (Digital Crown, window close control) | `ended` (`user`) |
| `ARKitSession.Event.authorizationChanged(_, .denied)` for a required type | `lost` (`authorization-revoked: ...`), scene dismissed |
| `dataProviderStateChanged(..., error:)` with an error | `lost` (`arkit-error: ...`), scene dismissed |
| `ARKitSession.run` throws | `lost` (`arkit-run-failed: ...`), scene dismissed |
| `session.end()` | `dismissImmersiveSpace()` / `dismissWindow(id:value:)`, then `ended` (`app`) |

A full immersive space hides the main window; the main window's phase alone never pauses a session. Any disappearance of a session's scene that `end()` did not ask for reads as `ended` (`user`), including another library calling `dismissImmersiveSpace()` on our space. When the JS runtime reloads, the module's `willDestroy` closes every scene it opened, so a reload never leaves an orphaned space that makes later starts `busy`. A window that appears after its 10 s start timeout is dismissed again. `anchorUpdates` sequences do not throw, so `ARKitSession.events` is the error channel the monitor watches. The monitor runs its own `ARKitSession` with the providers for the session's required permissions; visionOS allows an app to run several sessions, so app content that runs its own ARKit session is unaffected.

## What is verified

Evidence under `/Volumes/QNX/work/tron-v2-evidence/spatial/visionos/`:

- `ios/Spatial` type-checks with Xcode 27.1 for `arm64-apple-xros1.0` (xros 27.0 SDK), `arm64-apple-xros1.0-simulator` (xrsimulator 27.0 SDK) and `arm64-apple-ios16.4-simulator` (iphonesimulator 27.1 SDK), Swift 6 language mode: `typecheck-*.log`.
- The record conversions in `ios/Module/Extensions` type-check against the pure layer with the `@Record` structs stubbed as plain structs: `typecheck-records-*.log`. The `@ExpoModule`/`@Record` macros were then compiled for iOS in a packaged Expo SDK 58 consumer (`xcodebuild` Debug, iphonesimulator, BUILD SUCCEEDED: `ios-consumer-xcodebuild.log`). On the iOS 27.1 simulator that app showed the inline screen and the not-this-platform status with no enter button, and Hermes found the module on `globalThis.expo.modules` with `probe()` returning `isVisionOS: false` (`ios-sim-run.md`, `ios-sim-inline-fallback.png`). That is an iOS run, not a visionOS one.
- A SwiftUI visionOS host app that declares all four scenes (RealityKit content in the volume and both spaces), attaches `.tronSpatialController()` and links `ios/Spatial` as a Swift package builds with `xcodebuild` for `generic/platform=visionOS Simulator` (`BUILD SUCCEEDED`, `LC_BUILD_VERSION` platform VISIONOSSIMULATOR, minos 1.0, sdk 27.0): `host-app-build.log`, project in `host-app/`. It was built, not launched.
- JS: `pnpm build`, the package's node tests (`tests/*.test.mjs`), `tsc --noEmit` for the package, `node tooling/verify-packages.mjs`.

Not verified: nothing ran on a visionOS simulator (Xcode 27.1 here has no visionOS simulator runtime, and the 7,516,275,712-byte visionOS 27.0 runtime, build 24M362, does not fit the internal disk) or on an Apple Vision Pro. ExpoModulesCore 58.1.0 declares no visionOS platform (its podspec lists ios 16.4, osx 13.4, tvos 16.4; `spm.config.json` lists iOS only), so an Expo SDK 58 app cannot link this module on visionOS until the host supplies an ExpoModulesCore build that does. The pure Swift layer has no Expo dependency and works in any visionOS app. The `RCTMainWindow` host also needs react-native-visionos, whose latest npm release is 0.79.6 (`@callstack/react-native-visionos`); NYC-Tron's hosts are on react-native 0.88.1, and no visionOS build of that pairing was attempted.

## Remaining device test

Device: Apple Vision Pro on visionOS 27.0 or later, paired with a Mac running Xcode 27.1, in a room with a table and a wall. Host: the SwiftUI app from the snippet above with all four scenes, a button per mode calling `start()` and `end()`, a "require hand tracking" toggle, a text view showing the session snapshot, and Info.plist usage strings set.

1. Launch. `detect()` shows `available: true`, all four modes, `handTrackingSupported`, `worldTrackingSupported`, `planeDetectionSupported` and `sceneReconstructionSupported` true. Pass: every flag true; `foreignImmersiveSpaceOpen` false.
2. Remove `.tronSpatialController()`, rebuild, launch. Pass: `available: false`, `reason: "feature-missing"`, `controllerAttached: false`. Restore it.
3. Start `window` with a 1.0 x 0.6 m panel. Pass: a window about 1.0 x 0.6 m opens; state `active`. Look away until the window leaves view, then back: `paused`/`active` transitions, or none if visionOS keeps the window active (record which). Close it with its close control. Pass: `ended`, reason `user`.
4. Start `volume`. Pass: a volumetric window opens; `end()` closes it; state `ended`, reason `app`.
5. With hand tracking undecided, enable "require hand tracking" and start `immersive-vr`. Pass: the hand-tracking prompt appears once; after Allow, a full space opens and passthrough is hidden; state `active`. Tap Cancel on the system prompt in a second run (after resetting privacy). Pass: fallback `permission-denied`, no space opens.
6. In the open full space, press the Digital Crown to leave. Pass: state `ended`, reason `user`; `detect()` shows `immersiveSpaceOpen: false`.
7. Start `immersive-vr` with hand tracking required, then in Settings > Privacy & Security > Hand Tracking turn it off for the app. Pass: state `lost`, reason starting `authorization-revoked`, and the space closes.
8. Start `immersive-ar`. Pass: passthrough stays visible. Press the Digital Crown once to go Home. Pass: `paused` with `app-background` (or `hidden`), then `resumed` on return, or `ended` `user` if visionOS closes the space (record which).
9. Add Viro's `ImmersiveSpace(id: "ViroImmersive")` to the host, open it through Viro, then start `immersive-vr`. Pass: fallback `busy`; Viro's space stays open and keeps rendering.
10. With VoiceOver on, repeat steps 3 and 5. Pass: the host buttons are reachable and the system prompts read their usage strings.

Pass overall: every step matches. Keep a screen recording (Control Center capture or Xcode's device recording) and the snapshot log for each step.
