---
name: "TronModule"
namespace: "@nyc-tron"
subpath: "@nyc-tron/core/presets/tron"
tier: 2
docs: "generated"
platforms: []
category: "primitive"
tokens: ["border.1"]
registryDependencies: []
a11yStatus: "unverified"
---

# TronModule

## Purpose

<!-- generated:begin purpose source=packages/core/src/presets/tron.ts -->
_Not documented._
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/core/package.json,packages/core/src/presets/tron.ts -->
- Package: @nyc-tron/core
- Peers: none
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/core/presets/tron
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { tronDarkTheme, tronLightTheme, tronThemeStylesheet } from "@/lib/nyc-tron/core/presets/tron";`

### Tarball install

Install @nyc-tron/core from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { tronDarkTheme, tronLightTheme, tronThemeStylesheet } from "@nyc-tron/core/presets/tron";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/core/src/presets/tron.ts -->
No component props. This module exports functions, types or constants.

### Exports

| Name | Kind | Signature |
|---|---|---|
| `tronDarkTheme` | const | `const tronDarkTheme: TronTheme;` |
| `tronLightTheme` | const | `const tronLightTheme: TronTheme;` |
| `tronThemeStylesheet` | function | `function tronThemeStylesheet(light?: TronTheme, dark?: TronTheme): string;` |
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

<!-- generated:begin a11y source=packages/core/src/presets/tron.ts -->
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
