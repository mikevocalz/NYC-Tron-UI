# NYC-Tron native navigation (Expo SDK 59)

**Independent native module** exposing a controlled, vertically centered
navigation rail through real Android **Material3 NavigationRail/NavigationRailItem**
and iOS **SwiftUI Button** controls. It uses the
`ExpoUIView` native-view DSL, not yet-unsupported Expo Modules v2 view macros.

On iOS and Android, `@nyc-tron/native-navigation/NativeNavigationRail` requires
Expo and `@expo/ui` in an SDK 59 development app. The QNX Metro condition
selects a scrollable React Native rail rendered through Qt Quick with the same
controlled props. It needs neither Expo peer. The host supplies theme colors,
focus traversal and the selected route. Verify keyboard activation and
accessibility on the target device before shipping. The consuming app still decides device family,
navigation shell and **physical edge**: ordinary phones keep bottom tabs;
foldables (including covers), tablets and headsets keep the rail physically
RIGHT even with RTL content, per the pinned foldable layout skill.
Web app navigation remains a header plus compact bottom tabs; the package's
functional RN web fallback does not force a web side rail.

Use the shared `NavigationRail` from `@nyc-tron/ui/components/NavigationRail`.
On Android it selects this package's Compose Material 3 renderer when linked.
Install the matching Expo UI package and rebuild the native client. Pass a drawable
resource name with each React icon for Android. Custom React-only icons keep
the portable renderer. The shell controls edge, header, drawer and account.

```tsx
import { NavigationRail } from "@nyc-tron/ui/components/NavigationRail";

<NavigationRail edge="right" alignTop style={{ width: 82, flex: 1 }}
  items={[{id:"home",label:"Home",androidDrawable:"ic_home"}]}
  selectedId={routeId} onSelectionChange={navigate} />
```

The direct native entry remains available for existing integrations.

### Selected indicator

The selected destination sits on a fully rounded pill on every renderer:
a SwiftUI `Capsule`, Material 3's own `CornerFull` rail indicator, and a
`borderRadius: 9999` pill on web. Its fill is `indicatorColor` from the app
theme. Without one, SwiftUI and Compose apply 15% opacity to their resolved
active color. The bridge leaves the fill unset so Android never reads a
browser-style `#RRGGBBAA` value as Android's `#AARRGGBB`. The browser uses
`defaultIndicatorColor(activeColor)` to add 15% alpha to a `#RRGGBB` token and
leaves the fill unset for other formats. An explicit fill goes to the selected
renderer unchanged. Use opaque six-digit hex values when sharing color tokens
across hosts.

No route state, display identity inference, theme CSS, raw HTML, WebView,
Rust/Tally engine or video/audio module is bundled. Required native module
autolinking comes from Expo prebuild; Expo Go without a matching custom
development client is not supported.

**Native icon gap:** Current rail accepts app-provided readable glyphs (or
accessible initial-letter fallback). The original @nyc-tron/icons/Rive
outline-selected animation adapter remains a separate enhancement and must
not be claimed here. System contrast and screen reader tests are pending.

Validation: source/TS tests, actual Gradle Compose and Xcode SwiftUI builds
run in the stacked draft branch CI. Surface Duo and headset hardware
testing is a separate physical acceptance gate.

### Host sizing and accessibility

Native and web renderers use the same finite dimension validation: width >=64
and height >=44 logical units. Defaults remain 80 compact / 208 expanded and
100% host height. Android fills the measured host width rather than forcing
the default width, and its glyphs inherit Material disabled colors.
iOS exposes the native selected trait so VoiceOver can localize selection.

For a React Native row containing content followed by the rail, use
`flexDirection: I18nManager.isRTL ? "row-reverse" : "row"` to keep the rail
physically right while preserving RTL text. This component does not infer
hardware or fold bounds.

### Browser keyboard

The contained web rail is a vertical tablist. Tab enters at the selected
enabled destination, or the first enabled destination when there is no
enabled selection. Up and Down wrap past disabled items in both reading
directions. Home and End move to the first and last enabled tabs. Enter and
Space request selection, while moving focus alone leaves the caller's route
untouched. A tab scrolled out of view is revealed on focus. When the focused
destination is disabled or removed, focus returns to the selected or first
enabled tab without taking focus from another control. A fully disabled rail
has no Tab stop.

### Hinges and dual screens

Pass the hinge-free regions from `@nyc-tron/core/folds`
`resolveUsableRegions` to `resolvePhysicalRightRailRegion` and position the
rail inside the returned rect:

```ts
import { resolveUsableRegions } from "@nyc-tron/core/folds";
import { resolvePhysicalRightRailRegion } from "@nyc-tron/native-navigation";

const regions = resolveUsableRegions({ container, features });
const railRegion = resolvePhysicalRightRailRegion(regions);
// top = railRegion.y, height = railRegion.height, right edge = railRegion.x + railRegion.width
```

The rail goes in the region touching the window's physical right edge, so a
vertical hinge (Surface Duo double portrait) puts it on the right screen. When
a horizontal fold splits that column, it takes the taller segment (top on a
tie) and never spans the fold. Text direction is not an input. The function
takes plain rects, so the package keeps no dependency on `@nyc-tron/core`.

### Short usable regions and large text

Both native adapters keep a bounded vertical scroll viewport. A short action
group remains centered; when destinations exceed the usable height, every
destination remains in the scroll content instead of being clipped outside
the rail. SwiftUI expanded labels use scalable system subheadline typography,
and the glyph size scales with Dynamic Type through `@ScaledMetric`. The whole
44pt item, including its clear unselected area, is the iOS tap target.
The app must still place the rail inside a hinge-safe usable segment.
Compile checks do not prove scrolling, focus reveal, or physical hinge safety;
exercise 20 destinations in a 160-unit-high host with large text and RTL during
device acceptance.
