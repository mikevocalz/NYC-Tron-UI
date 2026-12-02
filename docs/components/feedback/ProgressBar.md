---
name: "ProgressBar"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/feedback/ProgressBar"
tier: 2
docs: "generated"
platforms: ["ios", "android", "web"]
category: "feedback"
tokens: ["color.danger", "color.primary", "color.success", "color.surfaceSunken", "color.text", "color.textMuted"]
registryDependencies: []
a11yStatus: "unverified"
---

# ProgressBar

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/feedback/ProgressBar.native.tsx,packages/ui/src/components/feedback/ProgressBar.shared.tsx,packages/ui/src/components/feedback/ProgressBar.types.ts,packages/ui/src/components/feedback/ProgressBar.web.tsx -->
Linear progress on the OS bar: SwiftUI `ProgressView` (linear style) on iOS, Material 3 `LinearProgressIndicator` on Android, both from `@expo/ui`.
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/feedback/ProgressBar.native.tsx,packages/ui/src/components/feedback/ProgressBar.shared.tsx,packages/ui/src/components/feedback/ProgressBar.types.ts,packages/ui/src/components/feedback/ProgressBar.web.tsx -->
- Package: @nyc-tron/ui
- Peers: @expo/ui, react, react-native
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/feedback/ProgressBar
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { ProgressBar } from "@/components/nyc-tron/ui/components/feedback/ProgressBar";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { ProgressBar } from "@nyc-tron/ui/components/feedback/ProgressBar";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/feedback/ProgressBar.native.tsx,packages/ui/src/components/feedback/ProgressBar.shared.tsx,packages/ui/src/components/feedback/ProgressBar.types.ts,packages/ui/src/components/feedback/ProgressBar.web.tsx -->
Extends: `Omit<ViewProps, "children" | "role" | "accessibilityRole" | "accessibilityValue">`

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `ref` | `Ref<ComponentRef<typeof View>>` | not recorded | no | The root view in both forks. |
| `value` | `number` | not recorded | no | Current value in `min..max`; clamped. Leave unset (or set `indeterminate`) when the end is unknown. |
| `min` | `number` | `0` | no |  |
| `max` | `number` | `100` | no |  |
| `indeterminate` | `boolean` | not recorded | no | Shows a moving segment instead of a value, and reports busy. |
| `label` | `string` | not recorded | no | Visible label above the track (RN text in both forks), also the accessible name. |
| `showValue` | `boolean` | `false` | no | Shows the spoken value text at the end of the label row. Ignored while indeterminate. |
| `valueText` | `(value: number, context: ProgressValueContext) => string` | `whole percent, e.g. "45%"` | no | Formats the value for screen readers and `showValue`. |
| `busyText` | `string` | `"Loading"` | no | Spoken while indeterminate. |
| `tone` | `ProgressBarTone` | `"default"` | no | web: fill color `bg-primary`, `bg-success` or `bg-danger`. native: ignored, the OS tint (or `color`) is used, because app tokens are CSS variables. Never the only signal: pair a non-default tone with words in `label`. |
| `size` | `ProgressBarSize` | `"md"` | no | web: track height 4, 8 or 12 points. native: ignored (OS bar height). |
| `color` | `string` | not recorded | no | native only: indicator color for SwiftUI `tint` / Compose `color`. Leave unset for the OS tint. |
| `colorScheme` | `"light" \| "dark"` | not recorded | no | native only: appearance for the Expo UI subtree. Omit to follow the system. |
| `className` | `string` | not recorded | no | Root view in both forks. |
| `labelClassName` | `string` | not recorded | no | Visible label text in both forks. |
| `valueClassName` | `string` | not recorded | no | Visible value text in both forks. |
| `trackClassName` | `string` | not recorded | no | web only (and the native reduced-motion fallback). |
| `fillClassName` | `string` | not recorded | no | web only (and the native reduced-motion fallback). |
| `unstyled` | `boolean` | not recorded | no | Drops the default classes from the RN parts (label row in both forks; track and fill on web). |
<!-- generated:end props -->

## Variants

<!-- generated:begin variants source=docs/api-signatures.json -->
### size

| Value | Effect |
|---|---|
| `sm` |  |
| `md` |  |
| `lg` |  |

### tone

| Value | Effect |
|---|---|
| `default` |  |
| `success` |  |
| `danger` |  |
<!-- generated:end variants -->

## States

<!-- generated:begin states source=docs/api-signatures.json -->
_Not documented._
<!-- generated:end states -->

## A11y

<!-- generated:begin a11y source=packages/ui/src/components/feedback/ProgressBar.native.tsx,packages/ui/src/components/feedback/ProgressBar.shared.tsx,packages/ui/src/components/feedback/ProgressBar.types.ts,packages/ui/src/components/feedback/ProgressBar.web.tsx -->
- `accessibilityLabel`: set from an expression
- `accessibilityRole`: "progressbar"
- `accessibilityState`: set from an expression
- `accessibilityValue`: set from an expression
- `aria-valuetext`: set from an expression
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
```tsx example=ProgressBar
import { ProgressBar } from "@/components/nyc-tron/ui/components/feedback/ProgressBar";

export function Example() {
  return <ProgressBar />;
}
```
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
