# @nyc-tron/spatial-visionos

The visionOS `SpatialProvider` for NYC-Tron UI. It opens SwiftUI windows, volumetric windows and immersive spaces that the host app declares, reads ARKit support and authorization, and reports session pause, resume, end and loss through `@nyc-tron/core/spatial-provider`.

```ts
import { createVisionOSSpatialProvider } from "@nyc-tron/spatial-visionos";

const provider = createVisionOSSpatialProvider();
const caps = await provider.detect();
const result = await provider.start({ mode: "immersive-ar", requiredPermissions: ["hand-tracking"] });
if (result.kind === "fallback") {
  // stay inline; result.reason says why
}
```

On web, Android and iOS every call reports `not-this-platform`. On visionOS the host app must declare the scenes and attach `.tronSpatialController()`; the Swift snippet, Info.plist keys, mappings and the remaining Vision Pro test are in [docs/v2/spatial-visionos.md](../../docs/v2/spatial-visionos.md).
