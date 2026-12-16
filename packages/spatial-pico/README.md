# @nyc-tron/spatial-pico

PICO providers for the shared `@nyc-tron/core/spatial-provider` contract. One
Kotlin Expo Modules 2 module (`NYCTronSpatialPico`) reads what the device
reports and picks the path at runtime:

| Device reports | Provider | Modes |
| --- | --- | --- |
| PICO Spatial SDK 6.2.8 linked, `SpatialBuild.isSpatialPlatform()` true, app in Shared Space (not a Stage) | `pico-os6` | `window` |
| Khronos OpenXR loader finds a PICO runtime (runtime name or `XR_PICO_*` / `XR_BD_*` extension) with a head-mounted system | `pico-openxr` | `immersive-vr`, plus `immersive-ar` when the runtime lists a `XR_*_passthrough` extension |
| Anything else, the web entry, iOS | both | none: `available: false`, the app stays inline |

The device model and the build flavor are never read.

## Install

Add the package and its config plugin to an Expo SDK 58 app:

```json
{
  "expo": {
    "plugins": [["@nyc-tron/spatial-pico", { "handTracking": true, "spatialData": true }]]
  }
}
```

Prebuild then adds to the Android project:

- `implementation 'com.pico.spatial.ui:platform:6.2.8'` in `android/app/build.gradle`. The module itself compiles against the SDK `compileOnly`.
- An `allprojects` block in `android/build.gradle` with PICO's Maven repository (limited to `com.pico.spatial*` groups) and the Compose rules below.
- `com.picovr.permission.HAND_TRACKING`, `SPATIAL_DATA` or `EYE_TRACKING` in the manifest for the options set to `true`. Spatial SDK 6.2.8 made these runtime grants; `requestPermissions` asks for them.

Set `{ "openXrApp": true }` for a PICO OS 5 app with an immersive Viro route:
it adds the application meta-data `pvr.app.type = vr`. PICO's OpenXR runtime
refuses `xrCreateInstance` without it, and the OpenXR provider then reports
`feature-missing`. Leave it off for a PICO OS 6 windowed app.

Pass `{ "spatialSdk": false }` to leave the SDK and the Compose rules out. The
OS 6 provider then reports `runtime-missing`; the OpenXR path still works.

### One Compose graph

`com.pico.spatial.ui:platform:6.2.8` depends on PICO's fork of Compose UI and
Foundation (`com.pico.spatial.ui:ui*` and `com.pico.spatial.ui.foundation:foundation*`,
2.1.2). The fork keeps the `androidx.compose.*` package names, so it cannot
ship next to AndroidX Compose UI. Its POMs depend on AndroidX Compose 1.10.4
for everything it does not fork. The plugin substitutes the eight forked
AndroidX modules (`ui`, `ui-graphics`, `ui-text`, `foundation` and their
`-android` variants) with PICO 2.1.2 in every project, and aligns the other
`androidx.compose.runtime`, `.ui`, `.animation` and `.foundation` modules to
1.10.4. The generated text is in `src/plugin/gradle.ts`.

## Use

```ts
import { chooseSpatialProvider } from "@nyc-tron/core/spatial-provider";
import { createPicoSpatialProviders } from "@nyc-tron/spatial-pico";

const pico = createPicoSpatialProviders({ immersiveHost: viroRoute });
const choice = await chooseSpatialProvider(pico.ordered, "window");
if (choice.provider) {
  const result = await choice.provider.start({
    mode: "window",
    panel: { id: "main", role: "stage", anchor: "app-window", units: "meters", width: 1.2, height: 0.8, distance: 1.5 },
  });
  if (result.kind === "started") {
    await pico.os6.resizeWindow({ width: 0.8, height: 0.6 });
    // ...
    await result.session.end();
  }
}
```

- `window` (PICO OS 6): `start` resizes the WindowContainer the OS created for
  the React activity to the panel's meters (`SpatialLengthConvert.meterToPxWithUnScale`,
  then `SpatialContainerUtils.resizeCurrentWindowContainer`). `end()` restores
  the size recorded at start. `resizeWindow` changes it live. A `requested`
  result is the SDK accepting the request; `onWindowResized` reports the size
  the root view measured afterwards. Pause, resume and loss come from the
  container's sighted/unsighted state and the React host lifecycle.
- `immersive-vr` / `immersive-ar` (PICO OS 5 OpenXR): the provider renders
  nothing. `immersiveHost.enter(mode)` shows the app's Viro scene and `exit()`
  tears it down; `onLost` reports a session the runtime ended. Without a host,
  `start` returns a `start-failed` fallback.

Not bound yet: a second WindowContainer, Subwindow, Augment, Toolbar,
SpatialPopup, Stage and Full Space transitions, and tracking data. `detect()`
reports the current space (`shared` / `full`) in `details.spaceState` only.

## Native pins

- PICO Spatial SDK 6.2.8 from `https://artifact.bytedance.com/repository/Volcengine/`. Signatures in `PicoSpatialSdkCalls.java` were read with `javap` from the 6.2.8 AARs.
- `org.khronos.openxr:openxr_loader_for_android:1.1.65`, the version ViroCore's renderer ships, through prefab. `libnyctronspatialpico.so` calls `xrInitializeLoaderKHR`, `xrEnumerateInstanceExtensionProperties`, `xrCreateInstance`, `xrGetSystem` (head-mounted display) and `xrEnumerateEnvironmentBlendModes`, then destroys the instance.
