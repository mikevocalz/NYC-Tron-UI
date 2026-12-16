# PICO spatial provider

`@nyc-tron/spatial-pico` implements `SpatialProvider` from
`@nyc-tron/core/spatial-provider` for PICO OS 6 and PICO OS 5. It is one
Kotlin Expo Modules 2 module (`NYCTronSpatialPico`), a small C++ OpenXR probe,
an Expo config plugin and a web entry with no native import. Package details
and usage are in [packages/spatial-pico/README.md](../../packages/spatial-pico/README.md).

## Runtime selection

The module reads the device at `detect()` time. Device model, build flavor and
SDK presence alone never select a path.

| What the device reports | Provider | Modes |
| --- | --- | --- |
| PICO Spatial SDK 6.2.8 in the APK, `SpatialBuild.isSpatialPlatform()` true, the app in Shared Space and not in a Stage | `pico-os6` | `window` |
| Khronos loader 1.1.65 finds an OpenXR runtime that names itself PICO or lists `XR_PICO_*` / `XR_BD_*`, and `xrGetSystem` returns a head-mounted system | `pico-openxr` | `immersive-vr`; `immersive-ar` only with a `XR_*_passthrough` extension |
| SDK not linked, not a spatial platform, no PICO runtime, web, iOS | both | none: `available: false` with `runtime-missing`, `not-this-platform`, `feature-missing` or `unknown` |

A detection that throws is `available: false`, reason `unknown`. The OS 6
provider comes first in `createPicoSpatialProviders().ordered`, so
`chooseSpatialProvider(ordered, "window")` picks OS 6 and
`chooseSpatialProvider(ordered, "immersive-vr")` picks OpenXR.

## PICO OS 6 window

PICO Spatial SDK 6.2.8 is `compileOnly` in the module. The config plugin adds
`com.pico.spatial.ui:platform:6.2.8` to the app; without it the OS 6 provider
reports `runtime-missing`. Every SDK call is in `PicoSpatialSdkCalls.java`,
with signatures read by `javap` from the 6.2.8 AARs:

- `SpatialBuild.isSpatialPlatform()` decides the platform.
- `ContextExtKt.getSelfSpaceState(Context)` reports `shared` / `full`. `ContextExtKt.retrieveSpatialContainer(Activity)` reads the SDK's own container registry. On the OS 6 emulator it throws `IllegalStateException: Cannot find a SpatialContainer for containerId [9]` for the React activity, although the OS created `PICO_SYSTEM_DEFAULT_WINDOWCONTAINER` for it (ContainerManager log). The SDK only registers containers it opened, so a missing record is reported as `containerType: none` plus `containerError` and does not block a window; a Stage or Full Space does.
- `SpatialLengthConvert(View).meterToPxWithUnScale` converts the panel's meters to window pixels.
- `SpatialContainerUtils.resizeCurrentWindowContainer(Context, widthPx, heightPx)` resizes. Its `Boolean` is a request result; the root view's measured size arrives later as a `resized` event (`onWindowResized`).
- `SpatialContainerStateObservable` sighted/unsighted events become `paused` (`hidden`) and `resumed`; the React host lifecycle adds `paused` (`app-background`), `resumed` and `lost` (`activity-destroyed`).

`start({ mode: "window", panel })` resizes the React activity's own
WindowContainer and records the size it had; `end()` restores it.
`resizeWindow({ width, height })` changes it live.

Runtime permissions: Spatial SDK 6.2.8 made hand, mesh and plane data runtime
grants. The plugin declares `com.picovr.permission.HAND_TRACKING`,
`SPATIAL_DATA` and `EYE_TRACKING` on request, and `requestPermissions` asks
Android for them from the current activity. An undeclared permission reports
`unsupported`.

Not bound here: opening a second WindowContainer (the SDK opens an Activity
class, not a React subtree), volumes, Stage and Full Space transitions
(`openStageForResult` needs a Stage registered in the manifest), Subwindow,
Augment, Toolbar, SpatialPopup, AttachmentPanelComponent and tracking data
(`HandTrackingProvider` is `@RequiredFullSpace`). `detect()` reports the space
state only as a detail.

## PICO OS 5 / OpenXR

