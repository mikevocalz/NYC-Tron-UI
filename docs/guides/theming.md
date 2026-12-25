# Theming

Use the optional default theme and provider, override its tokens, or keep your app’s own tokens in charge.

## How components get their colors

Components never hardcode colors. Every recipe reads semantic tokens such as `--color-primary` and `--color-surface-raised`. NYC-Tron ships an optional neutral light and dark default theme and a `TronThemeProvider`; your app can use them, override any token, or replace them with its own. There is no NYC-MON palette in the library.

## Use the default theme

Resolve `@source` from the location of your own stylesheet. `theme.css` declares every token for Uniwind’s light and dark variants, so Tailwind generates the utilities the components use. Redefine a token after the import to change it. Import the file from CSS; a JavaScript import resolves to the presets module.

```css
@import "tailwindcss";
@import "uniwind";
@import "@nyc-tron/core/theme.css";
@source "../node_modules/@nyc-tron/ui/dist/components";
```

## Wrap the app in TronThemeProvider

Without a `theme` prop the provider uses `tronLightTheme` or `tronDarkTheme`; `colorScheme` is `"system"` by default and also takes `"light"` or `"dark"`. `createTronTheme` deep-merges your overrides into a base theme and validates the result. `useTronTheme()` returns the nearest provider’s theme, resolved scheme and variables, or null without a provider.

The provider passes the theme to Uniwind’s `ScopedVariables` (an optional peer). On web it sets the tokens and the `@expo/ui` web variables on a wrapper element. On iOS and Android Uniwind resolves `className` utilities below it against the theme; native `@expo/ui` controls keep platform colors. It has been checked with unit and source tests, not on a device or simulator.

```tsx
import { createTronTheme } from "@nyc-tron/core/theme";
import { tronLightTheme } from "@nyc-tron/core/presets/tron";
import { TronThemeProvider } from "@nyc-tron/ui/components/theme/TronThemeProvider";

const brand = createTronTheme(tronLightTheme, { colors: { primary: "#6d28d9" } });

export function Root({ children }) {
  return <TronThemeProvider theme={brand}>{children}</TronThemeProvider>;
}
```

## Or define the tokens yourself

This path needs no provider and no import from the presets. These are the default light values; define light and dark values through your Tailwind/Uniwind runtime, and test every text, focus and control-boundary pair in your own palette. Missing optional tokens can leave a recipe uncolored without a build error.

The default palette passes WCAG 2.1 AA: text pairs at least 4.5:1, border and focus at least 3:1 against both surfaces. The reference border in the older part of the token guide is 1.58:1 and is unsuitable when it is the only visible input boundary.

```css
@theme {
  --color-primary: #1f5fd1;
  --color-on-primary: #ffffff;
  --color-surface-raised: #ffffff;
  --color-surface-sunken: #f1f3f6;
  --color-border: #7a8799;
  --color-text: #15181d;
  --color-text-muted: #5a626e;
  --color-danger: #b42318;
  --color-on-danger: #ffffff;
  --color-accent: #1f7a6d;
  --color-info: #1d5fa8;
  --color-success: #1e7a3c;
  --color-focus: #1f5fd1;
  --radius-control: 8px;
  --radius-card: 12px;
}
```

- [Full token contract, default values and deprecated aliases](../THEME_TOKENS.md)
