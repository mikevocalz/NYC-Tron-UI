# ReactVision Viro UI adapter for NYC-Tron + Spatial

## Status

The first implementation slice is in the renderer-owned repositories:

- [Viro External #95](https://github.com/mikevocalz/viro-external/pull/95) adds the optional `@viro-external/nyc-tron` theme adapter.
- [ReactVision Viro #99](https://github.com/mikevocalz/viro/pull/99) adds semantic foreground palette roles required to preserve NYC-Tron's contrast pairs.

These PRs are under review; their CI and dependency integration gates must pass before merge. The current implementation is a theme/palette bridge and reuse of existing Viro External panel components. It is **not** a complete NYC-Tron-to-Viro component renderer, spatial-host adapter, or platform-qualified release.

## Ownership and dependency direction

```text
Consumer app / Spatial Jetpack
  ├─ owns brand theme, app state, navigation and actions
  ├─ @nyc-tron/ui             semantic controls and design tokens
  ├─ @nyc-tron/core/spatial   panel/layout contracts and validation
  └─ @viro-external/nyc-tron  optional theme bridge
       └─ @viro-external/ui   existing SpatialPanel and spatial UI
            └─ @reactvision/react-viro
                 └─ Viro native renderers / platform input
```

Rules:

- Core and ordinary NYC-Tron UI imports must never eagerly import Viro, native XR modules, or Viro assets.
- The adapter is opt-in; NYC-Tron core does not depend on Viro External or a consumer app.
- NYC-Tron owns semantic theme values and ordinary app UI.
- Spatial Jetpack / XR contracts own spatial intent, capabilities, placement and modality semantics.
- Viro External owns `SpatialPanel`, `PanelHeader`, `PanelButton`, scrolling, workspaces and native host lifecycle.
- ReactVision Viro owns renderer palette/material behavior.
- Keep app-owned state, authorization, routing, data and actions outside the renderer. Visual components do not gain arbitrary tool, network, or navigation authority.

## Implemented theme bridge

The optional `@viro-external/nyc-tron` package structurally accepts NYC-Tron's validated `TronTheme` contract without adding a runtime dependency on `@nyc-tron/core`.

The implemented mapping covers:

| NYC-Tron concept | ViroUI palette |
|---|---|
| `surfaceRaised` / `surfaceSunken` | `card` / `panel` |
| `primary` / `onPrimary` | `primary` / `primaryText` |
| `accent` (fallback `primary`) | `controlLit`, `primaryLit`, `fill`, `warning` |
| `success` (fallback `primary`) | `success` |
| `danger` / `onDanger` | `danger` / `dangerText` |
| `border` | `track` |
| `text` / `textMuted` | `text` / `secondaryText`, `disabledText` |

The Viro dependency change adds explicit `primaryText`, `dangerText`, `successText`, and `warningText` roles for tone button labels and icons. The adapter derives readable black/white foregrounds for custom success/accent hex colors; a custom danger color must include its explicit `onDanger` token. Unsupported focus/info, density, motion and control metrics are reported rather than assigned misleading Viro meanings.

ViroUI theme application is process-wide, not subtree-scoped. A consuming app must have one theme owner. Existing Viro External `PanelText` defaults to the active ViroUI text token. QuickDraw keeps its white paper default because its default ink is black; callers can set an explicit paper color when they also coordinate a contrasting ink palette.

### Spatial units

NYC-Tron's `cardRadius` is in CSS pixels; Viro's `SpatialPanel.cornerRadius` is in world-space metres. The adapter maps this value only when the app supplies an explicit measured `metersPerCssPixel` scale. It never assumes pixels are metres.

## Current scope and remaining work

The current PRs do **not** implement all of the broader adapter vision below. These are follow-on work, not completed acceptance claims:

1. Typed NYC-Tron component wrappers for Viro cards, text, buttons, toggles, sliders, dropdowns and progress controls.
2. Adapt only fields actually present in the current validated `SpatialPanelSpec`. Depth, safe bounds and adaptive-layout constraints are not fields on that spec today; introduce a separately typed host input and validation contract before consuming those values.
3. Lifecycle handling and tests for tracking loss, anchor loss, scene teardown and stale callbacks.
4. Modality-aware input contracts for gaze, hand, controller, touch and keyboard, limited to actual target-platform capabilities.
5. Themed HUD, settings and movable/resizable inspector examples.
6. Clean consumer install, typecheck, package build/pack and visual comparison coverage.

## Platform qualification

No device/headset/browser qualification is claimed by the theme bridge alone. Record evidence independently for:

| Target | Required evidence |
|---|---|
| iOS / ARKit | Installed-package build, scene render, touch/press, VoiceOver labels/focus, lifecycle |
| Android / ARCore | Installed-package build, scene render, touch/press, TalkBack semantics, lifecycle |
| Meta Quest / OpenXR | Quest build, supported hand/controller/gaze interaction, readability and frame-time |
| PICO | Installed-package build and supported input/lifecycle evidence |
| Web renderer | Browser build and interaction tests using the optional Viro web renderer |
| visionOS | Separate native build and physical Vision Pro validation; do not infer support from Viro's general platform matrix |

Unsupported platform/prop combinations must fail closed or use an explicitly documented fallback. Do not claim parity from source-level tests alone.

## Upstream references

- ViroReact UI kit: https://viro-community.readme.io/docs/viroui
- ViroReact 3.5.0 release notes: https://viro-community.readme.io/changelog/viroreact-350-ui-kit-sound-effects-in-code-quest-hand-outlines-and-space-setup-and-60-fps-web-ar
- ViroReact repository: https://github.com/ReactVision/viro
