---
name: "ThemeModule"
namespace: "@nyc-tron"
subpath: "@nyc-tron/core/theme"
tier: 2
docs: "generated"
platforms: []
category: "primitive"
tokens: []
registryDependencies: []
a11yStatus: "unverified"
---

# ThemeModule

## Purpose

<!-- generated:begin purpose source=packages/core/src/theme.ts -->
Native theme-resource adapter input.
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/core/package.json,packages/core/src/theme.ts -->
- Package: @nyc-tron/core
- Peers: none
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/core/theme
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { EXPO_UI_TOKEN_MAP, TRON_NATIVE_METRICS, TRON_THEME_TOKENS, createTronTheme, expoUiCssVariables, themeCssVariables, validateTheme } from "@/lib/nyc-tron/core/theme";`

### Tarball install

Install @nyc-tron/core from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { EXPO_UI_TOKEN_MAP, TRON_NATIVE_METRICS, TRON_THEME_TOKENS, createTronTheme, expoUiCssVariables, themeCssVariables, validateTheme } from "@nyc-tron/core/theme";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/core/src/theme.ts -->
No component props. This module exports functions, types or constants.

### Exports

| Name | Kind | Signature |
|---|---|---|
| `EXPO_UI_TOKEN_MAP` | const | `const EXPO_UI_TOKEN_MAP: Readonly<{ readonly "--expo-ui-background": "surfaceSunken"; readonly "--expo-ui-foreground": "text"; readonly "--expo-ui-gray-200":...` |
| `TRON_NATIVE_METRICS` | const | `const TRON_NATIVE_METRICS: readonly [ "shape.borderWidth", "density", "motion.fastMs", "motion.standardMs" ];` |
| `TRON_THEME_TOKENS` | const | `const TRON_THEME_TOKENS: { readonly colors: { readonly primary: "--color-primary"; readonly onPrimary: "--color-on-primary"; readonly surfaceRaised: "--color...` |
| `TronTheme` | interface | `interface TronTheme { readonly colors: TronThemeColors & TronThemeColorAliases; readonly shape: TronThemeShape; readonly density: "comfortable" \| "compact" \|...` |
| `TronThemeColorAliases` | interface | `interface TronThemeColorAliases { readonly surface: string; readonly foreground: string; readonly muted: string; readonly background: string; }` |
| `TronThemeColors` | interface | `interface TronThemeColors { readonly primary: string; readonly onPrimary: string; readonly surfaceRaised: string; readonly surfaceSunken: string; readonly bo...` |
| `TronThemeInput` | interface | `interface TronThemeInput { readonly colors: Partial<TronThemeColors> & Partial<TronThemeColorAliases>; readonly shape: Partial<TronThemeShape> & { readonly c...` |
| `TronThemeOverrides` | interface | `interface TronThemeOverrides { readonly colors?: Partial<TronThemeColors> & Partial<TronThemeColorAliases>; readonly shape?: Partial<TronThemeShape>; readonl...` |
| `TronThemeShape` | interface | `interface TronThemeShape { readonly controlRadius: number; readonly cardRadius: number; readonly borderWidth: number; readonly surfaceRadius: number; }` |
| `createTronTheme` | function | `function createTronTheme(base: TronTheme \| TronThemeInput, overrides?: TronThemeOverrides): TronTheme;` |
| `expoUiCssVariables` | function | `function expoUiCssVariables(theme: TronTheme): Readonly<Record<string, string>>;` |
| `themeCssVariables` | function | `function themeCssVariables(theme: TronTheme): Readonly<Record<string, string>>;` |
| `validateTheme` | function | `function validateTheme(theme: TronThemeInput): TronTheme;` |
<!-- generated:end props -->

## Variants

<!-- generated:begin variants source=docs/api-signatures.json -->
none
<!-- generated:end variants -->

## States

<!-- generated:begin states source=docs/api-signatures.json -->
_Not documented._
<!-- generated:end states -->

## A11y

<!-- generated:begin a11y source=packages/core/src/theme.ts -->
_Not documented._
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
_Not documented._
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
