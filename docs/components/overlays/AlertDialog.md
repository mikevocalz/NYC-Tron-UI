---
name: "AlertDialog"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/overlays/AlertDialog"
tier: 2
docs: "generated"
platforms: ["ios", "android", "web"]
category: "overlay"
tokens: []
registryDependencies: ["@nyc-tron/Button", "@nyc-tron/overlays/Dialog"]
a11yStatus: "unverified"
---

# AlertDialog

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/overlays/AlertDialog.native.tsx,packages/ui/src/components/overlays/AlertDialog.types.ts,packages/ui/src/components/overlays/AlertDialog.web.tsx -->
iOS: SwiftUI `Alert` from @expo/ui.
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/overlays/AlertDialog.native.tsx,packages/ui/src/components/overlays/AlertDialog.types.ts,packages/ui/src/components/overlays/AlertDialog.web.tsx -->
- Package: @nyc-tron/ui
- Peers: @expo/ui, react, react-native
- Requires: @nyc-tron/Button, @nyc-tron/overlays/Dialog

### Registry install

```sh
npx shadcn@latest add @nyc-tron/overlays/AlertDialog
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { AlertDialog } from "@/components/nyc-tron/ui/components/overlays/AlertDialog";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { AlertDialog } from "@nyc-tron/ui/components/overlays/AlertDialog";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/overlays/AlertDialog.native.tsx,packages/ui/src/components/overlays/AlertDialog.types.ts,packages/ui/src/components/overlays/AlertDialog.web.tsx -->
| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `ref` | `Ref<ComponentRef<typeof View>>` | not recorded | no | Kit: the panel (the element with role="alertdialog"). |
| `open` | `boolean` | not recorded | yes |  |
| `onOpenChange` | `(open: boolean) => void` | not recorded | yes | Called with `false` after Cancel, a dismissal, or Confirm when `closeOnConfirm`. The app owns `open`. |
| `title` | `string` | not recorded | yes | The question, as the dialog's heading and accessible name. |
| `description` | `string` | not recorded | no | What happens if the person confirms. |
| `children` | `ReactNode` | not recorded | no | Kit only: extra content, such as a list of affected items. Passing it uses the kit dialog on iOS and Android. |
| `confirmLabel` | `string` | not recorded | yes | The confirm button's label: the action as a verb ("Delete files"). Required, so it is never "OK". |
| `cancelLabel` | `string` | `"Cancel"` | no |  |
| `onConfirm` | `() => void` | not recorded | yes |  |
| `onCancel` | `() => void` | not recorded | no | Called for Cancel and for every allowed dismissal (Escape, back, tap outside). |
| `tone` | `AlertDialogTone` | `"default"` | no | "danger" draws a danger confirm button (SwiftUI destructive role, Material error color) and starts focus on Cancel. |
| `busy` | `boolean` | `false` | no | Work is running: Confirm shows loading, Cancel is disabled and nothing closes the dialog. iOS shows the kit dialog while busy. |
| `closeOnConfirm` | `boolean` | `true` | no | Close after Confirm. Set false to keep the dialog open while `busy`, then close it yourself. iOS then uses the kit dialog, because a SwiftUI alert closes on every button press. |
| `dismissible` | `boolean` | `true` | no | Escape and the Android back button cancel. |
| `closeOnBackdrop` | `boolean` | `false` | no | A tap outside cancels. Off by default so a stray tap never answers the question. |
| `size` | `DialogSize` | `"sm"` | no | Kit: panel max width. |
| `testID` | `string` | not recorded | no |  |
| `className` | `string` | not recorded | no | Kit: the full-screen frame. |
| `overlayClassName` | `string` | not recorded | no | Kit: the backdrop. |
| `contentClassName` | `string` | not recorded | no | Kit: the panel. |
| `titleClassName` | `string` | not recorded | no | Kit: the title. |
| `descriptionClassName` | `string` | not recorded | no | Kit: the description. |
| `footerClassName` | `string` | not recorded | no | Kit: the actions row. |
| `unstyled` | `boolean` | not recorded | no | Kit: no default visual classes on the panel and buttons. |
| `colorScheme` | `"light" \| "dark"` | not recorded | no | iOS and Android: appearance of the native presentation. Omit to follow the system. |
<!-- generated:end props -->

## Variants

<!-- generated:begin variants source=docs/api-signatures.json -->
### tone

| Value | Effect |
|---|---|
| `default` |  |
| `danger` |  |
<!-- generated:end variants -->

## States

<!-- generated:begin states source=docs/api-signatures.json -->
| State | How it is set |
|---|---|
| `busy` | `busy` prop, type `boolean` |
<!-- generated:end states -->

## A11y

<!-- generated:begin a11y source=packages/ui/src/components/overlays/AlertDialog.native.tsx,packages/ui/src/components/overlays/AlertDialog.types.ts,packages/ui/src/components/overlays/AlertDialog.web.tsx -->
- `role`: "alertdialog", "cancel"
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
```tsx example=AlertDialog
import { AlertDialog } from "@/components/nyc-tron/ui/components/overlays/AlertDialog";

export function Example() {
  return <AlertDialog open={false} onOpenChange={() => {}} title="" confirmLabel="" onConfirm={() => {}} />;
}
```
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
