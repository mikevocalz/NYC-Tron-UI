# ReactVision Viro UI adapter for NYC-Tron + Spatial

## Status

**Draft integration proposal and implementation contract.** This change establishes the ownership boundary and acceptance requirements for a first-party NYC-Tron presentation adapter over ReactVision ViroReact 3.5.0's UI kit. It does not claim that a working adapter, native build, or headset validation already exists.

## Goal

Make ViroReact a spatial rendering backend for NYC-Tron rather than a second design system. Apps author their UI with NYC-Tron semantics, tokens, variants, and interaction contracts; an optional Viro adapter translates the supported subset into Viro scene UI.

The existing `@nyc-tron/ui` packages remain independent of Viro. The spatial policy layer remains in `@nyc-tron/core/spatial`; it validates panel specifications and does not create native XR windows. The adapter is an opt-in integration with an explicit Viro peer dependency.

## Ownership and dependency direction

```text
Consumer app / Spatial Jetpack
  ├─ owns brand theme, app state, navigation and actions
  ├─ @nyc-tron/ui             semantic controls and design tokens
  ├─ @nyc-tron/core/spatial   panel/layout contracts and validation
  └─ optional @nyc-tron/viro  Viro 3.5.0 scene presentation adapter
       └─ @reactvision/react-viro
            └─ Viro native renderers / platform input
```

Rules:

- Core and ordinary UI imports must never eagerly import Viro, native XR modules, or Viro assets.
- `@nyc-tron/viro` is an optional peer integration, imported only by spatial consumers.
- Do not fork ViroReact, patch upstream components, or duplicate Viro's renderer.
- Keep app-owned state, authorization, routing, data and actions outside the renderer.
- Preserve the existing one-way dependency direction: consumers install the adapter; NYC-Tron core does not depend on Nitro Forge or a consumer app.
- Keep Viro-specific props and limitations behind typed adapter interfaces; expose no fake cross-platform guarantees.

## Viro 3.5.0 primitive mapping

Use Viro's own UI kit as the rendering substrate, not as the source of NYC-Tron's visual identity.

| NYC-Tron concept | Viro presentation primitive | Adapter responsibility |
|---|---|---|
| Panel / Card | `ViroUICard`, `ViroUIPanel` | Apply semantic surface, border, elevation/material and spatial sizing from the consumer theme |
| Heading / Text | `ViroUITitle`, `ViroUIText` | Map typography roles, scale and contrast; preserve readable-distance rules |
| Button / IconButton | `ViroUIButton`, `ViroUIIconButton` | Map variants, tones, disabled/busy states and host-owned press callbacks |
| Stack / Layout | `ViroUIRow`, `ViroUIColumn`, `ViroUISlot` | Translate supported layout primitives without leaking scene coordinates into generic UI |
| Toggle / Slider / Select | `ViroUIToggle`, `ViroUISlider`, `ViroUIDropdown` | Controlled values, validation and app-owned change handlers |
| Scroll / Progress | `ViroUIScrollView`, `ViroUIProgressBar` | Bounded content, progress semantics and update behavior |
| Press target / Lighting | `ViroUIPressable`, `ViroUILightRig` | Hit-target contracts and scene lighting defaults |

The adapter must consult the installed Viro type declarations before using props. The table is a semantic mapping, not a claim that all NYC-Tron props have direct Viro equivalents.

## Theme translation

Create a pure, testable theme translator from NYC-Tron semantic tokens to the Viro UI theme/material API. It must:

- Map semantic roles (surface, raised surface, text, muted text, border, accent, success, warning, danger, focus and disabled) rather than hard-code the default Viro blue/dark card look.
- Support the NYC-Tron presets (neon, classic and infrax) and consumer-defined themes without making any preset mandatory.
- Preserve light/dark scheme behavior; never enable glow by default in light mode.
- Translate supported corner, border, depth, typography and motion values where Viro exposes a real control. Return explicit diagnostics for unsupported tokens instead of silently pretending they were applied.
- Keep token conversion independent of React and native modules so it can be unit-tested in Node.
- Provide safe fallbacks for missing optional tokens and honor reduced-motion preferences.

No theme may override app-owned global CSS, native theme providers, or tokens outside the adapter boundary.

## Spatial panel and interaction contract

Consume validated `@nyc-tron/core/spatial` panel specifications. Keep units and coordinate conversion explicit (metres at the Viro boundary); do not reinterpret logical pixels as metres. Preserve panel identity, anchoring intent, depth, readable distance, safe bounds, and adaptive layout decisions.

Input and lifecycle requirements:

