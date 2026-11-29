---
name: "ToggleA11yModule"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/forms/toggle-a11y"
tier: 2
docs: "generated"
platforms: ["web"]
category: "primitive"
tokens: []
registryDependencies: []
a11yStatus: "unverified"
---

# ToggleA11yModule

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/forms/toggle-a11y.ts -->
_Not documented._
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/forms/toggle-a11y.ts -->
- Package: @nyc-tron/ui
- Peers: react, react-native
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/forms/toggle-a11y
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { webToggleProps } from "@/components/nyc-tron/ui/components/forms/toggle-a11y";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { webToggleProps } from "@nyc-tron/ui/components/forms/toggle-a11y";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/forms/toggle-a11y.ts -->
No component props. This module exports functions, types or constants.

### Exports

| Name | Kind | Signature |
|---|---|---|
| `webToggleProps` | function | `function webToggleProps(pressed: boolean): Record<string, unknown>;` |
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

<!-- generated:begin a11y source=packages/ui/src/components/forms/toggle-a11y.ts -->
- `role`: "button"
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
_Not documented._
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
