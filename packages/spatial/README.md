# @nyc-tron/spatial

Inline-first spatial sessions for NYC-Tron UI. Each export implements the
provider contract in `@nyc-tron/core/spatial-provider`.

| Import | What it does |
| --- | --- |
| `@nyc-tron/spatial/webxr` | `createWebXRProvider({ host })`: WebXR Device API detection (`navigator.xr.isSessionSupported`), session start from a user action, visibility pause/resume, and the end event when the user leaves through browser or headset UI. Your renderer gets the `XRSession` in `host.attach` and returns its cleanup. |
| `@nyc-tron/spatial/viro` | `createViroProvider({ viro, host })`: presents a ViroReact scene on Quest, PICO, Android XR or visionOS. Pass Viro's own platform flags (`import * as Viro from "@reactvision/react-viro"`) and a host that mounts and unmounts your navigator. This package does not import Viro. |
| `@nyc-tron/spatial/SpatialEntry` | `SpatialEntry`: keeps your 2D screen mounted, shows an enter button only when a provider supports the requested mode, an exit button while a session runs, and a polite live status line. A refused, ended or lost session leaves the user on the same screen. |

Native providers ship as separate packages so a web bundle never loads them:
`@nyc-tron/spatial-visionos`, `@nyc-tron/spatial-quest`,
`@nyc-tron/spatial-android-xr` and `@nyc-tron/spatial-pico`.

```tsx
import { SpatialEntry } from "@nyc-tron/spatial/SpatialEntry";
import { createWebXRProvider } from "@nyc-tron/spatial/webxr";

const providers = [createWebXRProvider({ host: myRenderer })]; // create once, outside render

<SpatialEntry providers={providers} request={{ mode: "immersive-vr", optionalPermissions: ["hand-tracking"] }}
  labels={{ enter: "View in VR", exit: "Exit VR" }}>
  <ProductScreen />
</SpatialEntry>
```

Call `start` only from a user action: browsers and headsets refuse a session
request that is not one. The app keeps navigation and product state above
`SpatialEntry`; the component stores only its own session status.

Browser acceptance (`tests/browser`) runs the WebXR provider and
`SpatialEntry` in Chromium twice: once with no headset, where the inline
screen must stay usable, and once with Meta's Immersive Web Emulation Runtime
(`iwer`) standing in for a Quest 3. Emulation exercises the provider and the
page; it is not a headset test.