- Support Viro's actual press, hover, drag and focus capabilities only where the selected target platform exposes them.
- Keep gaze, hand, controller, touch and keyboard modality distinguishable in the event contract.
- Keep actions host-owned and explicitly allowlisted. A visual component must not gain arbitrary tool, network, or navigation authority.
- Handle scene unmount, tracking loss, anchor loss, panel removal and stale callbacks without retaining native resources.
- Respect accessibility labels, disabled state, minimum target size, focus order and reduced motion; record platform-specific gaps rather than claiming parity.
- Do not create a second app state store or shadow navigation tree inside the Viro scene.

## Platform support and honest status

ViroReact 3.5.0's UI kit is documented as confirmed on iOS, Android, Meta Quest and web; visionOS is explicitly untested for the UI kit. ViroReact's broader platform support does not automatically prove that every UI-kit primitive behaves identically on every target.

Initial adapter status must remain **preview / unverified** until evidence exists for each row:

| Target | Required evidence |
|---|---|
| iOS / ARKit | Installed-package build, scene render, touch/press, VoiceOver labels/focus, lifecycle |
| Android / ARCore | Installed-package build, scene render, touch/press, TalkBack semantics, lifecycle |
| Meta Quest / OpenXR | Quest build, hand/controller/gaze interaction where supported, panel readability and frame-time |
| visionOS | Separate native build and physical Vision Pro validation; do not infer support from Viro's general platform matrix |
| Web renderer | Browser build and interaction tests using the optional Viro web renderer |

Unsupported platform/prop combinations must fail closed or render an explicitly documented fallback; never silently show a non-interactive panel.

## Package and API proposal

Create an independently imported package, tentatively `@nyc-tron/viro`, with explicit subpaths:

- `@nyc-tron/viro/theme` — pure token-to-Viro theme translation.
- `@nyc-tron/viro/components` — typed spatial presentations for the supported NYC-Tron component subset.
- `@nyc-tron/viro/panels` — validated spatial panel host and layout adapters.
- `@nyc-tron/viro/testing` — test helpers and deterministic renderer contracts, if they can remain free of native runtime imports.

Do not add Viro to the root barrel, ordinary UI package dependencies, or the default install path. The exact public API and peer ranges must be based on the installed Viro 3.5.0 declarations and the repository's active Expo/RN compatibility matrix before release.

## Implementation workstreams

1. **API and ownership audit** — read NYC-Tron agent rules, package conventions, spatial core contracts, theme tokens, and the installed Viro 3.5.0 type declarations.
2. **Theme bridge** — implement pure token conversion, diagnostics and neon/classic/infrax fixtures.
3. **Component adapters** — implement the first supported panel, text, button, toggle, slider and progress mappings; preserve controlled state and semantic accessibility.
4. **Spatial host** — adapt validated panel specs, units, anchors, readable distance, lifecycle and modality-aware input.
5. **Examples** — build a themed HUD, settings panel and movable/resizable inspector using Viro's own primitives.
6. **Qualification** — unit/type/consumer tests, platform build matrix, visual snapshots and real-device/headset acceptance. Record unavailable hardware as unverified.
7. **Documentation** — publish installation, theme mapping, component coverage, platform matrix, migration and troubleshooting pages; regenerate llms/registry inventories only when exports exist.

## Acceptance checklist

- [ ] Viro remains an optional peer and is absent from ordinary NYC-Tron imports and bundles.
- [ ] Theme bridge covers semantic roles and all supported presets; unsupported values are diagnosed.
- [ ] Public component wrappers preserve controlled state, host-owned callbacks and accessibility semantics.
- [ ] Spatial panel conversion is unit-safe and uses the existing core validation contract.
- [ ] Input modality, tracking loss, scene teardown and stale callback cases have tests.
- [ ] Viro 3.5.0 declarations are the source of truth for every prop and event.
- [ ] Clean consumer install, typecheck, package build and pack verification pass.
- [ ] iOS, Android, Quest, visionOS and web statuses are individually evidenced; no platform is promoted based on source-only checks.
- [ ] Examples and documentation show NYC-Tron themes rather than Viro's stock appearance.
- [ ] No existing stable export, release archive, or unrelated spatial/Forge engine contract is changed without a separate reviewed scope.

## Upstream references

- ViroReact UI kit: https://viro-community.readme.io/docs/viroui
- ViroReact 3.5.0 release notes: https://viro-community.readme.io/changelog/viroreact-350-ui-kit-sound-effects-in-code-quest-hand-outlines-and-space-setup-and-60-fps-web-ar
- ViroReact repository: https://github.com/ReactVision/viro

