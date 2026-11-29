---
name: "Dialog"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/overlays/Dialog"
tier: 2
docs: "generated"
platforms: ["ios", "android", "web"]
category: "overlay"
tokens: ["color.border", "color.surfaceRaised", "color.surfaceSunken", "color.text", "color.textMuted", "radius.card"]
registryDependencies: []
a11yStatus: "unverified"
---

# Dialog

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/overlays/Dialog.native.tsx,packages/ui/src/components/overlays/Dialog.types.ts,packages/ui/src/components/overlays/Dialog.web.tsx -->
iOS: @expo/ui's universal `BottomSheet` (a SwiftUI sheet sized to its content), the way NYC-MON presents its sheets.
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/overlays/Dialog.native.tsx,packages/ui/src/components/overlays/Dialog.types.ts,packages/ui/src/components/overlays/Dialog.web.tsx -->
- Package: @nyc-tron/ui
- Peers: @expo/ui, react, react-native
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/overlays/Dialog
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { Dialog } from "@/components/nyc-tron/ui/components/overlays/Dialog";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { Dialog } from "@nyc-tron/ui/components/overlays/Dialog";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/overlays/Dialog.native.tsx,packages/ui/src/components/overlays/Dialog.types.ts,packages/ui/src/components/overlays/Dialog.web.tsx -->
| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `ref` | `Ref<ComponentRef<typeof View>>` | not recorded | no | The panel (the element with role="dialog"). |
| `open` | `boolean` | not recorded | yes |  |
| `onOpenChange` | `(open: boolean) => void` | not recorded | yes | Called with `false` when a close request is allowed. The app owns `open`. |
| `title` | `string` | not recorded | yes | Rendered as the dialog's heading and used as its accessible name. Say what the dialog is for. |
| `description` | `string` | not recorded | no | One or two sentences under the title, read with it as the dialog's description. |
| `children` | `ReactNode` | not recorded | no | Body. Scrolls when the dialog is taller than the screen. |
| `footer` | `ReactNode` | not recorded | no | Actions row (Buttons), aligned to the end edge and wrapping on narrow screens. |
| `dismissible` | `boolean` | `true` | no | Escape, the Android back button and the backdrop close the dialog. |
| `closeOnBackdrop` | `boolean` | `dismissible` | no | The backdrop closes the dialog. Only applies while `dismissible`. |
| `busy` | `boolean` | `false` | no | Work is running: nothing closes the dialog and the panel reports busy. |
| `size` | `DialogSize` | `"md"` | no | Panel max width: sm 400, md 560, lg 720 points. Full width below that. |
| `initialFocusRef` | `RefObject<{ focus?: () => void; } \| null>` | not recorded | no | Web: element that takes keyboard focus on open. Defaults to the first focusable control, then the panel. iOS and Android move focus into the dialog themselves. |
| `onDismiss` | `(reason: DialogDismissReason) => void` | not recorded | no | Called with the reason before `onOpenChange(false)` for every allowed close request. |
| `safeAreaInsets` | `DialogInsets` | not recorded | no | Web and kit fallback: safe-area insets from the app's safe-area provider. NYC-Tron adds no dependency for them; without insets the frame keeps a 24pt gutter, which can sit under a notch on a dialog tall enough to reach the top. iOS sheets and Compose dialogs keep clear of system bars themselves. |
| `reduceMotion` | `boolean` | not recorded | no | Web: overrides the system reduce-motion setting. iOS and Android follow the system setting. |
| `backdropLabel` | `string` | `"Close dialog"` | no | Web: screen-reader name of the backdrop when it closes the dialog. |
| `role` | `"dialog" \| "alertdialog"` | `"dialog"` | no | Web: "alertdialog" for a dialog that interrupts with a decision. Used by AlertDialog. |
| `testID` | `string` | not recorded | no |  |
| `className` | `string` | not recorded | no | Web: the full-screen frame that centres the panel. |
| `overlayClassName` | `string` | not recorded | no | Web: the backdrop. Default recipe `bg-surface-sunken`, drawn at 80% opacity. iOS and Android draw their own scrim. |
| `contentClassName` | `string` | not recorded | no | The panel. |
| `titleClassName` | `string` | not recorded | no |  |
| `descriptionClassName` | `string` | not recorded | no |  |
| `bodyClassName` | `string` | not recorded | no | The scrolling body around `children`. |
| `footerClassName` | `string` | not recorded | no |  |
| `unstyled` | `boolean` | not recorded | no | No default visual classes on the RN panel; the app supplies the full recipe. Layout, sizing and a11y stay. |
| `colorScheme` | `"light" \| "dark"` | not recorded | no | iOS and Android: appearance of the native presentation. Omit to follow the system. |
<!-- generated:end props -->

## Variants

<!-- generated:begin variants source=docs/api-signatures.json -->
### size

| Value | Effect |
|---|---|
| `sm` |  |
| `md` |  |
| `lg` |  |
<!-- generated:end variants -->

## States

<!-- generated:begin states source=docs/api-signatures.json -->
| State | How it is set |
|---|---|
| `busy` | `busy` prop, type `boolean` |
<!-- generated:end states -->

## A11y

<!-- generated:begin a11y source=packages/ui/src/components/overlays/Dialog.native.tsx,packages/ui/src/components/overlays/Dialog.types.ts,packages/ui/src/components/overlays/Dialog.web.tsx -->
- `accessibilityLabel`: set from an expression
- `accessibilityRole`: "header"
- `accessibilityState`: set from an expression
- `aria-hidden`: set from an expression
- `aria-labelledby`: set from an expression
- `aria-level`: set from an expression
- `role`: "dialog", "heading"
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
```tsx example=Dialog
import { Dialog } from "@/components/nyc-tron/ui/components/overlays/Dialog";

export function Example() {
  return <Dialog open={false} onOpenChange={() => {}} title="" />;
}
```
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
