---
name: "Textarea"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/forms/Textarea"
tier: 2
docs: "generated"
platforms: ["ios", "android", "web", "qnx"]
category: "primitive"
tokens: ["color.border", "color.danger", "color.focus", "color.surfaceSunken", "color.text", "color.textMuted", "radius.control"]
registryDependencies: ["@nyc-tron/forms/Field"]
a11yStatus: "unverified"
---

# Textarea

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/forms/Textarea.kit.tsx,packages/ui/src/components/forms/Textarea.native.tsx,packages/ui/src/components/forms/Textarea.shared.tsx,packages/ui/src/components/forms/Textarea.tsx,packages/ui/src/components/forms/Textarea.types.ts -->
Multi-line text input on a React Native `TextInput` (kit implementation for hosts without Expo UI: QNX, Marathon).
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/forms/Textarea.kit.tsx,packages/ui/src/components/forms/Textarea.native.tsx,packages/ui/src/components/forms/Textarea.shared.tsx,packages/ui/src/components/forms/Textarea.tsx,packages/ui/src/components/forms/Textarea.types.ts -->
- Package: @nyc-tron/ui
- Peers: @expo/ui, react, react-native
- Requires: @nyc-tron/forms/Field

### Registry install

```sh
npx shadcn@latest add @nyc-tron/forms/Textarea
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { Textarea } from "@/components/nyc-tron/ui/components/forms/Textarea";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { Textarea } from "@nyc-tron/ui/components/forms/Textarea";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/forms/Textarea.kit.tsx,packages/ui/src/components/forms/Textarea.native.tsx,packages/ui/src/components/forms/Textarea.shared.tsx,packages/ui/src/components/forms/Textarea.tsx,packages/ui/src/components/forms/Textarea.types.ts -->
Extends: `Omit<TextInputProps, "multiline" | "numberOfLines" | "onFocus" | "onBlur">`

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `onFocus` | `(event?: Parameters<NonNullable<TextInputProps["onFocus"]>>[0]) => void` | not recorded | no | Both. The field gained focus. Kit: called with the React Native focus event. Expo UI forks: the OS fields report focus without an event, so it is called with no argument. |
| `onBlur` | `(event?: Parameters<NonNullable<TextInputProps["onBlur"]>>[0]) => void` | not recorded | no | Both. The field lost focus. Kit: called with the blur event. Expo UI forks: called with no argument. |
| `rows` | `number` | `4` | no | Both. Fixed visible rows. Cannot be combined with `minRows`/`maxRows`. |
| `minRows` | `number` | `1 when only maxRows is set` | no | Both. Auto-grow: start at this many rows. |
| `maxRows` | `number` | `100 when only minRows is set` | no | Both. Auto-grow: stop growing and scroll at this many rows. |
| `maxLength` | `number` | not recorded | no | Both. Hard character limit; the platform truncates as the person types. |
| `showCount` | `boolean` | not recorded | no | Both. Shows a character counter under the field. With `maxLength` it counts what is left. |
| `countThreshold` | `number` | `10% of maxLength, between 5 and 20` | no | Both. Remaining characters at which the counter starts announcing politely. |
| `countLabel` | `(state: CounterState) => string` | not recorded | no | Both. Counter wording, for other languages. Return words, not only digits. |
| `invalid` | `boolean` | not recorded | no | Both. Marks the value as wrong. Inside a Field this follows the Field's error. |
| `disabled` | `boolean` | not recorded | no | Both. Same as `editable={false}`. Inside a Field this follows the Field. |
| `lineHeight` | `number` | `24` | no | Web and kit. Line height the row math assumes, before font scaling. Match the app's text class. |
| `inset` | `number` | `24 on the universal web field; 18 on the styled kit, 0 unstyled` | no | Web and kit. Block-axis padding plus border, for the row math. |
| `colorScheme` | `"light" \| "dark"` | not recorded | no | Expo UI. Color scheme for the `Host` subtree. Defaults to the system's. |
| `className` | `string` | not recorded | no | Both. Root container class (the RN wrapper around the field and counter). |
| `inputClassName` | `string` | not recorded | no | Kit only. Class for the TextInput; the Expo UI fields take no class. |
| `counterClassName` | `string` | not recorded | no | Both. Class for the counter text (the counter is kit Text on both forks). |
| `unstyled` | `boolean` | not recorded | no | Both. No default visual classes on the kit parts; Expo UI fields keep their own look (iOS drops the rounded border). |
| `ref` | `Ref<ComponentRef<typeof TextInput>>` | not recorded | no | Kit: the TextInput. Expo UI: a handle with `focus`, `blur`, `clear` and `isFocused` only. |
<!-- generated:end props -->

## Variants

<!-- generated:begin variants source=docs/api-signatures.json -->
none
<!-- generated:end variants -->

## States

<!-- generated:begin states source=docs/api-signatures.json -->
| State | How it is set |
|---|---|
| `invalid` | `invalid` prop, type `boolean` |
| `disabled` | `disabled` prop, type `boolean` |
<!-- generated:end states -->

## A11y

<!-- generated:begin a11y source=packages/ui/src/components/forms/Textarea.kit.tsx,packages/ui/src/components/forms/Textarea.native.tsx,packages/ui/src/components/forms/Textarea.shared.tsx,packages/ui/src/components/forms/Textarea.tsx,packages/ui/src/components/forms/Textarea.types.ts -->
- `accessibilityLabel`: set from an expression
- `accessibilityLiveRegion`: set from an expression
- `accessibilityState`: set from an expression
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
```tsx example=Textarea
import { Textarea } from "@/components/nyc-tron/ui/components/forms/Textarea";

export function Example() {
  return <Textarea />;
}
```
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
