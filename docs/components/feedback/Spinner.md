---
name: "Spinner"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/feedback/Spinner"
tier: 2
docs: "generated"
platforms: ["ios", "android", "web"]
category: "feedback"
tokens: []
registryDependencies: []
a11yStatus: "unverified"
---

# Spinner

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/feedback/Spinner.native.tsx,packages/ui/src/components/feedback/Spinner.types.ts,packages/ui/src/components/feedback/Spinner.web.tsx -->
Indeterminate busy mark on the OS indicator: SwiftUI `ProgressView` (circular) on iOS, Material 3 `CircularProgressIndicator` on Android, both from `@expo/ui`.
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/feedback/Spinner.native.tsx,packages/ui/src/components/feedback/Spinner.types.ts,packages/ui/src/components/feedback/Spinner.web.tsx -->
- Package: @nyc-tron/ui
- Peers: @expo/ui, react, react-native
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/feedback/Spinner
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { Spinner } from "@/components/nyc-tron/ui/components/feedback/Spinner";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { Spinner } from "@nyc-tron/ui/components/feedback/Spinner";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/feedback/Spinner.native.tsx,packages/ui/src/components/feedback/Spinner.types.ts,packages/ui/src/components/feedback/Spinner.web.tsx -->
Extends: `Omit<ViewProps, "children" | "role" | "accessibilityRole">`

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `ref` | `Ref<ComponentRef<typeof View>>` | not recorded | no | web: the `ActivityIndicator` host. native: the RN wrapper around the Expo UI host. |
| `size` | `SpinnerSize` | `"md"` | no | web: sm is the small indicator drawn at 80%, md the platform small one, lg the platform large one. native: SwiftUI control size small/regular/large; Compose 20/32/48dp. |
| `label` | `string` | `"Loading"` | no | What is loading, read by screen readers (both forks). Overridden by `accessibilityLabel`. |
| `color` | `string` | not recorded | no | Indicator color (both forks). React Native's `ActivityIndicator`, its web build and the Expo UI indicators draw with a color value, not with CSS text color, so a `text-*` class does not tint them. Leave unset to use the platform default (SwiftUI and Compose follow the system or Host theme). |
| `colorClassName` | `string` | not recorded | no | web only: forwarded to Uniwind's ActivityIndicator color mapping (e.g. an `accent-*` class); plain React Native ignores it. |
| `colorScheme` | `"light" \| "dark"` | not recorded | no | native only: appearance for the Expo UI subtree. Omit to follow the system. |
| `className` | `string` | not recorded | no | web: on the indicator. native: on the RN wrapper. |
| `unstyled` | `boolean` | not recorded | no | The spinner ships no visual classes of its own in either fork; kept for API symmetry. |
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
_Not documented._
<!-- generated:end states -->

## A11y

<!-- generated:begin a11y source=packages/ui/src/components/feedback/Spinner.native.tsx,packages/ui/src/components/feedback/Spinner.types.ts,packages/ui/src/components/feedback/Spinner.web.tsx -->
- `accessibilityLabel`: set from an expression
- `accessibilityRole`: "progressbar"
- `accessibilityState`: set from an expression
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
```tsx example=Spinner
import { Spinner } from "@/components/nyc-tron/ui/components/feedback/Spinner";

export function Example() {
  return <Spinner />;
}
```
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
