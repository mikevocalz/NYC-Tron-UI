---
name: "Switch"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/forms/Switch"
tier: 2
docs: "generated"
platforms: ["ios", "android", "web", "qnx"]
category: "primitive"
tokens: ["color.border", "color.focus", "color.onPrimary", "color.primary", "color.surfaceRaised", "color.surfaceSunken", "color.text", "color.textMuted", "radius.control"]
registryDependencies: []
a11yStatus: "unverified"
---

# Switch

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/forms/Switch.kit.tsx,packages/ui/src/components/forms/Switch.native.tsx,packages/ui/src/components/forms/Switch.tsx,packages/ui/src/components/forms/Switch.types.ts -->
On/off control that takes effect immediately (a setting, not a form field waiting for Submit).
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/forms/Switch.kit.tsx,packages/ui/src/components/forms/Switch.native.tsx,packages/ui/src/components/forms/Switch.tsx,packages/ui/src/components/forms/Switch.types.ts -->
- Package: @nyc-tron/ui
- Peers: @expo/ui, react, react-native
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/forms/Switch
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { Switch } from "@/components/nyc-tron/ui/components/forms/Switch";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { Switch } from "@nyc-tron/ui/components/forms/Switch";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/forms/Switch.kit.tsx,packages/ui/src/components/forms/Switch.native.tsx,packages/ui/src/components/forms/Switch.tsx,packages/ui/src/components/forms/Switch.types.ts -->
Extends: `Omit<PressableProps, "children" | "disabled" | "onPress" | "style">`

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `ref` | `Ref<ComponentRef<typeof View>>` | not recorded | no | The outer row view (kit: the pressable row). |
| `value` | `boolean` | not recorded | yes | Whether the switch is on. The app owns this value. |
| `onValueChange` | `(next: boolean) => void` | not recorded | yes | Called with the new value after a press, Space or Enter (Enter: kit only). |
| `label` | `string` | not recorded | no | Visible name, drawn at the start of the row; a tap on it toggles. Give this or `accessibilityLabel`; a switch with neither throws. |
| `size` | `SwitchSize` | `"md"` | no | Kit: `md` is a 48 x 28 track, `sm` 36 x 20; both keep a 44pt target. Validated everywhere. |
| `disabled` | `boolean` | not recorded | no |  |
| `animationMs` | `number` | `150` | no | Kit: thumb slide length in ms, 0 to 1000; reduced motion makes it instant. Validated everywhere. |
| `colorScheme` | `"light" \| "dark"` | not recorded | no | Expo UI: appearance for the SwiftUI/Compose subtree. Omit to follow the system. |
| `color` | `ColorValue` | not recorded | no | Expo UI: explicit control color, passed as the `Host` `seedColor` (iOS tint, an Android Material 3 palette seeded from it, the web primary scale). Omit for the platform default on native and the app's `--color-primary` on web. Kit: ignored (the track uses `bg-primary`). |
| `style` | `StyleProp<ViewStyle>` | not recorded | no | Outer row style. |
| `className` | `string` | not recorded | no | Outer row classes. |
| `trackClassName` | `string` | not recorded | no | Kit only. |
| `thumbClassName` | `string` | not recorded | no | Kit only. |
| `labelClassName` | `string` | not recorded | no | Label text classes. |
| `unstyled` | `boolean` | not recorded | no | No default visual classes on the kit parts (label, row); geometry and the 44pt target stay. |
<!-- generated:end props -->

## Variants

<!-- generated:begin variants source=docs/api-signatures.json -->
### size

| Value | Effect |
|---|---|
| `sm` |  |
| `md` |  |
<!-- generated:end variants -->

## States

<!-- generated:begin states source=docs/api-signatures.json -->
| State | How it is set |
|---|---|
| `disabled` | `disabled` prop, type `boolean` |
<!-- generated:end states -->

## A11y

<!-- generated:begin a11y source=packages/ui/src/components/forms/Switch.kit.tsx,packages/ui/src/components/forms/Switch.native.tsx,packages/ui/src/components/forms/Switch.tsx,packages/ui/src/components/forms/Switch.types.ts -->
- `accessibilityLabel`: set from an expression
- `accessibilityRole`: "switch"
- `accessibilityState`: set from an expression
- `aria-checked`: set from an expression
- `role`: "switch"
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
```tsx example=Switch
import { Switch } from "@/components/nyc-tron/ui/components/forms/Switch";

export function Example() {
  return <Switch value={false} onValueChange={() => {}} />;
}
```
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
