---
name: "LocalPointerModule"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/gestures/local-pointer"
tier: 2
docs: "generated"
platforms: []
category: "primitive"
tokens: []
registryDependencies: []
a11yStatus: "unverified"
---

# LocalPointerModule

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/gestures/local-pointer.ts -->
_Not documented._
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/gestures/local-pointer.ts -->
- Package: @nyc-tron/ui
- Peers: react, react-native
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/gestures/local-pointer
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { localPointerConfig } from "@/components/nyc-tron/ui/components/gestures/local-pointer";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { localPointerConfig } from "@nyc-tron/ui/components/gestures/local-pointer";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/gestures/local-pointer.ts -->
No component props. This module exports functions, types or constants.

### Exports

| Name | Kind | Signature |
|---|---|---|
| `LocalPoint` | interface | `interface LocalPoint { readonly x: number; readonly y: number; readonly pressure?: number; }` |
| `LocalPointerHandlers` | interface | `interface LocalPointerHandlers { readonly disabled?: boolean; onBegin(point: LocalPoint): void; onMove(point: LocalPoint): void; onRelease(point: LocalPoint)...` |
| `localPointerConfig` | function | `function localPointerConfig(latest: Latest): PanResponderCallbacks;` |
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

<!-- generated:begin a11y source=packages/ui/src/components/gestures/local-pointer.ts -->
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
