# Android XR spatial provider

`@nyc-tron/spatial-android-xr` implements `SpatialProvider` from
`@nyc-tron/core/spatial-provider` for Android XR. Target branch:
`v2/nitro-ui-port`. It is separate from phone and foldable support and from
the Meta Quest and PICO providers: a Quest or PICO headset does not report the
Android XR spatial feature, so this provider answers `not-this-platform` there.

## What ships

| Piece | Where |
| --- | --- |
| Expo Modules 2 module `NYCTronSpatialAndroidXR` (Kotlin) | `packages/spatial-android-xr/android/` |
| Native provider over the module | `src/index.native.ts` -> `src/provider.ts` |
| Web / default provider (always `not-this-platform`, no native import) | `src/index.ts` |
| Pure mapping from native records to the contract | `src/mapping.ts` |
| Node tests (mapping, provider with a fake module, Kotlin/manifest/Gradle source checks) | `packages/spatial-android-xr/tests/` |

Binding: Expo Modules 2 (`@ExpoModule`, `expoModule { v2 true }`), the same as
`@nyc-tron/reserved-regions` and `@nyc-tron/hardware-keys`. AGENTS.md rule 3
allows Expo Modules v2 on Expo 58 hosts and Nitro v1 only where the ABI is
verified; #98 has not verified a Nitro v1 runtime for Expo hosts.

The OpenXR spatial-container policy in
`tooling/v2/android-spatial-capabilities.mjs` stays in tooling. The provider
does not open an OpenXR instance, so it has no extension list or
`XrSystemSpatialContainerPropertiesEXT` to feed it, and it does not invent one.

## Jetpack XR versions

Resolved from Google Maven metadata on 2026-12-03; sources and SHA-256 sums
are in [android-spatial-versions.json](android-spatial-versions.json).

| Artifact | Version | Used for |
| --- | --- | --- |
| `androidx.xr.runtime:runtime` | 1.0.0 (stable) | `Session.create(Context, CoroutineContext, LifecycleOwner)` and the `SessionCreateResult` variants |
| `androidx.xr.scenecore:scenecore` | 1.0.0 (stable) | `Session.scene`, `spatialCapabilities` and its change listener, `requestFullSpace` / `requestHomeSpace`, `SpatialEnvironment.preferredPassthroughOpacity`, `MainPanelEntity.size` |
| `androidx.xr.runtime:runtime-manifest` | 1.0.0 (transitive) | Feature and permission strings, read with `javap -constants` from `ManifestFeature` and `ManifestPermission` |

Every call was checked against `javap` output of the 1.0.0 `classes.jar`
before it was written. No preview artifact is needed. The 1.1.0 alphas,
Compose XR 1.0.0-rc01, Material XR, Glimmer and Projected are not used.

## Detection

1. `PackageManager.hasSystemFeature("android.software.xr.api.spatial")` and
   `"android.software.xr.api.openxr"`. Without the spatial feature the module
   never creates a Session: `available: false`, reason `not-this-platform`
   (or `feature-missing` when only OpenXR is present).
2. `Session.create(Context, CoroutineContext, LifecycleOwner)` on the main thread. Each result maps to a reason:

   | Result | Contract |
   | --- | --- |
   | `SessionCreateSuccess` | capabilities are read |
   | `SessionCreateApkRequired` | `runtime-missing`, APK name in `details.sessionDetail` |
   | `SessionCreateUnsupportedDevice` | `not-this-platform` |
   | `SessionCreateTimedOut`, `SessionCreateUnknownError`, exception, no Activity | `unknown` |

3. `scene.spatialCapabilities` gives the modes:

   | Mode | Needs |
   | --- | --- |
   | `window` | a ready Session (the Home Space panel; `mainPanelEntity.size` set from the panel spec in meters) |
   | `volume` | Full Space with `SPATIAL_3D_CONTENT` |
   | `immersive-vr` | Full Space with `SPATIAL_3D_CONTENT` and `PASSTHROUGH_CONTROL` or `APP_ENVIRONMENT`; passthrough preference 0 |
   | `immersive-ar` | Full Space with `SPATIAL_3D_CONTENT` and `PASSTHROUGH_CONTROL`; passthrough preference 1 |

SceneCore grants `SPATIAL_UI` only in Full Space, and it reports Full Space
capabilities only after the switch. In Home Space `detect()` therefore lists
the Full Space modes as requestable with `details.fullSpaceVerified: false`.
`start()` calls `requestFullSpace()`, waits up to 5 s for the capability set
the mode needs, and if it does not arrive returns to Home Space and answers
`{ kind: "fallback", reason: "mode-unsupported" }`.

## Permissions

| Contract | Android permission |
| --- | --- |
| `hand-tracking` | `android.permission.HAND_TRACKING` |
| `head-tracking` | `android.permission.HEAD_TRACKING` |
| `eye-tracking` | `android.permission.EYE_TRACKING_COARSE` |
| `scene-understanding`, `spatial-anchors` | `android.permission.SCENE_UNDERSTANDING_COARSE` |
| `camera` | not requested; always `unsupported` |

The library manifest declares the four permissions and
`android.software.xr.api.spatial` with `required="false"`. The module only
checks or requests names on its allowlist. States: `unsupported` when the
platform does not define the permission (every phone) or the app does not
declare it; `granted` from `checkSelfPermission` on every call, so a revoke in
Settings shows on the next `detect()`; `prompt` before the first request or
while the system will still show the dialog; `denied` after a refusal the
system will not ask about again. Requests go through React Native's
`PermissionAwareActivity` from a button press.

