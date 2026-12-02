# PICO OS 6 content window

Use this adapter in an existing Expo Android app with the [expo-pico Spatial SDK plugin configured](https://github.com/mikevocalz/expo-pico/blob/596588242dad2ed19bff57992b66d4c3bf7d2b2a/packages/expo-pico-spatial/README.md#configure) and the [Viro PICO layout and XR contract packages](https://github.com/mikevocalz/viro-external/tree/dcc33ed316c54f259181fc11a700052cb170ecaf/packages/pico-layout) available in the app workspace. Keep those imports at the app's Android/PICO entry point. NYC-Tron and its web entry points do not load the PICO SDK.

```ts
import * as spatial from "@expo-pico/spatial";
import * as picoLayout from "@viro-external/pico-layout";
import { createPicoContentWindow } from "./contentWindow";

const window = createPicoContentWindow(spatial, picoLayout);

// From an explicit user action:
const request = window.open({
  id: "main",
  role: "content",
  preferredPresentation: "system-window",
  fallback: "inline",
});

// From the app's close action and teardown, respectively:
const closed = window.close();
const disposed = window.dispose();
```

Keep one session per owning activity. The SDK opens the app's activity class, not an arbitrary React child. Keep inline content and app state in place on PICO 4 Ultra OS 5, non-PICO devices, and when the request falls back. A `requested` result means the SDK call returned successfully. It does not verify that the new window is visible. If `close()` or `dispose()` returns false, retain the session so the app can retry without forgetting the outstanding native request.

Validate on an OS 6 emulator before claiming visible open/close; also verify that the app’s existing OS 5 OpenXR path stays available on a physical PICO 4 Ultra. Subwindow, Augment, Toolbar, SpatialPopup, resize, native panel mounting, and live space transitions need bindings in expo-pico and aren't exposed by this adapter.
