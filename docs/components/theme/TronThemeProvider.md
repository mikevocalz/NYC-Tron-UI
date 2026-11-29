---
name: "TronThemeProvider"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/theme/TronThemeProvider"
tier: 2
docs: "generated"
platforms: ["ios", "android", "web"]
category: "primitive"
tokens: []
registryDependencies: []
a11yStatus: "unverified"
---

# TronThemeProvider

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/theme/TronThemeProvider.native.tsx,packages/ui/src/components/theme/TronThemeProvider.shared.tsx,packages/ui/src/components/theme/TronThemeProvider.types.ts,packages/ui/src/components/theme/TronThemeProvider.web.tsx -->
Optional theme provider (iOS and Android build).
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/theme/TronThemeProvider.native.tsx,packages/ui/src/components/theme/TronThemeProvider.shared.tsx,packages/ui/src/components/theme/TronThemeProvider.types.ts,packages/ui/src/components/theme/TronThemeProvider.web.tsx -->
- Package: @nyc-tron/ui
- Peers: @nyc-tron/core, react, react-native, uniwind
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/theme/TronThemeProvider
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { TronThemeProvider } from "@/components/nyc-tron/ui/components/theme/TronThemeProvider";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { TronThemeProvider } from "@nyc-tron/ui/components/theme/TronThemeProvider";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/theme/TronThemeProvider.native.tsx,packages/ui/src/components/theme/TronThemeProvider.shared.tsx,packages/ui/src/components/theme/TronThemeProvider.types.ts,packages/ui/src/components/theme/TronThemeProvider.web.tsx -->
| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `theme` | `TronTheme` | ``tronLightTheme`, or `tronDarkTheme` when the resolved scheme is dark` | no | The theme for the subtree. Build one with `createTronTheme` from `@nyc-tron/core/theme`. When set it is used as-is in every appearance; pick a light or dark theme yourself if you have both. |
| `colorScheme` | `TronColorSchemePreference` | `"system"` | no | Which default theme to use when `theme` is unset. `system` follows React Native's `useColorScheme()`. Also reported as `colorScheme` by `useTronTheme()`. |
| `children` | `ReactNode` | not recorded | no |  |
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

<!-- generated:begin a11y source=packages/ui/src/components/theme/TronThemeProvider.native.tsx,packages/ui/src/components/theme/TronThemeProvider.shared.tsx,packages/ui/src/components/theme/TronThemeProvider.types.ts,packages/ui/src/components/theme/TronThemeProvider.web.tsx -->
_Not documented._
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
```tsx example=TronThemeProvider
import { TronThemeProvider } from "@/components/nyc-tron/ui/components/theme/TronThemeProvider";

export function Example() {
  return <TronThemeProvider />;
}
```
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
