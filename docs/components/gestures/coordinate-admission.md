---
name: "CoordinateAdmissionModule"
namespace: "@nyc-tron"
subpath: "@nyc-tron/ui/components/gestures/coordinate-admission"
tier: 2
docs: "generated"
platforms: []
category: "primitive"
tokens: []
registryDependencies: []
a11yStatus: "unverified"
---

# CoordinateAdmissionModule

## Purpose

<!-- generated:begin purpose source=packages/ui/src/components/gestures/coordinate-admission.ts -->
Coordinate changes consume active gestures without replacing native views.
<!-- generated:end purpose -->

## Install

<!-- generated:begin install source=docs/api-signatures.json,packages/ui/package.json,packages/ui/src/components/gestures/coordinate-admission.ts -->
- Package: @nyc-tron/ui
- Peers: react, react-native
- Requires: none

### Registry install

```sh
npx shadcn@latest add @nyc-tron/gestures/coordinate-admission
```

After a registry install, import from the installed path. `shadcn add` rewrites the `@/components` and `@/lib` prefixes to the aliases in the app's `components.json`.
- Import: `import { createCoordinateAdmission, createCoordinatePreviewOwner, createMeasuredCoordinateOwner, finishCoordinateEdit } from "@/components/nyc-tron/ui/components/gestures/coordinate-admission";`

### Tarball install

Install @nyc-tron/ui from the release tarball (README, "Installing from a release"), then import from the package:
- Import: `import { createCoordinateAdmission, createCoordinatePreviewOwner, createMeasuredCoordinateOwner, finishCoordinateEdit } from "@nyc-tron/ui/components/gestures/coordinate-admission";`
<!-- generated:end install -->

## Props

<!-- generated:begin props source=docs/api-signatures.json,packages/ui/src/components/gestures/coordinate-admission.ts -->
No component props. This module exports functions, types or constants.

### Exports

| Name | Kind | Signature |
|---|---|---|
| `createCoordinateAdmission` | function | `function createCoordinateAdmission(): { admit(next: string): void; invalidate(expected: string): void; ready(expected: string): boolean; begin(expected: stri...` |
| `createCoordinatePreviewOwner` | function | `function createCoordinatePreviewOwner<T>(): { clear: (expected?: string) => void; publish(boundary: string, notify: (value: T \| null) => void, value: T): voi...` |
| `createMeasuredCoordinateOwner` | function | `function createMeasuredCoordinateOwner(): { admit(next: string): void; invalidate(expected: string): void; measure(expected: string, width: number): number \|...` |
| `finishCoordinateEdit` | function | `function finishCoordinateEdit<T>(current: () => boolean, update: () => T \| undefined, clear: () => void, commit: (result: T) => unknown): unknown;` |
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

<!-- generated:begin a11y source=packages/ui/src/components/gestures/coordinate-admission.ts -->
_Not documented._
<!-- generated:end a11y -->

## Example

<!-- generated:begin example source=docs/api-signatures.json -->
_Not documented._
<!-- generated:end example -->

## Do/Don't

<!-- generated:begin dont source=docs/agent-native/doc-template.md -->
_Not documented._
<!-- generated:end dont -->
