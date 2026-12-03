# @nyc-tron/spatial-android-xr

The Android XR `SpatialProvider` for `@nyc-tron/core/spatial-provider`. On an
Android XR device it creates a Jetpack XR Session, reads the scene's spatial
capabilities, requests the Android XR runtime permissions, and moves the app
between Home Space and Full Space. On a phone, a non-XR emulator, iOS and the
web it reports `available: false, reason: "not-this-platform"` and the app
stays inline.

```ts
import { createAndroidXrSpatialProvider } from "@nyc-tron/spatial-android-xr";

const provider = createAndroidXrSpatialProvider();
const caps = await provider.detect();
if (caps.available && caps.modes.includes("immersive-vr")) {
  // From a button press:
  await provider.requestPermissions(["hand-tracking"]);
  const result = await provider.start({ mode: "immersive-vr", optionalPermissions: ["hand-tracking"] });
  if (result.kind === "started") result.session.subscribe(s => console.log(s.state));
}
```

## Native side

An Expo Modules 2 module, `NYCTronSpatialAndroidXR`, compiled against
`androidx.xr.runtime:runtime:1.0.0` and `androidx.xr.scenecore:scenecore:1.0.0`
(stable, Google Maven). No preview artifact is used.

| Step | API |
| --- | --- |
| Platform check | `PackageManager.hasSystemFeature("android.software.xr.api.spatial")` and `"android.software.xr.api.openxr"`. Without the spatial feature no Session is created. |
| Session | `Session.create(Context, CoroutineContext, LifecycleOwner)`. `SessionCreateSuccess`, `SessionCreateApkRequired` (runtime-missing), `SessionCreateUnsupportedDevice` (not-this-platform), `SessionCreateTimedOut` and `SessionCreateUnknownError` (unknown) are all handled. |
| Capabilities | `session.scene.spatialCapabilities` and `addSpatialCapabilitiesChangedListener`. |
| Modes | `window`: the Home Space panel, resized with `mainPanelEntity.size` in meters. `volume`: Full Space with `SPATIAL_3D_CONTENT`. `immersive-vr`: Full Space with 3D content and `PASSTHROUGH_CONTROL` or `APP_ENVIRONMENT`; passthrough opacity preference 0. `immersive-ar`: Full Space with 3D content and `PASSTHROUGH_CONTROL`; passthrough opacity preference 1. |
| Permissions | `HAND_TRACKING`, `HEAD_TRACKING`, `EYE_TRACKING_COARSE`, `SCENE_UNDERSTANDING_COARSE` (also used for `spatial-anchors`), requested through React Native's `PermissionAwareActivity`. `camera` is reported `unsupported`. |
| Lifecycle | Activity pause and resume emit `paused` / `resumed`; a replaced or destroyed Activity and a lost Full Space capability emit `lost`. `end()` restores the passthrough preference and returns to Home Space. |

SceneCore reports Full Space capabilities only once the app is in Full Space.
While the app is in Home Space, `detect()` lists the Full Space modes as
requestable (`details.fullSpaceVerified: false`); `start()` requests Full
Space, waits up to 5 s for the capabilities the mode needs, and returns
`{ kind: "fallback", reason: "mode-unsupported" }` and goes back to Home Space
if they do not arrive.

The library manifest declares the four permissions and
`android.software.xr.api.spatial` with `required="false"`, so the app still
installs on phones. Remove a permission you never use with
`tools:node="remove"`.
