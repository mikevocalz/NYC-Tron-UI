# @nyc-tron/spatial-quest

The Meta Quest (Horizon OS) `SpatialProvider` for NYC-Tron UI
(`@nyc-tron/core/spatial-provider`). A React Native app on Horizon OS runs
as a 2D panel; this package tells the app whether it is on Horizon OS, opens
a second panel for `window` sessions, reads the OpenXR runtime's extensions,
handles the Quest permissions, and hands `immersive-vr` / `immersive-ar` to
the app's Viro route.

```ts
import { createQuestSpatialProvider, registerQuestPanelComponent } from "@nyc-tron/spatial-quest";

registerQuestPanelComponent(InspectorPanel); // React root for second panels

const quest = createQuestSpatialProvider({ immersiveHost: viroQuestHost });
const caps = await quest.detect();            // re-run on every foreground
const result = await quest.start({ mode: "window", panel });
if (result.kind === "fallback") showInline(result.reason);
```

- Phones, iOS and the web report `not-this-platform`. The web entry imports
  no native code.
- Detection is Meta's `HorizonOsDetector.isOnHorizonOs` (system features),
  never the device model.
- `immersive-*` modes appear only when the OpenXR loader reaches a runtime
  and the app passes an `immersiveHost` that wraps Viro.

Add the config plugin after `expo-horizon-core` in `app.json`:

```json
["expo-horizon-core", { "supportedDevices": "quest3|quest3s", "disableVrHeadtracking": true }],
["@nyc-tron/spatial-quest", { "handTracking": true, "scene": false }]
```

Design, sources and the remaining headset test: `docs/v2/spatial-quest.md`.