`libnyctronspatialpico.so` links `org.khronos.openxr:openxr_loader_for_android:1.1.65`
through prefab, the loader version ViroCore's renderer ships (viro PR #93). It
calls `xrInitializeLoaderKHR`, `xrEnumerateInstanceExtensionProperties`,
`xrCreateInstance` (with `XR_KHR_android_create_instance`),
`xrGetInstanceProperties`, `xrGetSystem` for `XR_FORM_FACTOR_HEAD_MOUNTED_DISPLAY`
and `xrEnumerateEnvironmentBlendModes`, then destroys the instance. The probe
runs on `Dispatchers.IO` and its answer is cached for the process once the
loader starts.

PICO's runtime only creates an instance for an app marked as an XR app. On
the OS 6 emulator, from the 2D React activity, `xrCreateInstance` returned
`XR_ERROR_VALIDATION_FAILURE` and the runtime logged "no vr tag in the
activity / application, current activity is not marked as an xr app". The
provider then reports `feature-missing` with the enumerated extensions in
`details`. A PICO OS 5 app with an immersive Viro route sets
`{ "openXrApp": true }` on the plugin, which adds the application meta-data
`pvr.app.type = vr` that PICO's OpenXR docs require; leave it off for an OS 6
windowed app.

The provider renders nothing. `start` calls the app's
`immersiveHost.enter(mode)` (its Viro route) and the session's `end()` calls
`exit()`; `onLost` reports a session the runtime ended. Without a host,
`start` returns a `start-failed` fallback and the app stays inline.

## One Compose graph

`com.pico.spatial.ui:platform:6.2.8` depends on PICO's fork of Compose UI and
Foundation, 2.1.2. The fork keeps the `androidx.compose.*` package names; the
earlier probe on this branch found 1,673 identical class paths between PICO
`ui-android:2.1.2` and AndroidX `ui-android:1.10.4`, so both cannot ship.

From the 2.1.2 POMs on PICO's Maven:

- Forked (group `com.pico.spatial.ui`): `ui`, `ui-graphics`, `ui-text`, each with `-android`. Forked (group `com.pico.spatial.ui.foundation`): `foundation`, `foundation-android`.
- Not forked, required at 1.10.4: `androidx.compose.runtime:runtime-android`, `runtime-saveable-android`, `runtime-retain-android`, `androidx.compose.ui:ui-unit-android`, `ui-util-android`, `ui-geometry-android`, `androidx.compose.animation:animation-android`, `androidx.compose.foundation:foundation-layout-android`.
- PICO's `ui-android:2.1.2` POM also lists `androidx.compose.foundation:foundation:1.7.0`, which the substitution turns back into PICO's foundation fork.

So PICO 2.1.2 forks AndroidX Compose 1.10.4. The config plugin writes one
`allprojects` block into `android/build.gradle` that substitutes the eight
forked AndroidX modules with PICO 2.1.2 and pins every other
`androidx.compose.runtime`, `.ui`, `.animation` and `.foundation` module to
1.10.4 (text in `packages/spatial-pico/src/plugin/gradle.ts`).

Jetpack XR: `androidx.xr.compose:compose:1.0.0-rc01` asks for Compose 1.7.5
(`foundation`, `ui`, `runtime`, `animation-core`, `foundation-layout`,
`ui-unit`). The same rules resolve it onto the PICO 1.10.4 graph. This is a
resolution result only; Jetpack XR's Compose running on PICO's fork has not
been tested, and Android XR builds do not need the PICO SDK.

The proof (raw Gradle output from the packaged consumer) is listed in the PR
body and saved under `tron-v2-evidence/spatial/pico/` on the build host.

## Release builds

Expo 58 release builds run R8. The first packaged release APK had
`SpatialContainerUtils` and `SpatialLengthConvert` renamed or removed, so the
runtime's `Class.forName` checks would have reported the SDK as missing. The
module ships `android/consumer-rules.pro` (applied through
`consumerProguardFiles`) to keep the four SDK classes it names and the JNI
entry point.

The native module is found through `requireOptionalNativeModule`: with
expo-modules-core 58.2.1 the Expo Modules 2 module is registered on
`globalThis.expo.modules`, and `globalThis.expoV2` is undefined.

## What ran

Packaged consumer: Expo 58.1.1 / RN 0.88.1 app built locally from the packed
tarballs (`node tooling/pack-release.mjs`), `expo prebuild` with the plugin,
`./gradlew :app:assembleDebug` and `:app:assembleRelease`.

