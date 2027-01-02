# @nyc-tron/openui-viro — native scene preview

This optional adapter renders the backend-safe spatial vocabulary from
`@nyc-tron/openui-spatial/schema` with **real Viro scene primitives**, inside a
Viro AR/VR/XR scene. It does not mount React Native views or a WebView in a
3D scene. The existing flat `@nyc-tron/openui/StreamingResponse` is unchanged.

## Build and install

The preview is not a published package and is outside the release archive
inventory. Use a matching local source build of `@nyc-tron/openui-spatial`,
Expo SDK 59.0.7, RN 0.89.1, React 19.3.0 and a source build of the SDK 59-compatible Viro 3.6.0 fork. The
adapter imports the public Viro package, not internal source paths. The existing registry release with
the same version does not qualify for this SDK 59 lane. Typecheck
against those peers in an isolated compatible consumer before packing.
No device or compositor acceptance claim follows from a successful typecheck.

## Scene usage

Import `ViroSpatialResponse` from `@nyc-tron/openui-viro/StreamingResponse`
and mount it under your existing scene. Supply the accumulated raw OpenUI Lang
program and `isStreaming` from your authorised host transport. The
`SpatialHost` object owns state (e.g. a Zustand store), authorized assets,
anchor transforms, panel placement, selected pages, visibility, and actions.

```tsx
<ViroSpatialResponse
  response={accumulatedResponse}
  isStreaming={requestInFlight}
  allowedActionIds={sessionAllowedActionIds}
  dismissedPanelIds={turn.dismissed}
  host={spatialHost}
/>
```

Implement `getPanel(panel, index)` using the host's real world/head/hand/app
window anchor and collision/safe-zone policies. Return null to withhold an
unavailable, dismissed or unauthorized panel; never fall back to invented
head/hand tracking. Persist user placement, selected page and dimensions by
stable panel ID. `onPanelMove` receives the actual **world-space** drag handle release from a native
ReportOnly ViroNode and its local offset; convert the world point to the anchor
parent coordinates and subtract the rotated handle offset to store the panel
position. The adapter retains an explicit native grab handle and commits the
pose on release. `onPanelResize` receives Viro's native resize values and the host must
feed back both dimensions immediately. Native resize allows width 0.7–3.3 m,
height 0.25–3 m, while generated panel requests are more tightly bounded. The
adapter uses the active Viro semantic theme, which the host configures once via
ViroUI's theme API. No generated colors, styling strings or material IDs are used.

`onDismiss` must immediately update the turn dismissal tombstones and suppress that panel in `getPanel`; cancel its
underlying network request and discard incomplete turns if appropriate. The
adapter never implicitly reopens a dismissed panel on the next chunk. Use
stable keys in prompts; add a unique request namespace for panel IDs across
turns. The same scene component stays mounted while deltas arrive.
The adapter pages long content rather than compressing native model depth in
Viro's two-dimensional virtualized scroll rows; navigation invokes controlled
`onPageChange`. Persist media playback state above the scene; a page switch or
dismissal unmounts that page's native textures and model nodes.

## Supported vocabulary and runtime boundaries

| OpenUI Lang | Native result |
| --- | --- |
| SpatialPanel, Text, Metric, Badge | ViroUICard and bounded ViroText |
| ActionButton, SpatialAction | Native ViroUIButton with actual user press |
| Image, ImageGallery | ViroImage surfaces, paged and aspect-ratio fitted |
| Model3D | Viro3DObject, scaled from host-provided bounds/center |
| Video | ViroVideo, explicit playback controls; initially paused and muted |
| Chart | ViroQuad axes/bars and native text for finite signed values |
| Map | Host-approved interactive Viro map node, or explicitly approved image |
| Volume | Host-approved native volumetric scene node or bounded Viro3DObject |

`resolveAsset(id, kind, panelId)` must synchronously resolve only the host's
authorized asset IDs to an `ApprovedAsset`, or return null. Model sources,
resource files and normalized bounds/center are provided by the host. Images
may supply aspect ratio. Video assets must initially have paused=true and
muted=true; `onVideoToggle` updates host playback state after a user's press.
The adapter forces pause while streaming and in hosts without a playback
controller. Set videoTextures only after verifying actual runtime support;
Viro 3.6 source explicitly excludes video textures from its visionOS
renderer. Do not send assets, playback controls or generated URLs to a
renderer that lacks support.

