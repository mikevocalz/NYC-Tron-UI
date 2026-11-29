---
name: "Portal"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/overlays/Portal"
tier: 2
docs: "generated"
platforms: []
category: "overlay"
tokens: []
registryDependencies: []
a11yStatus: "unverified"
---

# Portal

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/overlays/Portal.tsx -->
Sends `children` to the named `PortalHost`.
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/overlays/Portal.tsx -->
- Package: @nyc-tron/ui
- Peers: react, react-native
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/overlays/Portal
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { Portal, PortalProvider, PortalHost } from "@/components/nyc-tron/ui/components/overlays/Portal";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { Portal, PortalProvider, PortalHost } from "@nyc-tron/ui/components/overlays/Portal";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/overlays/Portal.tsx -->
| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `host` | `string` | `"root"` | no | Name of the `PortalHost` to draw into. |
| `children` | `ReactNode` | not recorded | no |  |

### PortalProvider

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `store` | `PortalStore<ReactNode>` | not recorded | no | A store to share; created once per provider when omitted. |
| `children` | `ReactNode` | not recorded | no |  |

### PortalHost

Extends: `Omit<ViewProps, "children">`

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `ref` | `Ref<ComponentRef<typeof View>>` | not recorded | no |  |
| `name` | `string` | `"root"` | no | Host name that portals target. |
| `fill` | `boolean` | `true` | no | Cover the parent with an absolutely positioned layer that lets touches through where nothing is drawn. Set false to lay the host out inline. |
| `className` | `string` | not recorded | no |  |
| `unstyled` | `boolean` | not recorded | no | Accepted for API consistency. The host has no default visual classes, so it changes nothing. |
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

<!-- generated:begin a11y source=packages/ui/src/components/overlays/Portal.tsx -->
_Not documented._
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
```tsx example=Portal
import { Portal } from "@/components/nyc-tron/ui/components/overlays/Portal";

export function Example() {
  return <Portal />;
}
```
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