- Android 16 phone emulator (`ForgeCompletion_API36`, booted read-only): the
  release APK launched with no crash; "PICO OS 6: unavailable:
  not-this-platform" (`sdkStatus: not-spatial-platform`), "PICO OpenXR:
  unavailable: runtime-missing" (`xrEnumerateInstanceExtensionProperties` =
  `XR_ERROR_RUNTIME_UNAVAILABLE`); Open window stayed inline with
  `not-this-platform`. Requesting the PICO permissions on a phone returns
  `denied` without a dialog, because Android does not know them.
- PICO OS 6 emulator 6.2.1 (`c000_rf01_bv1.0.1_sv0.7.0_202611101455_PICO_OS_6`),
  installed and started with PICO CLI 0.7.0 (`pico-cli emulator install
  --version 6.2`, `emulator create`, `emulator start`): "PICO OS 6: available:
  window", `spaceState: shared`. Request permissions showed PICO's "Access
  Hand Tracking Data" authorization dialog. Open window resized the app's
  container from 2560 x 1440 px to 3000 x 2000 px (1.20 x 0.80 m, read back by
  the root view); Resize small to 1750 x 1250 px (0.70 x 0.50 m); Resize large
  back to 3000 x 2000; End window restored 2560 x 1440. Each size is in the
  ContainerManager `size(...)` log and visible in screenshots. Taps injected
  with `adb input` do not reach a window on the emulator, so the run used
  Tab / Enter key navigation. After Home and relaunch the session was
  `active`; the relaunch also opened a second MainActivity window, so a
  separate `paused` event was not confirmed.

These are emulator results. The device tests below are still needed.

## Web

The web entry (`dist/index.js`, selected by the `browser` and `default`
conditions) imports no native code and reports `not-this-platform`. WebSpatial
and WebXR selection on PICO's Web App Runtime stays in
[examples/pico-web](../../examples/pico-web/README.md); it does not start
sessions.

## Device tests still needed

Hardware is not attached to the build host. Each test below runs the packaged
consumer app (`com.nyctron.picospatial`) built with the config plugin.
Record each OS 6 result with `assessPicoSpatialFeature` from
`tooling/v2/pico-readiness.mjs`: it takes the provider's `detect()` output and
the observation, and keeps emulator and physical results apart.

### PICO OS 6 (Project Swan / Space Pro, record the OS build from Settings > About)

1. Launch the app. Pass: "PICO OS 6: available: window", details show `sdkStatus: spatial-platform`, `spaceState: shared`.
2. Tap Request permissions; deny hand tracking, allow spatial data. Pass: line shows `hand-tracking: denied, spatial-anchors: granted`. Revoke spatial data in Settings, return, tap Detect again. Pass: `spatial-anchors` is no longer `granted`.
3. Tap Open window. Pass: session `active`, the window visibly changes to about 1.2 m x 0.8 m, "Observed window" shows the new pixel size.
4. Tap Resize small, then Resize large. Pass: the window visibly shrinks and grows; "Observed window" follows each change within one second.
5. Look away until the window leaves view, then back. Pass: session shows `paused (hidden)` then `active`.
6. Press the home button, reopen the app. Pass: `paused (app-background)` then `active`, window size kept.
7. Tap End window. Pass: session `ended`, window returns to its starting size, inline content unchanged.
8. Force-stop the app with a session open. Relaunch. Pass: no crash; session `none`; inline content shown.

### PICO 4 Ultra on PICO OS 5 (OpenXR)

1. Build with `{ "openXrApp": true }` and launch. Pass: "PICO OS 6: unavailable" (`runtime-missing`, `not-this-platform` or `unknown` with the error recorded), "PICO OpenXR: available: immersive-vr" plus `immersive-ar` only if details list a passthrough extension; record `openXrRuntimeName`, `openXrRuntimeVersion`, `openXrSystemName`.
2. With the app's Viro route passed as `immersiveHost`, start `immersive-vr`. Pass: the Viro scene renders; End returns to the same inline screen.
3. During a session, cover the tracking cameras until tracking is lost. Pass: the host reports loss and the session shows `lost`; inline content returns.
4. Deny hand tracking when asked. Pass: a start that requires `hand-tracking` returns `permission-denied` and stays inline.
5. Without an `immersiveHost`, start `immersive-vr`. Pass: `start-failed` fallback, no crash.