Map/volume `render` callbacks mount the host's installed native Viro map or
volumetric renderer at the center of the provided width/height slot, and must
own its lifecycle/interaction. This does not invent Mapbox support or claim
a platform implementation where one is absent. The image fallback is a
map image, not an interactive map.

Allowlist IDs alone do not authorize scene mutations. Implement
`authorizeSpatialAction` to check the full source/target/operation/action ID
tuple against current session state, and revalidate inside
`onSpatialAction` before any actual mutation. `allowedTargetPanelIds` comes
only from trusted host state for retained panels from earlier turns.
An absent authorization callback disables spatial actions. Neither model
output nor parsing calls host actions. Generated actions remain disabled until
stream completion.

## Acceptance

Run the pure layout tests, then verify the exact SDK 59 dependency versions
and typecheck against the pinned Viro 3.6 declarations. A headset acceptance run must cover streaming without remount,
actual anchor motion, drag/resize, close/cancel, source errors, video stop,
map/volume interactions, gaze/controller/hand input, reduced motion and native
accessibility. Screen-reader behavior, rendering/performance and physical
headsets are **unverified** until those runs exist.

### Reproducible isolated preview build

From the repository root, build the pinned fork, then build and pack the adjacent spatial preview:

```sh
git clone https://github.com/mikevocalz/viro.git .build/viro-sdk59
git -C .build/viro-sdk59 checkout --detach c2e78351328676dc316911e1ab31a9292c5d50fd
(cd .build/viro-sdk59 && npm ci --ignore-scripts && npm run build)
(cd integrations/openui-spatial && corepack pnpm --ignore-workspace install --frozen-lockfile --ignore-scripts && corepack pnpm --ignore-workspace build && corepack pnpm --ignore-workspace pack)
cd integrations/openui-viro
```

Then run:

```sh
corepack pnpm --ignore-workspace install --frozen-lockfile --ignore-scripts
corepack pnpm --ignore-workspace peers check
corepack pnpm --ignore-workspace verify:sdk59
corepack pnpm --ignore-workspace typecheck
corepack pnpm --ignore-workspace test
corepack pnpm --ignore-workspace pack
```

Install the two resulting preview archives in an Expo 59 / RN 0.89 host using
a separately verified native distribution of the pinned Viro fork. Do not install the private previews from the public registry by name,
substitute the registry Viro package, or override incompatible native peer ranges.
The fork records Android bridge compilation with RN 0.89.1, but this source build
does not prove native binary/runtime compatibility. The visionOS framework is not
included in the source checkout; its optional React Native visionOS peer does not
admit RN 0.89. Physical headset and individual native target qualification remain separate gates.

## Native multimodal input

Supply the app-owned stable `turnId` on each `ViroSpatialResponse` and set
`host.panelInputBackend` to the actual native input backend. The optional
`host.onPanelInput` receives passive focus/blur and completed-click selection
with exact turn/panel IDs. Nested onPress, drag and resize handlers retain their
own action contract.

Use `resolveViroHandAnchors(event.nativeEvent)` from the scene navigator's
actual `onHandUpdate` event. Missing joints/tracking return null; the host
transforms the real joints to the anchor parent instead of inventing poses.
OpenXR's pinned bridge shares input codes for hand pinch and primary controller
trigger, so the adapter reports `hand-or-controller`, not a guessed modality.
Eye-gaze focus is only emitted when the native eye-gaze source is actually
reported. VisionOS hand ray support is source-level only; not runtime-qualified.

For voice follow-up forward `{...event.target, kind: event.type, source:
event.input === "gaze" || event.input === "hand" ? event.input : "unknown"}`
to the spatial runtime's `input`. Keep hit positions and raw joints local.
Focus is not consent; call `selectFocused()` only in response to the
user's explicit confirmation. See the [multimodal guide](../openui-spatial/MULTIMODAL.md).
