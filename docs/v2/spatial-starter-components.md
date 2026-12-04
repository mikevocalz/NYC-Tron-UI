# Components from Universal Spatial Starter

| Starter source | NYC-Tron export | Shared behavior |
| --- | --- | --- |
| [#118 OptionPicker](https://github.com/mikevocalz/universal-spatial-starter/pull/118) | `@nyc-tron/ui/components/forms/OptionPicker` | Controlled visible choices, list and cards, disabled options, and one associated hint or error. The existing RadioGroup owns keyboard behavior on web and uses SwiftUI or Compose on supported Expo hosts. |
| [#120 StatusDot](https://github.com/mikevocalz/universal-spatial-starter/pull/120) | `@nyc-tron/ui/components/feedback/StatusDot` | A named marker or a decorative dot beside text, painted with application theme roles. |
| [#120 SceneFrame](https://github.com/mikevocalz/universal-spatial-starter/pull/120) | `@nyc-tron/ui/components/layout/SceneFrame` | A clipped, app-sized frame that can contain a renderer without importing one. |
| [#120 StatCard](https://github.com/mikevocalz/universal-spatial-starter/pull/120) | `@nyc-tron/ui/components/data/StatCard` | Metric, unit and a trend that reads without color. An app can supply a chart without pulling a graphics runtime into the card. |
| [#122 Lightbox](https://github.com/mikevocalz/universal-spatial-starter/pull/122) | `@nyc-tron/ui/components/overlays/Lightbox` | Accessible bounded image navigation, contained media, and the existing platform Dialog for focus, back and close. |

The port adds subpaths without expanding the root barrel. It does not import Starter, rename existing exports, or copy Atelier art, gradients, routes, store state or checkout UI. The decorative Divider matches the canonical orientation and inset contract from the agent-registry lane (#80). The existing EmptyState illustration slot covers arbitrary app-owned artwork.

The branch preview proposals come from the generated declaration inventory. Browser cases live in `packages/ui/tests/browser/starter-components.spec.mjs` and `starter-stat-lightbox.spec.mjs`; a source import, fixture definition or typecheck is not evidence of a native run. Published version, device acceptance and NitroUI host migration are separate.

Applied the pinned NYC-Tron, Expo UI, NitroUI migration, foldable, accessibility and no-ai-slop guidance from [component web parity](component-web-parity.md). The app chooses scene dimensions and placement; the component does not infer device family from width.
