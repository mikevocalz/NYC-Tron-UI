# @nyc-tron/ui

React Native components for NYC-Tron UI. Import each component by its subpath;
the package root exports only `Button`, `Card`, `NavigationRail`,
`RailLayout` and `TextField` (plus `NavigationShell`, the deprecated old name
of `RailLayout`).

```tsx
import { Button } from "@nyc-tron/ui/components/Button";
import { InspectorPanel } from "@nyc-tron/ui/components/shell/InspectorPanel";
```

This package ships general app UI only. The editor controls that used to live
under `components/forge/*` moved to `@nitro-forge/editor-controls` in
[Nitro Forge](https://github.com/mikevocalz/nitro-forge) (decision
[D10](../../docs/V1_DECISIONS.md#d10-editor-controls-move-to-nitro-forge)).
Replace `@nyc-tron/ui/components/forge/<path>` with
`@nitro-forge/editor-controls/<path>`. The three precision helpers stayed here:
`components/forge/inputs/precision`, `precision-scrubber-model` and
`PrecisionScrubber` are now `components/shell/precision`,
`components/shell/precision-scrubber-model` and `components/shell/PrecisionScrubber`.
This applies from the first release after v1.0.0-rc.2, the last one that
contains the editor controls.

## Installation and styling

Install the matching versioned UI archive and only the sibling/optional peers
used by your selected components. See [installation](../../docs/INSTALLATION.md)
and [styling](../../docs/STYLING.md). Semantic Tailwind v4/Uniwind recipes are
the default; components with a standard `style` prop and `unstyled` support
may be individually customized. Unistyles integration is not blanket-qualified.
The separate [OpenUI preview](../../integrations/openui/README.md) uses these
components; normal UI does not depend on its runtime.

## Peer dependencies

`react` (>=19) and `react-native` (>=0.88) are required. The rest are optional
and only needed by the subpaths that import them:

| Optional peer | Needed by |
| --- | --- |
| `@nyc-tron/core` | 22 shell, overlay, file and window subpaths, for example `components/shell/AdaptiveDock`, `components/overlays/CommandPalette` and `components/window/WindowTitleBar` |
| `zustand` ^5 | 41 stateful subpaths, for example `components/shell/InspectorPanel`, `components/shell/PrecisionScrubber`, `components/data/DataTable`, `components/data/TreeGrid`, `components/Select`, `components/local-store` and `components/useLocalStore` |
| `solito` ^5 | `components/content/Image` and `components/content/Photo` use `solito/image` with `expo-image` ^59 on native and `next` ^16.5.3 on web. Use a sized parent or an aspect ratio. Images load directly from the supplied URL. React Native handles tiled repeats because Solito 5 cannot render that mode. Under the `qnx` and `marathon` conditions both subpaths resolve to a build that draws with React Native `Image` and needs neither `solito` nor `expo-image`. |
| `@expo/ui` ^59 | `components/forms/Switch`, `components/forms/Checkbox`, `components/forms/Textarea`, `components/forms/app-form` (native), `components/feedback/CircularProgress` (native), `components/overlays/Sheet` |
| `@tanstack/react-table` ^9 | `components/data/DataTable` |
| `@tanstack/react-form` ^1.33.6 | `components/forms/app-form` |
| `react-native-gesture-handler` >=3.3.0 <4 | `components/gestures/GestureHandlerDrag`, `components/gestures/useEditorPan` |
| `uniwind` >=1.12.2 <2 | `components/theme/NightScope`, `components/theme/TronThemeProvider` (scoped variables verified with 1.13.2) |
| `expo-drag-drop-content-view` >=0.9.2 <1 | `components/files/DropZone` on iOS and Android (needs a dev or production build) |

`tooling/verify-packages.mjs` prints this mapping from the compiled
import graph and fails if the package root reaches an optional peer.

## Scheduling suite

The resource scheduler is available from its dedicated subpath:

```tsx
import { Scheduler } from "@nyc-tron/ui/components/data/Scheduler";
import type { SchedulerDay, SchedulerEvent } from "@nyc-tron/ui/components/data/Scheduler";
```

Pass absolute `Date` instants and an explicit IANA `timeZone` in `SchedulerDay`. The scheduler handles day/week columns, resource layout, overlap lanes, event geometry, snapping, drag movement, resize proposals, keyboard actions and container-responsive column sizing. The consuming app owns Zustand state, authorization, booking, availability policy, conflict decisions, persistence and notifications.

Native drag animation uses React Native Gesture Handler 3, Reanimated 4 and React Native Worklets. These are optional package peers for applications that import the Scheduler on native; install compatible versions and rebuild the native app. Web uses the package's pointer/responder implementation and keyboard alternatives. The component does not use a WebView.

The existing `DaySchedule` remains the read-only agenda/list component. It is not replaced by `Scheduler`.
