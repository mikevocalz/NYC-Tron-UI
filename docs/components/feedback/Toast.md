---
name: "Toast"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/feedback/Toast"
tier: 2
docs: "generated"
platforms: ["ios", "android", "web"]
category: "feedback"
tokens: ["color.border", "color.danger", "color.focus", "color.info", "color.success", "color.surfaceRaised", "color.surfaceSunken", "color.text", "color.textMuted", "radius.card", "radius.control"]
registryDependencies: ["@nyc-tron/Button"]
a11yStatus: "unverified"
---

# Toast

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/feedback/Toast.native.tsx,packages/ui/src/components/feedback/Toast.shared.tsx,packages/ui/src/components/feedback/Toast.types.ts,packages/ui/src/components/feedback/Toast.web.tsx -->
Presentational toast card: drawn status mark, title, optional description, one action and a 44pt close control.
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/feedback/Toast.native.tsx,packages/ui/src/components/feedback/Toast.shared.tsx,packages/ui/src/components/feedback/Toast.types.ts,packages/ui/src/components/feedback/Toast.web.tsx -->
- Package: @nyc-tron/ui
- Peers: @expo/ui, react, react-native
- Requires: @nyc-tron/Button

### Registry install

```sh
npx shadcn@latest add @nyc-tron/feedback/Toast
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { Toast, ToastViewport, ToastProvider } from "@/components/nyc-tron/ui/components/feedback/Toast";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { Toast, ToastViewport, ToastProvider } from "@nyc-tron/ui/components/feedback/Toast";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/feedback/Toast.native.tsx,packages/ui/src/components/feedback/Toast.shared.tsx,packages/ui/src/components/feedback/Toast.types.ts,packages/ui/src/components/feedback/Toast.web.tsx -->
Extends: `Omit<ViewProps, "children" | "role">`

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `ref` | `Ref<ComponentRef<typeof View>>` | not recorded | no |  |
| `tone` | `ToastTone` | `"info"` | no | Border and drawn mark; the title carries the meaning in words. |
| `title` | `string` | not recorded | yes | One sentence naming what happened. |
| `description` | `string` | not recorded | no |  |
| `action` | `ToastAction` | not recorded | no | One action, drawn as a secondary button under the copy. |
| `onDismiss` | `() => void` | not recorded | no | Shows a 44pt close control. |
| `dismissLabel` | `string` | ``Dismiss ${title}`` | no | Screen-reader name of the close control. |
| `live` | `ToastLive \| "off"` | `"status"` | no | `status` (polite) or `alert` (assertive) live region on the card. `off` when a parent region announces it, as `ToastViewport` does. |
| `icon` | `ReactNode` | not recorded | no | Replaces the drawn status mark. |
| `className` | `string` | not recorded | no |  |
| `titleClassName` | `string` | not recorded | no |  |
| `descriptionClassName` | `string` | not recorded | no |  |
| `actionClassName` | `string` | not recorded | no |  |
| `unstyled` | `boolean` | not recorded | no | No default visual classes; the app supplies the full recipe. |

### ToastViewport

Extends: `Omit<ViewProps, "children">`

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `placement` | `ToastPlacement` | `"bottom"` | no | Screen edge the toasts sit on (both). |
| `insets` | `ToastInsets` | not recorded | no | Added to the 12pt edge padding and 16pt side padding (both). |
| `label` | `string` | `"Notifications"` | no | Name of the notification landmark on web. |
| `className` | `string` | not recorded | no | Kit viewport only. |
| `toastClassName` | `string` | not recorded | no | Kit viewport only: passed to each card. |
| `unstyled` | `boolean` | not recorded | no | Kit viewport only. |
| `colorScheme` | `"light" \| "dark"` | not recorded | no | Android only: appearance for the Compose snackbar host. Omit to follow the system. |

### ToastProvider

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `children` | `ReactNode` | not recorded | no |  |
| `store` | `ToastStore` | not recorded | no | An app-owned store from `createToastStore`. When set, the three store options below are ignored. |
| `maxVisible` | `number` | `3` | no | Read once, when the provider creates its store. |
| `maxQueued` | `number` | `50` | no | Read once. |
| `defaultDuration` | `number` | `5000` | no | Read once, in milliseconds. |
| `viewport` | `boolean` | `true` | no | Renders a `ToastViewport` after the children. Pass false to place one yourself. |
| `placement` | `ToastPlacement` | not recorded | no |  |
| `insets` | `ToastInsets` | not recorded | no |  |
| `viewportProps` | `Omit<ToastViewportProps, "placement" \| "insets">` | not recorded | no | Other props for the built-in viewport. |
| `persistForScreenReader` | `boolean` | `true` | no | Holds every timer while a screen reader is running, so toasts stay until dismissed (WCAG 2.2.1). |
<!-- generated:end props -->

## Variants

<!-- generated:begin variants source=docs/api-signatures.json -->
### tone

| Value | Effect |
|---|---|
| `info` |  |
| `success` |  |
| `danger` |  |
| `neutral` |  |
<!-- generated:end variants -->

## States

<!-- generated:begin states source=docs/api-signatures.json -->
_Not documented._
<!-- generated:end states -->

## A11y

<!-- generated:begin a11y source=packages/ui/src/components/feedback/Toast.native.tsx,packages/ui/src/components/feedback/Toast.shared.tsx,packages/ui/src/components/feedback/Toast.types.ts,packages/ui/src/components/feedback/Toast.web.tsx -->
- `accessibilityLabel`: set from an expression
- `accessibilityLiveRegion`: "assertive", "polite"
- `accessibilityRole`: "button"
- `aria-label`: set from an expression
- `role`: "alert", "region", "status"
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
```tsx example=Toast
import { Toast } from "@/components/nyc-tron/ui/components/feedback/Toast";

export function Example() {
  return <Toast title="" />;
}
```
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
