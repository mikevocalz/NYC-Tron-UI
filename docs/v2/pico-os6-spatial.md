# PICO native spatial integration

Target NYC-Tron v2. Keep one public component catalog, existing web implementation and the core spatial/pane contracts. Coordinate with #98, #99, #100, #102 and #103. This is a separate provider lane, not another Android XR or Viro renderer.

## Current source baseline (2026-12-02)

- [expo-pico at 5965882](https://github.com/mikevocalz/expo-pico/tree/596588242dad2ed19bff57992b66d4c3bf7d2b2a) already pins Spatial SDK 6.2.8, implements activity-backed WindowContainer open/close, and has SDK/runtime diagnostics. It does not implement the other layout primitives or live spatial/tracking operations. See [layout bridge](https://github.com/mikevocalz/expo-pico/blob/596588242dad2ed19bff57992b66d4c3bf7d2b2a/docs/PICO-SPATIAL-LAYOUT-6.md) and [spatial package](https://github.com/mikevocalz/expo-pico/blob/596588242dad2ed19bff57992b66d4c3bf7d2b2a/packages/expo-pico-spatial/README.md).
- [viro-external at dcc33ed](https://github.com/mikevocalz/viro-external/tree/dcc33ed316c54f259181fc11a700052cb170ecaf) already owns the PICO role-to-primitive resolver and activity-backed WindowContainer host. Reuse [pico-layout](https://github.com/mikevocalz/viro-external/tree/dcc33ed316c54f259181fc11a700052cb170ecaf/packages/pico-layout) and xr-contract at the application/host boundary. Do not duplicate their resolver or claim classpath probes prove presentation.
- NYC-Tron owns UI and layout contracts, expo-pico owns SDK detection, native APIs and platform configuration, Viro/virocore owns immersive scene rendering. Integrate through optional host-provided interfaces so importing Tron on web or non-PICO devices does not load native PICO SDKs. Use compatible pinned Nitro v1 host bindings. Do not introduce a circular dependency or a second Hermes/renderer runtime.
- Maintain PICO 4 / 4 Ultra OS 5 OpenXR support. The OS 6 Spatial SDK is documented for Project Swan / Space Pro and the PICO OS 6 emulator. Select by actual runtime and capabilities, not Android device name, build flavor, or SDK presence. PICO OpenXR SDK 3.0.0 is the OS 5 native LTS lane; keep entitlement and paired Viro artifact gates independent. Do not claim OS 6 support on older hardware without verified SDK/device evidence.

## Native UI and layout

Reuse the current role mapping and existing component APIs:

| Role | OS 6 native primitive | Required behavior |
| --- | --- | --- |
| Content/detail | Planar WindowContainer | Open, close, live geometry, resize and preserve content |
| Master / inspector | Subwindow or Augment | Preserve authored placement, focus, state and actual geometry |
| Rail / accessories | Native Toolbar, TabBar, Augment | Keep NYC-Tron right rail/navigation policy, app-owned selection and content |
| Menus / dialogs / tooltips | SpatialPopup and native SpatialUI | Focus, dismissal, keyboard, pointer, accessibility |
| Volume | Volumetric WindowContainer | Real volume bounds and transforms |
| Immersive | Stage | Shared/Full Space lifecycle, cancellation and recovery |
| Native child surface | AttachmentPanelComponent | Actual Android View hosting; prove NitroUI native view ownership and existing Fabric host separately |

Use the actual Spatial SDK 6.2.8 API references. In particular, evaluate ExpandableView, ExpandableViewState and SpatialContainerUtils for resizing, current Augment size/focus behavior, and current Subwindow/Toolbar constructors. Use native PICO SpatialUI components when they implement the required behavior; preserve app-owned tokens and native material defaults (Cloud Crystal) rather than adding fake glass or restyling the catalog. Reuse existing component state and portable geometry; respect meter versus dp conversion and physical-right navigation. A successful WindowContainer request is not proof that a window is visible.

## API wiring (coordinate upstream changes in expo-pico and Viro)

- SpatialPack/SpatialCore: real scene entities, transforms, world/hand/head/app anchors, scene capture/render texture (SceneCaptureComponent, RenderTextureDescriptor), dynamic shadows/mesh where relevant to panel and model surfaces, SpatialModelView load/error status, and native spatial scrolling. Keep 3D engines and GPU buffers owned by their providers.
- TrackingPack and InteractionKit: actual hand joints, new AimPose/HandAim/PinchPose/HandPinch, drag/rotate/scale with data-bearing start/end/cancel events, supported controller/ray/near-touch and gaze input, keyboard/mouse and supported motion tracker/peripheral events. No fabricated poses or automatic tracking on unsupported hardware.
- SensePack: supported planes, scene mesh, spatial anchors/persistence, scene capture, passthrough and tracking loss. Request user authorization for hand tracking and MR spatial data as required in 6.2.8, in addition to manifest declarations. Permission denied/revoked, unavailable device and wrong space state must be distinct; do not conflate a registered listener with data delivery. Respect Full Space restrictions on hand provider APIs. Face/body/camera access only with capability and purpose-specific permission.
- Shared/Full Space and Stage transitions must use real observed lifecycle and state rather than BuildConfig. Use verified OpenXR extensions and controller profiles on the existing OS 5 path. Keep PPS entitlement, account and publishing separate from UI.
- Spatial audio/video and optional SpatialML integrations belong to provider/consumer packages; use only when a real component requires them. Avoid importing unrelated SDKs into general UI.

### Resize compatibility with Expo

SDK 6.2.8 exposes `SpatialContainerUtils.resizeCurrentWindowContainer(Context,
widthPx, heightPx): Boolean`. A Java call compiled against PICO's published
platform AAR and Android API 36. This is compile-time evidence for the
signature only. A successful request is not an observed resize.

The utility lives in `com.pico.spatial.ui:platform:6.2.8`, which brings PICO's
Compose UI fork. The published PICO `ui-android:2.1.2` and AndroidX
`ui-android:1.10.4` AARs have 1,673 identical class paths in their
`classes.jar` files, including `ComposeView` and `AndroidViewHolder`. Do not
add both implementations to the same APK. Keep the existing core/foundation
bridge unchanged until the PICO-specific consuming build can prove a
consistent Compose dependency graph and a visible resize without changing
the mobile or PICO 4 Ultra/OpenXR path.

## Web

Reuse NYC-Tron's existing RN Web/semantic HTML components and the existing Viro WebXR path. Add optional WebSpatial enhancement only in a PICO OS 6 Web App Runtime that actually reports it. PICO Browser and WebView support WebXR but are not the same as the WebSpatial-capable Web App Runtime. Every component must remain functional on ordinary browsers with keyboard/pointer and accessible inline/2D fallback. No WebView native renderer or duplicate web catalog.

## Skills and validation

Read [NYC-Tron AGENTS](../../AGENTS.md), [NYC-Tron UI skill](../../skills/nyc-tron-ui/SKILL.md), [native feel](../EXACT_NATIVE_FEEL.md), [no-ai-slop](https://github.com/mikevocalz/nyc-mon/blob/5ed8cf8322c685c86dbe03f4ac7b801255d1b907/skills/no-ai-slop/SKILL.md), [Impeccable](https://github.com/mikevocalz/nyc-mon/blob/5ed8cf8322c685c86dbe03f4ac7b801255d1b907/skills/impeccable/SKILL.md), [foldable layouts](https://github.com/mikevocalz/nyc-mon/blob/5ed8cf8322c685c86dbe03f4ac7b801255d1b907/skills/mikevocalz-foldable-layouts/SKILL.md), Margelo [Kotlin](https://github.com/mikevocalz/nyc-mon/blob/5ed8cf8322c685c86dbe03f4ac7b801255d1b907/skills/margelo/kotlin/SKILL.md), [C++](https://github.com/mikevocalz/nyc-mon/blob/5ed8cf8322c685c86dbe03f4ac7b801255d1b907/skills/margelo/cpp/SKILL.md), [Nitro Modules](https://github.com/mikevocalz/nyc-mon/blob/5ed8cf8322c685c86dbe03f4ac7b801255d1b907/skills/margelo/build-nitro-modules/SKILL.md), [API design](https://github.com/mikevocalz/nyc-mon/blob/5ed8cf8322c685c86dbe03f4ac7b801255d1b907/skills/margelo/api-design/SKILL.md), NitroUI [native code](https://github.com/margelo/nitro-ui/blob/5255b442eef0fe166f07f45fc238713ba8f2ad42/packages/nitro-ui-cli/skills/nitro-ui-native-code/SKILL.md), [renderer ownership](https://github.com/margelo/nitro-ui/blob/5255b442eef0fe166f07f45fc238713ba8f2ad42/.agents/skills/nitro-ui-renderer-ownership/SKILL.md), [Nitrogen](https://github.com/margelo/nitro-ui/blob/5255b442eef0fe166f07f45fc238713ba8f2ad42/.agents/skills/nitro-ui-nitrogen/SKILL.md), and [performance](https://github.com/margelo/nitro-ui/blob/5255b442eef0fe166f07f45fc238713ba8f2ad42/packages/nitro-ui-cli/skills/nitro-ui-performance/SKILL.md). Apply Expo skills for Expo consumer compatibility and independent native/accessibility review.

Use official PICO CLI 0.7.0 and matching SDK knowledge: project detect/configure, pico-spatial-agentic-tools, spatial-app-dev-workflow, knowledge-query, spatial-accessibility, performance-workflow. Use threejs-to-spatial only for a real Three.js migration. Load these through the official CLI on the build host; they are not installed or executed by this draft. Do not publish or enroll accounts automatically.

Release acceptance requires actual clean Gradle builds and separate receipts for OS 6 emulator, physical Space Pro/Swan, physical PICO 4 Ultra OS 5, and ordinary web. Run realistic Master/Detail/Inspector flows, native navigation and all component-level web equivalence; capture visible window open/close, resize, permission refusal/revocation, tracking loss, focus, pause/resume, resource teardown and retained app state. Device and emulator evidence are not interchangeable. PICO CLI accessibility/interact and emulator hand tracking can validate UI paths; physical latency/performance and input need separate device traces. Keep v1 untouched.

Initial PR adds a portable readiness classifier for future evidence collection. It does not query the SDK, add native dependencies, or implement the outstanding operations. Run `node --test tooling/v2/tests/pico-readiness.test.mjs`. Wire actual receipts and native results into this gate before calling any component supported.

## Official sources

- [Spatial SDK release notes (6.2.8)](https://developer.picoxr.com/document/spatial-sdk/release-notes/)
- [6.2.8 Augment](https://developer.picoxr.com/spatial-api/6.2.8/spatialui/foundation/com.pico.spatial.ui.foundation.window/-augment.html)
- [6.2.8 Stage](https://developer.picoxr.com/spatial-api/6.2.8/spatialui/foundation/com.pico.spatial.ui.foundation.dsl/-stage.html)
- [6.2.8 spatial gesture types](https://developer.picoxr.com/spatial-api/6.2.8/spatialui/foundation/com.pico.spatial.ui.foundation.gesture/index.html)
- [6.2.8 hand tracking types](https://developer.picoxr.com/spatial-api/6.2.8/trackingpack/tracking/com.pico.spatial.tracking.hand/index.html)
- [Native OpenXR SDK](https://developer.picoxr.com/resources/?platform=native)
- [Web runtime capabilities](https://developer.picoxr.com/document/web/)
- [PICO CLI release notes](https://developer.picoxr.com/document/pico-cli/)
- [PICO CLI skills and environment](https://developer.picoxr.com/document/pico-cli/config/)
- [PICO emulator hand tracking](https://developer.picoxr.com/document/spatial-toolkit/emulator-handtracking/)
