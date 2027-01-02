# Styling: app-owned design, shared component behavior

NYC-Tron owns reusable component semantics, not your brand. The application
owns typography, color, radii, spacing, density, motion and appearance. Keep
the same tokens in every screen, including generated AI responses.

## Pick an approach

| Approach | What works today | Required work / limits |
| --- | --- | --- |
| Tailwind v4 + Uniwind | Default class-based Tron recipes | Configure host CSS and source scanning; define semantic tokens |
| Custom Tailwind tokens / app theme | Existing `className`, documented class slots, app CSS and optional theme provider | Use supported slots; default and application classes can have equal specificity |
| React Native `StyleSheet` | Standard `style` on components that expose/forward it; `unstyled` where documented | A root style is not every nested text, icon or state style; supply missing recipes deliberately |
| Unistyles v3 | Candidate integration via React Native style contracts and third-party wrappers | Not a qualified replacement for all class recipes; test theme updates, state, platform and accessibility |
| Native OS controls | Supported semantic/platform resources | SwiftUI, Compose, WinUI and AppKit do not accept arbitrary JS/CSS styles |

Tron does not require Unistyles or introduce a second styling runtime.
Uniwind is an optional package peer on UI; the standard visual recipes still
need a compatible class resolver. Optional dependency does **not** mean all
components render with their designed styles without a class resolver.

## Option A: use your own semantic CSS

In an app that already configures Tailwind v4 and Uniwind, import your own
theme (or the opt-in neutral Tron theme for a new app):

```css
@import "tailwindcss";
@import "uniwind";
@import "@nyc-tron/core/theme.css";
@source "../node_modules/@nyc-tron/ui/dist/components";
```

For a branded app, replace the Tron theme import with your own theme that
fulfills the [semantic token contract](THEME_TOKENS.md), or override its
variables after the import. Adjust the source path relative to the actual CSS
file. Set the app's light/dark appearance and verify both. Use
`className`, supported slots such as `labelClassName`, and `unstyled` only
where the component documents them. Avoid assuming append order wins CSS
specificity. ThemeProvider is optional; its scoped native variables require
the documented Uniwind path.

## Option B: use native style props

For a component exposing `style` and `unstyled`, the host may supply its
own recipe. This example uses a Card, whose source forwards `style` and
supports `unstyled`. The host still owns accessible inner content.

```tsx
import { StyleSheet, Text } from "react-native";
import { Card } from "@nyc-tron/ui/components/Card";

export function BrandedCard() {
  return (
    <Card unstyled style={styles.card}>
      <Text style={styles.title}>Your content</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 12, borderWidth: 1 },
  title: { fontSize: 18, fontWeight: "600" },
});
```

Use host palette values for background, border and text contrast in the real
app. Keep touch-target sizes, state, accessible labels and focus semantics.
Not every component supports `unstyled` or arbitrary nested style slots; look
up the exact props in the [component index](../agent-index/components.json).
If a necessary nested style is missing, extend that component's typed
contract and test it instead of hiding the issue with an undocumented override.

## Option C: evaluate Unistyles v3

Unistyles can generate React Native styles and offers
[`withUnistyles`](https://unistyl.es/v3/references/with-unistyles/) for
third-party components. Its [stylesheet API](https://unistyl.es/v3/references/stylesheet/)
describes theme and breakpoint-aware styles. If your app already uses
Unistyles, the following is a **candidate pattern**, not a tested Tron adapter:

```tsx
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { Card } from "@nyc-tron/ui/components/Card";

const UniCard = withUnistyles(Card);
const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 12 },
});

export const Panel = () => <UniCard unstyled style={styles.card} />;
```

Use the app's configured Unistyles themes and Babel/native setup. Confirm
that the wrapper and ref/style forwarding respond to theme changes.
Unistyles does not interpret Tailwind `className` values. Some Tron
components contain nested class-based slots, and platform-specific controls
need their own theme adapters. Without Uniwind, only components with a
complete replacement style contract are candidates. Full class-free parity
requires a separate renderer/slot audit and native/web validation, not
a documentation statement or a new mandatory peer dependency.

## Generative UI uses the same design system

The [OpenUI preview](../integrations/openui/README.md) renders the six
registered UI contracts through Tron and React Native primitives. OpenUI
does not impose a second theme. With Tailwind/Uniwind, include both installed
source roots:

```css
@source "../node_modules/@nyc-tron/ui/dist/components";
@source "../node_modules/@nyc-tron/openui/dist";
```

The preview wrapper still uses semantic class names. An exclusively
Unistyles-based OpenUI host needs additional style-slot/renderer work and
verification; do not claim it is fully supported yet. App-authored themes
must remain authoritative and AI output must not select arbitrary style
classes, executable actions, or brand tokens.

## Acceptance

Verify dark/light/system appearance, text scaling, contrast, reduced motion,
RTL, focus, keyboard and touch targets on each supported host. Native control
resource mapping, Unistyles theme propagation and OpenUI message rendering
require actual platform tests, not just source or parser checks.
