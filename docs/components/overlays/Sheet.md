---
name: "Sheet"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/overlays/Sheet"
tier: 2
docs: "generated"
platforms: ["ios", "web"]
category: "overlay"
tokens: ["color.focus", "color.surfaceRaised", "color.surfaceSunken", "color.text", "radius.control"]
registryDependencies: []
a11yStatus: "unverified"
---

# Sheet

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/overlays/Sheet.tsx,packages/ui/src/components/overlays/Sheet.types.ts -->
Bottom sheet on @expo/ui's universal `BottomSheet` on every platform, the way NYC-MON presents its sheets: a SwiftUI sheet on iOS, a Material 3 `ModalBottomSheet` on Android and an HTML `<dialog>` that slides up on web.
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/overlays/Sheet.tsx,packages/ui/src/components/overlays/Sheet.types.ts -->
- Package: @nyc-tron/ui
- Peers: @expo/ui, react, react-native
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/overlays/Sheet
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { Sheet } from "@/components/nyc-tron/ui/components/overlays/Sheet";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { Sheet } from "@nyc-tron/ui/components/overlays/Sheet";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/overlays/Sheet.tsx,packages/ui/src/components/overlays/Sheet.types.ts -->
| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `ref` | `Ref<ComponentRef<typeof View>>` | not recorded | no | The content root inside the sheet. |
| `open` | `boolean` | not recorded | yes |  |
| `onOpenChange` | `(open: boolean) => void` | not recorded | yes | Called with `false` for the close button and every allowed system close. The app owns `open`. |
| `title` | `string` | not recorded | yes | The sheet's heading and its accessible name. Required. |
| `children` | `ReactNode` | not recorded | no |  |
| `snapPoints` | `readonly SheetSnapPoint[]` | not recorded | no | Heights the sheet can rest at, dragged between with the grabber. Omit to size the sheet to its content. See {@linkcode SheetSnapPoint}. |
| `dismissible` | `boolean` | `true` | no | Swipe-down, the backdrop, Escape and the Android back button close the sheet. When `false` only the close button does, and the grabber is hidden. |
| `closeLabel` | `string` | not recorded | yes | Accessible name of the close button, in the app's language. Required. |
| `closeIcon` | `ReactNode` | not recorded | no | Glyph for the close button. Defaults to a drawn cross in `text` color. |
| `colorScheme` | `"light" \| "dark"` | not recorded | no | Expo UI: color scheme of the native sheet. Omit to follow the system. |
| `testID` | `string` | not recorded | no |  |
| `className` | `string` | not recorded | no | The content root (inside the platform sheet chrome). |
| `headerClassName` | `string` | not recorded | no |  |
| `titleClassName` | `string` | not recorded | no |  |
| `closeClassName` | `string` | not recorded | no |  |
| `bodyClassName` | `string` | not recorded | no | The scrolling body around `children`. |
| `unstyled` | `boolean` | not recorded | no | No default visual classes on the content; layout, 44pt targets and a11y stay. |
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

<!-- generated:begin a11y source=packages/ui/src/components/overlays/Sheet.tsx,packages/ui/src/components/overlays/Sheet.types.ts -->
- `accessibilityLabel`: set from an expression
- `accessibilityRole`: "button", "header"
- `aria-label`: set from an expression
- `aria-level`: set from an expression
- `role`: "heading"
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
```tsx example=Sheet
import { Sheet } from "@/components/nyc-tron/ui/components/overlays/Sheet";

export function Example() {
  return <Sheet open={false} onOpenChange={() => {}} title="" closeLabel="" />;
}
```
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
