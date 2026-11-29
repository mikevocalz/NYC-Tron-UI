---
name: "Checkbox"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/forms/Checkbox"
tier: 2
docs: "generated"
platforms: ["ios", "android", "web", "qnx"]
category: "primitive"
tokens: ["color.danger", "color.focus", "color.onPrimary", "color.primary", "color.surfaceRaised", "color.text", "color.textMuted", "radius.control"]
registryDependencies: []
a11yStatus: "unverified"
---

# Checkbox

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/forms/Checkbox.kit.tsx,packages/ui/src/components/forms/Checkbox.native.tsx,packages/ui/src/components/forms/Checkbox.tsx,packages/ui/src/components/forms/Checkbox.types.ts -->
A checkbox drawn with views (no icon font): a box with a check or a dash.
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/forms/Checkbox.kit.tsx,packages/ui/src/components/forms/Checkbox.native.tsx,packages/ui/src/components/forms/Checkbox.tsx,packages/ui/src/components/forms/Checkbox.types.ts -->
- Package: @nyc-tron/ui
- Peers: @expo/ui, react, react-native
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/forms/Checkbox
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { Checkbox } from "@/components/nyc-tron/ui/components/forms/Checkbox";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { Checkbox } from "@nyc-tron/ui/components/forms/Checkbox";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/forms/Checkbox.kit.tsx,packages/ui/src/components/forms/Checkbox.native.tsx,packages/ui/src/components/forms/Checkbox.tsx,packages/ui/src/components/forms/Checkbox.types.ts -->
Extends: `Omit<PressableProps, "children" | "disabled" | "onPress" | "style">`

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `ref` | `Ref<ComponentRef<typeof View>>` | not recorded | no | The outer view that holds the row and the error line (kit: the pressable row). |
| `checked` | `CheckedState` | not recorded | yes | `"indeterminate"` draws a dash and is announced as mixed (a parent of partly checked items). |
| `onCheckedChange` | `(next: boolean) => void` | not recorded | yes | Called with the next value; indeterminate and unchecked both go to `true`. |
| `label` | `string` | not recorded | no | Visible name next to the box. Give this or `accessibilityLabel`; neither throws. |
| `description` | `string` | not recorded | no | Secondary line under the label, read as the control's hint/description. |
| `error` | `string` | not recorded | no | Error message. When set it is shown under the row as a polite live region and attached to the control (web `aria-describedby` and `aria-invalid`, iOS hint), so the error is never shown by color alone. The kit also turns the box border `danger`. |
| `disabled` | `boolean` | not recorded | no |  |
| `colorScheme` | `"light" \| "dark"` | not recorded | no | Expo UI: appearance for the SwiftUI/Compose subtree. Omit to follow the system. |
| `color` | `ColorValue` | not recorded | no | Expo UI: explicit control color, passed as the `Host` `seedColor`. Omit for the platform default on native and the app's `--color-primary` on web. Kit: ignored (the box uses `bg-primary`). |
| `style` | `StyleProp<ViewStyle>` | not recorded | no | Outer view style (wraps the row and the error line). |
| `className` | `string` | not recorded | no | Outer view classes. |
| `rowClassName` | `string` | not recorded | no | Row classes (control plus label column). |
| `boxClassName` | `string` | not recorded | no | Kit only. |
| `markClassName` | `string` | not recorded | no | Kit: border color classes for the check and dash. |
| `labelClassName` | `string` | not recorded | no | Label text classes. |
| `descriptionClassName` | `string` | not recorded | no | Description text classes. |
| `errorClassName` | `string` | not recorded | no | Error line classes (every implementation renders the error as RN text). |
| `unstyled` | `boolean` | not recorded | no | No default visual classes on the kit parts (row, texts, kit box). |
<!-- generated:end props -->

## Variants

<!-- generated:begin variants source=docs/api-signatures.json -->
none
<!-- generated:end variants -->

## States

<!-- generated:begin states source=docs/api-signatures.json -->
| State | How it is set |
|---|---|
| `checked` | `checked` prop, type `CheckedState` |
| `error` | `error` prop, type `string` |
| `disabled` | `disabled` prop, type `boolean` |
<!-- generated:end states -->

## A11y

<!-- generated:begin a11y source=packages/ui/src/components/forms/Checkbox.kit.tsx,packages/ui/src/components/forms/Checkbox.native.tsx,packages/ui/src/components/forms/Checkbox.tsx,packages/ui/src/components/forms/Checkbox.types.ts -->
- `accessibilityHint`: set from an expression
- `accessibilityLabel`: set from an expression
- `accessibilityLiveRegion`: "polite"
- `accessibilityRole`: "checkbox"
- `accessibilityState`: set from an expression
- `aria-checked`: "mixed"
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
_Not documented._
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