## Lifecycle

| Event | Source |
| --- | --- |
| `paused` (app-background) / `resumed` | `LifecycleEventListener.onHostPause` / `onHostResume` |
| `lost` `activity-replaced` | resume with a different Activity than the one the session started on |
| `lost` `activity-destroyed` | `onHostDestroy`; the Session is bound to the Activity |
| `lost` `capability-lost` | the Full Space capabilities the mode needs disappear (e.g. the person returns to Home Space from system UI) |
| `ended` | `session.end()`: passthrough preference restored, `requestHomeSpace()` |

All module state lives on the main thread. JS calls cross into
`Dispatchers.Main.immediate` once; SceneCore listeners use the main executor.
Module destroy (JS reload) leaves Full Space and restores passthrough on the
main thread.

## What ran where

Evidence: `/Volumes/QNX/work/tron-v2-evidence/spatial/android-xr/` (README.txt
lists every file). Nothing here ran on headset hardware.

| What | Where | Result |
| --- | --- | --- |
| Package tests (`pnpm --filter @nyc-tron/spatial-android-xr test`) | macOS, Node | 19/19 pass. Mapping, the provider over a fake module, and source checks; not a device test |
| Packed consumer: `node tooling/pack-release.mjs` (core, spatial-android-xr), npm install, `expo prebuild`, `./gradlew :app:assembleDebug` | Expo 58.1, RN 0.88.1, compileSdk 37, minSdk 24, Kotlin 2.2.10 | Built; the module compiles with no warnings against Runtime/SceneCore 1.0.0 |
| `./gradlew :app:dependencies`, `dependencyInsight` for `androidx.xr` and `androidx.compose` | same consumer | All `androidx.xr` modules resolve at 1.0.0; no `androidx.compose` artifact on the runtime classpath |
| Detect | Android XR emulator: AVD on `system-images;android-34;google-xr;arm64-v8a` rev 7, emulator 37.3.10 | Both XR system features present; Session `ready`; Home Space capabilities `spatial-audio` only; all four modes listed with `fullSpaceVerified: false` |
| Permission prompt and result | same | `requestPermissions` showed "Allow TronXR to access XR data ..." then a second "sensitive tracking data" dialog. Allow on the first, Don't allow on the second: HAND_TRACKING, EYE_TRACKING_COARSE, SCENE_UNDERSTANDING_COARSE granted, HEAD_TRACKING refused (`dumpsys package` agrees). That run returned `prompt` for the refusal; the module now returns `denied` for a permission refused in the same request (compiled into the consumer, not re-run on the emulator) |
| Enter Full Space (`immersive-vr`, `immersive-ar`) | same | Task moved to `xrDesktopMode=full-space-managed`; detect then read `app-environment, embed-activity, passthrough-control, spatial-3d-content, spatial-audio, spatial-ui`, `fullSpace: true` |
| Pause / resume | same | Opening Settings over the Full Space app emitted `paused` (app-background); returning emitted `resumed`. The XR Home key alone did not pause the Full Space activity |
| Leave Full Space (`end()`) | same | Session `ended`; task back to `xrDesktopMode=home-space` |
| `window` start and end | same | started and ended; no visible size check (see below) |
| Inline fallback on a non-XR device | `ForgeCompletion_API36` phone emulator, API 36, no XR features | detect: `available: false`, `not-this-platform`, Session `skipped`, every permission `unsupported`; the consumer shows the inline panel. Start and permission presses were not captured there: the shared emulator was shut down before the log could be read |

Limits of the emulator run:

- Screenshots of the app panel are black (`adb screencap` and `adb emu screenrecord screenshot`), so UI state is recorded with argent `describe` trees, `uiautomator dump --windows` and logcat.
- adb and argent taps land on the environment display, not on the app panel. The consumer exposes its own button handlers on `globalThis.__tronxr`; they were called through argent `debugger-evaluate`. The system permission dialogs were answered with real taps.
- Not observed on the emulator: `lost` after a capability change (no shell command switches spaces from outside the app), `lost` after Activity destruction, the main panel's size in meters, and the passthrough change (the emulator reports current passthrough opacity 0 in every mode).

## Remaining physical acceptance

Device: Samsung Galaxy XR (Android XR, Android 14 based; the build it ships with
or later, with the Android XR system features `android.software.xr.api.spatial`
and `android.software.xr.api.openxr`). Install the consumer APK built from this
branch's packed tarballs, signed with the debug key, with Metro reachable or a
release bundle.

1. Launch. Pass: detect shows Session ready, modes `window, volume, immersive-vr, immersive-ar`, `fullSpaceVerified: false`.
2. Request permissions. Pass: the system dialogs appear; allow some, refuse one; the result shows `granted` for allowed and `denied` for the refused one; `adb shell dumpsys package <pkg>` agrees.
3. Start window with the 1.2 m x 0.8 m panel. Pass: the main panel visibly resizes and stays in Home Space.
4. Start immersive-ar. Pass: the app enters Full Space with passthrough visible; detect reports `fullSpace: true` and `passthrough-control`.
5. Start immersive-vr after ending. Pass: Full Space with passthrough hidden (opacity preference 0).
6. While in Full Space, put the headset to sleep or open another app, then return. Pass: `paused`, then `resumed`.
7. While in Full Space, leave it with the system UI (not the app). Pass: the session reports `lost` with reason `capability-lost` and the inline panel is still mounted.
8. End session. Pass: Home Space, passthrough back to the system default.
9. Revoke hand tracking in Settings, return. Pass: detect shows `hand-tracking: prompt` or `denied`, never `granted`.
