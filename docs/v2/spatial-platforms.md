# Cross-platform spatial providers

Target: `v2/nitro-ui-port`. Android XR (#102) and PICO (#104) have their own
lanes and documents; this one covers the shared contract, WebXR, ViroReact,
visionOS and Meta Quest.

## One contract

`@nyc-tron/core/spatial-provider` defines the interface every provider
implements:

- `detect()` reads what the running device supports now: modes (`window`,
  `volume`, `immersive-vr`, `immersive-ar`), permission states and diagnostic
  details. A provider that throws while detecting counts as unavailable.
  Apps re-run detection when they return to the foreground.
- `requestPermissions()` asks from a user action and returns
  `granted`, `denied`, `prompt` or `unsupported` per permission.
- `start()` runs from a user action and returns either a session or a
  fallback with a reason (`not-this-platform`, `runtime-missing`,
  `feature-missing`, `insecure-context`, `permission-denied`,
  `policy-blocked`, `mode-unsupported`, `busy`, `start-failed`). It never
  throws for an unsupported device.
- A session moves `starting → active ⇄ paused → ended | lost`. `ended` and
  `lost` are terminal; `end()` is idempotent and resolves after the native or
  browser session has closed.

`chooseSpatialProvider(providers, mode)` keeps the app's order and returns
the first provider that supports the mode. Window and volume requests must
carry panel geometry in meters (`SpatialPanelSpec` from `core/spatial`).

The contract commit (`feat(core): add the shared spatial provider contract`)
is identical on #102, #103 and #104 so the three lanes merge without a
conflict on it.

Native providers use Expo Modules 2, like `reserved-regions` and
`hardware-keys`. #98's contract (head `c82a7e15`, read 2026-12-03) keeps
Tron's Expo Modules adapters on Expo SDK 59 and keeps NitroUI as a separate
app host with its own Hermes runtime, so these providers add no Nitro runtime.

## Packages in this PR

| Package | Platform API | Modes it can report |
| --- | --- | --- |
| `@nyc-tron/spatial/webxr` | WebXR Device API: `navigator.xr.isSessionSupported`, `requestSession` with feature descriptors, `visibilitychange`, `end` | `immersive-vr`, `immersive-ar` |
| `@nyc-tron/spatial/viro` | ViroReact 3.3 platform flags (`isXRHeadset`, `isVisionOS`, `isMetaHorizonXR`, `isPico`, `hasOpenXRSupport`, `isWeb`) and an app host that mounts the navigator | `immersive-vr`, `immersive-ar` with passthrough |
| `@nyc-tron/spatial/SpatialEntry` | React Native `AppState`, NYC-Tron `Button` | n/a: inline-first entry control |
| `@nyc-tron/spatial-visionos` | SwiftUI scenes, RealityKit, ARKit for visionOS | see [spatial-visionos.md](spatial-visionos.md) |
| `@nyc-tron/spatial-quest` | Horizon OS Android app APIs, OpenXR | see [spatial-quest.md](spatial-quest.md) |

### WebXR

The provider reports `not-this-platform` without `navigator.xr`,
`insecure-context` outside https/localhost, `policy-blocked` when
`isSessionSupported` throws `SecurityError`, and `feature-missing` when the
browser has WebXR but no immersive device. Contract permissions map to WebXR
feature descriptors (`hand-tracking`, `anchors`, `plane-detection`,
`camera-access`, `local-floor`); a required permission with no WebXR feature
(eye tracking) is a fallback, not a silent drop. `requestSession` errors map
to `feature-missing` (`NotSupportedError`), `policy-blocked`
(`SecurityError`), `permission-denied` (`NotAllowedError`) and `busy`
(`InvalidStateError`). The app's renderer receives the `XRSession` in
`host.attach` and returns its cleanup; if it throws, the provider ends the
browser session and falls back.

### Viro

Viro owns immersive rendering on Quest and PICO (VRActivity over OpenXR),
Android XR and visionOS (its ImmersiveSpace). The provider takes Viro's
exported flags instead of importing Viro, so web and phone bundles that never
install Viro still load. Checked against `mikevocalz/viro` branch
`chore/native-stack-modernization-2026-12` at `81dc285e` (3.3.0-moyo.3,
viro #93) and the flag names in its `index.ts` and
`components/Utilities/ViroPlatform.ts`. viro-external #89 (`f4048544`) adds
no JS platform API this provider reads.

### SpatialEntry

Children stay mounted in every state. The component shows an enter button
only when a provider supports the requested mode, an exit button while a
session runs, and a status line with `aria-live="polite"`. A session the
system ends (`ended` with reason `user`, or `lost`) shows a notice and leaves
the user on the same screen; an app-initiated exit clears the status. Its
session state lives in a per-instance Zustand store.

## What ran

| Check | Result | Evidence |
| --- | --- | --- |
| Contract, WebXR and Viro unit tests (controlled doubles) | pass | `node tooling/run-tests.mjs` |
| Chromium (Playwright 1.62.1), no headset | `navigator.xr` present, no device: status "No headset found…", no enter button, inline Save works by pointer and keyboard, 44 px target | `packages/spatial/tests/browser`, CI workflow `browser.yml` (spatial harness) |
| Chromium with Meta IWER 2.9.0 emulating a Quest 3 | enter, frames rendered with a viewer pose, `hidden` → paused, `visible` → running, keyboard exit stops frames, a session ended outside the page returns inline with a notice, inline state kept | same spec; captures in the CI artifact `spatial-browser-captures` |

| visionOS provider | Expo module layer builds in a packaged Expo 58 iOS app, which on the iOS 27.1 simulator shows the inline fallback; the pure Swift layer type-checks for `arm64-apple-xros1.0`, the xrsimulator SDK and the iOS 16.4 simulator (Swift 6, Xcode 27.1); a SwiftUI visionOS host that declares all four scenes builds for `generic/platform=visionOS Simulator` | [spatial-visionos.md](spatial-visionos.md) |
| Quest provider | 37 unit tests; packaged Expo SDK 58 consumer (`expo-horizon-core` 58.1.0) builds `assembleQuestDebug`; on an API 36 phone emulator it reports `not-this-platform`, stays inline, and the OpenXR probe returns `XR_ERROR_RUNTIME_UNAVAILABLE` without a crash | [spatial-quest.md](spatial-quest.md) |

Not run: no visionOS simulator runtime is installed (the visionOS 27.0
runtime is about 7.5 GB and does not fit the internal disk), and Expo SDK
58's ExpoModulesCore 58.1.0 declares no visionOS platform, so an Expo app
cannot link the visionOS module yet. No Quest, PICO or Vision Pro was
attached.

IWER replaces Chromium's own `navigator.xr` (`installRuntime({ forceInstall:
true })`). It emulates the WebXR API and a Quest 3's poses and input; it is
not a headset run.

## Device tests still needed

- **WebXR on Quest 3, Meta Horizon Browser:** open the page over https,
  confirm "View in VR" appears, enter, confirm the renderer draws and head
  pose updates, press the Meta button and return (paused, then running),
  leave with the system menu (status shows the ended notice), re-enter, and
  exit with the page button. Pass: every transition appears in the status
  line, the inline Save count survives, no console errors.
- **WebXR on Android XR (Galaxy XR, Chrome):** same steps with
  `immersive-ar`; pass adds passthrough visible behind the cleared layer.
- **Viro on Quest 3, PICO 4 Ultra and Vision Pro:** wire `createViroProvider`
  to the app's `ViroXRSceneNavigator` mount; enter, remove the headset and put
  it back, leave with the system UI. Pass: the panel screen is unchanged after
  each exit and the provider reports `ended` with reason `user`.

visionOS and Quest native device tests are in their own documents.

## Review

Read [AGENTS](../../AGENTS.md), [NYC-Tron skill](../../skills/nyc-tron-ui/SKILL.md),
[native feel](../EXACT_NATIVE_FEEL.md) and no-ai-slop before editing.
NitroUI skill copies: margelo/nitro-ui `cff4f408` (nitro-ui-migrate-react-native,
nitro-ui-native-code, nitro-ui-missing-api) and margelo react-native-skills
`d774c510` (build-nitro-modules, api-design). No v1 release or npm
publication from this branch.
