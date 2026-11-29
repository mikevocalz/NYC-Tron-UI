---
name: "Field"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/forms/Field"
tier: 2
docs: "generated"
platforms: ["web"]
category: "primitive"
tokens: ["color.text", "color.textMuted"]
registryDependencies: ["@nyc-tron/feedback/ErrorMessage"]
a11yStatus: "unverified"
---

# Field

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/forms/Field.tsx -->
Label, description and error around one control, with ids wired so the label names the control and the description and error describe it (`aria-labelledby` / `aria-describedby` on web, `accessibilityLabelledBy` and `accessibilityHint` on native).
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/forms/Field.tsx -->
- Package: @nyc-tron/ui
- Peers: react, react-native
- Requires: @nyc-tron/feedback/ErrorMessage

### Registry install

```sh
npx shadcn@latest add @nyc-tron/forms/Field
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { Field, Label, HelperText } from "@/components/nyc-tron/ui/components/forms/Field";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { Field, Label, HelperText } from "@nyc-tron/ui/components/forms/Field";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/forms/Field.tsx -->
Extends: `Omit<ViewProps, "children">`

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `label` | `string` | not recorded | yes | Visible name of the control. |
| `children` | `ReactNode \| ((field: FieldRenderProps) => ReactNode)` | not recorded | yes | The control. Controls that read {@linkcode useField} (Textarea) wire themselves; for any other control use the render prop and spread `controlProps`. |
| `description` | `string` | not recorded | no | Help text that stays visible: a format, a limit or a consequence. |
| `error` | `string` | not recorded | no | What is wrong and how to fix it. Sets `invalid` unless `invalid` is given. |
| `required` | `boolean` | not recorded | no |  |
| `disabled` | `boolean` | not recorded | no |  |
| `invalid` | `boolean` | not recorded | no | Invalid without an error message, for example while an error is shown elsewhere. |
| `id` | `string` | not recorded | no | Base id for the control and its parts. Defaults to a React `useId()` value. |
| `requiredText` | `string` | `"required"` | no | Word spoken for the required mark. |
| `errorPrefix` | `string` | `"Error:"` | no | Spoken before the error in the native hint. |
| `className` | `string` | not recorded | no |  |
| `labelClassName` | `string` | not recorded | no |  |
| `descriptionClassName` | `string` | not recorded | no |  |
| `errorClassName` | `string` | not recorded | no |  |
| `unstyled` | `boolean` | not recorded | no | No default visual classes; the app supplies the full recipe. |
| `ref` | `Ref<ComponentRef<typeof View>>` | not recorded | no |  |

### Label

Extends: `Omit<TextProps, "children">`

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `children` | `ReactNode` | not recorded | yes |  |
| `nativeID` | `string` | not recorded | no | Id other elements point at with `accessibilityLabelledBy` / `aria-labelledby`. |
| `required` | `boolean` | not recorded | no | Draws a "*" and adds the required word to the spoken name. |
| `requiredText` | `string` | `"required"` | no | Word spoken for the required mark. |
| `disabled` | `boolean` | not recorded | no | Dims the label to match a disabled control. |
| `className` | `string` | not recorded | no |  |
| `requiredClassName` | `string` | not recorded | no | Class for the "*" mark. |
| `unstyled` | `boolean` | not recorded | no | No default visual classes; the app supplies the full recipe. |
| `ref` | `Ref<ComponentRef<typeof Text>>` | not recorded | no |  |

### HelperText

| Name | Type | Default | Required | Description |
|---|---|---|---|---|
| `children` | `string` | not recorded | no | One or two sentences. Nothing renders when empty. |
| `tone` | `"default" \| "error"` | `"default"` | no | `error` uses the danger token, a drawn "!" mark and a polite live region. |
| `nativeID` | `string` | not recorded | no | Id a control lists in `aria-describedby`. |
| `testID` | `string` | not recorded | no |  |
| `className` | `string` | not recorded | no |  |
| `textClassName` | `string` | not recorded | no | Class for the text itself (error tone; the default tone styles its only Text with `className`). |
| `unstyled` | `boolean` | not recorded | no | No default visual classes; the app supplies the full recipe. |
| `ref` | `Ref<ComponentRef<typeof View>>` | not recorded | no |  |
<!-- generated:end props -->

## Variants

<!-- generated:begin variants source=docs/api-signatures.json -->
none
<!-- generated:end variants -->

## States

<!-- generated:begin states source=docs/api-signatures.json -->
| State | How it is set |
|---|---|
| `error` | `error` prop, type `string` |
| `disabled` | `disabled` prop, type `boolean` |
| `invalid` | `invalid` prop, type `boolean` |
<!-- generated:end states -->

## A11y

<!-- generated:begin a11y source=packages/ui/src/components/forms/Field.tsx -->
- `accessibilityLabel`: set from an expression
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
_Not documented._
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
