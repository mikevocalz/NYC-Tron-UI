# PICO web presentation

Keep the existing NYC-Tron page mounted. After hydration in a web app that opts
into WebSpatial, use the official capability module (verified with version 2.0.0) to choose which spatial
entry point to offer. This is an app-boundary example, not a package export or
a replacement web renderer.

```js
import * as webSpatial from "@webspatial/core-sdk/runtime";
import { resolvePicoWebPresentation } from "./presentation.mjs";

// Call from a browser-only entry point, not during server rendering.
const mode = await resolvePicoWebPresentation({
  webSpatial,
  xr: navigator.xr,
  isSecureContext: window.isSecureContext,
});
```

Use the `WindowScene` entry point only for `webspatial-window`. PICO's OS 6
standalone Web App Runtime is distinct from PICO Browser and WebView. In
`immersive-ar` or `immersive-vr`, give the user an explicit control that opens
the existing Viro WebXR route. Leave the normal page visible if the user does
not enter a scene or the runtime rejects it. `inline` requires no new UI. The
adapter never starts a session, requests permission, or owns navigation.

See [PICO web runtimes](https://developer.picoxr.com/document/web/) and
[WebSpatial getting started](https://webspatial.dev/docs/introduction/getting-started).
The local test checks presentation routing, not headset rendering. Use the same
page on a regular browser and in PICO Browser and standalone mode; verify
that a supported window scene opens and closes without discarding the page state.
