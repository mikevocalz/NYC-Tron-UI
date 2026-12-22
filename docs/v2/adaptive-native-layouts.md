# Adaptive layouts, native navigation and input

Baseline: NYC-Tron main f3cf985c694392edd51d41556fb926bec0910da8. Target: v2/nitro-ui-port.

## What ships

`@nyc-tron/nitro-layouts` (`packages/nitro-ui/layouts`) is the NitroUI host for the existing layout rules. It draws them with NitroUI 0.3.0 views and binds native code through Nitro v1 HybridObjects. The rules themselves stay in `@nyc-tron/core`: `resolvePanePlan` places panes and `resolveNavigationShell` picks the shell. The React Native and Expo packages (`@nyc-tron/panes`, `reserved-regions`, `native-navigation`, `hardware-keys`) are unchanged and remain the adapters for Expo SDK 58 apps.

| Export | What it does |
| --- | --- |
| `AdaptivePaneHost` | Master, detail and inspector from `resolvePanePlan`. All three stay mounted; folding, resizing and posture changes only move frames. Panes never cross a separating hinge. A compact master overlay, an inspector sheet, or an inspector overlay as wide as the detail pane hides the covered pane from screen readers and takes focus. `onLayoutChange(layout).dismissTarget` names the layer Back should close. |
| `NavigationShell` | Bottom tabs on an ordinary phone, a rail on the physical right edge for foldables, tablets and headsets (also in RTL and on a folded cover once the app has seen the fold), a left drawer on Windows and a sidebar on macOS. `selectedKey` and `onSelect` belong to the app's router; the shell stores no selection. |
| `useReservedRegions` / `ReservedRegions` | iOS 27.1 `UIView.reservedRegions` (division and occlusion) and Android Jetpack WindowManager `FoldingFeature`s, ported from `@nyc-tron/reserved-regions`. Both platforms push changes. |
| `useHardwareKeyboard` / `HardwareKeys` | A `KeyboardMap` from `@nyc-tron/ui` dispatched through UIKeyCommands on iOS (listed in the iPad Command-key overlay) and unhandled-key listeners on Android 9+, ported from `@nyc-tron/hardware-keys`. |
| `AccessibleView` | A NitroUI container with label, role (`region`, `button`, `tab`, `header`), selection, hidden subtree, modal focus, activate and escape actions. NitroUI 0.3.0's `View` exposes none of these. |
| `useWindowGeometry`, `ContentFrameContext` | Root size and safe area from the NitroUI view controller; the shell's content frame in window space, which the pane host uses for fold coordinates. |

Colors come from the app's `TronTheme` through `TronNitroThemeContext`; without one the layouts use Tron's neutral presets.

## Host decision

NitroUI runs its own Hermes runtime and reconciler and mounts UIKit and Android views directly (see #98). It is a separate app target, not something to mount inside Expo/Fabric. This package therefore lives beside the RNW and AppKit desktop archives, outside the fourteen-package release inventory under `packages/*`, and no Expo package imports it. It declares `nitro.json` with `environment: "bare"` so `nitro-ui prepare` discovers it, generates its bindings, links its Swift package and compiles its Kotlin into the NitroUI runtime library.

The layouts package builds against NitroUI 0.7.0 (`nitro-ui-renderer` and `nitro-ui-runtime`) and pins `nitro-core` and `nitrogen` to `1.0.0-nightly.145.g8bde43445887`. NitroUI 0.7.0 still depends on `1.0.0-alpha.nightly.137`, so the workspace and the consumer script override both packages to `.145`. The measurements below cover earlier builds on NitroUI 0.3.0 and have not been rerun on 0.7.0.

## Evidence (2026-12-03)

Consumer: `tooling/v2/layouts-consumer/create.sh <packs> <dir>` scaffolds a NitroUI 0.3.0 app with `create-nitro-ui`, installs `@nyc-tron/core`, `@nyc-tron/ui` (from `node tooling/pack-release.mjs --packages core,ui`) and `@nyc-tron/nitro-layouts` (`pnpm pack`) as tarballs, and typechecks. Its `src/` keeps the route and pane state in an app store above every layout wrapper. Screenshots are in `/Volumes/QNX/work/tron-v2-evidence/layouts/` on the build Mac.

| Check | Where | Result |
| --- | --- | --- |
| Unit rules (`tests/layout-models.test.mjs`, 22 tests) | Node, CI | Pass |
| iOS simulator build with the packed module | `nitro-ui ios --build-only`, Xcode 27.1 | BUILD SUCCEEDED |
| Android build with the packed module | `nitro-ui android --build-only`, debug and `--release`, arm64-v8a (x86_64 for the first scaffold) | BUILD SUCCESSFUL |
| Cover panel: bottom tabs, two camera occlusions, no division | iPhone Duo simulator, iOS 27.1 | `ios-duo-01` |
| Unfold: live division region, rail on the right, master and detail tiled, draft counter kept (2) | same | `ios-duo-02`, `ios-duo-03` |
| Half-open: active division at x 456; master left of it, detail right of it | same | `ios-duo-04` |
| Inspector opens; hardware Escape (UIKeyCommand) closes it | same | `ios-duo-05` |
| Fold closed: fresh cover regions, rail kept | same | `ios-duo-06` |
| Compact master overlay is modal (detail leaves the accessibility tree); choosing a note closes it and updates the detail | same | `ios-duo-07` |
| Phone: bottom tabs, `TabWidget` roles with selection | Android emulator API 36 (`ForgeCompletion_API36`) | `android-phone-01` |
| Pixel Fold open: zero-width vertical `FoldingFeature` at x 421, rail, master and detail | Pixel Fold emulator API 36 | `android-pixelfold-01` |
| Half-open: posture `book`, panes split at the fold | same | `android-pixelfold-02` |
| Hardware Escape (`KEYCODE_ESCAPE`, unhandled-key listener) closes the inspector | same | `android-pixelfold-03` |
| Closed: rail kept on the cover display | same | `android-pixelfold-04` |
| On the `.138` contract: half-open book layout | iPhone Duo simulator, debug build | `ios-duo-08` |
| On the `.138` contract: release APK (embedded bundle), half-open book layout | Pixel Fold emulator | `android-pixelfold-05` |

The device runs found and fixed three defects: a stale iOS region read during a fold's resize, early label truncation in tabs and the rail, and a full-width inspector overlay that left the covered detail reachable by screen readers.

## Open items

- Rows `ios-duo-01` to `07` and `android-*-01` to `04` ran on `nitro-core` `.137`, NitroUI 0.3.0's own pin; `ios-duo-08` and `android-pixelfold-05` reran on `.138` with one `nitro-core` copy in the app. On `.138` the NitroUI dev launcher reported "ReferenceError: Property 'console' doesn't exist" before loading the app bundle; the app itself ran. That belongs to the #98 runtime question.
- TalkBack: argent's Android tree still lists the hidden compact master subtree (marked disabled). The view sets `IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS`; a TalkBack swipe-through on a device is still needed to confirm it is skipped. VoiceOver focus order was read from the accessibility tree, not with VoiceOver running.
- iOS reports no hinge state, so `foldPostureFromRegions` returns `flat` for UIKit regions and tabletop needs the app's `posture` prop. Android reports `halfOpened` and gives `book`.
- NitroUI 0.3.0 has no RTL layout direction and no window-level Back API outside its stack navigator; RTL is the `isRTL` prop and Back goes through `onAndroidBackPress`.
- Stylus, pointer hover, drag cancellation and menu positioning have no NitroUI 0.3.0 API to build on; they stay with the Expo adapters.
- The physical iPhone 17 Pro acceptance pass and a real foldable (Pixel Fold or Galaxy Z Fold) are still to run.

Skills used (revisions): nitro-ui `cff4f408201368e60381b47317b1f5a7aec60d9f` (`nitro-ui-migrate-react-native`, `nitro-ui-native-code`, `nitro-ui-missing-api`), Margelo react-native-skills `d774c5108c38ecf33dd9ecef5c55ee699ce268d0` (`build-nitro-modules`, `api-design`), plus local `build-nitro-modules` (with its Nitro v1 reference), `swift`, `kotlin`, `systematic-debugging`, `argent-device-interact` and `no-ai-slop`.

## Required review

Read [AGENTS](../../AGENTS.md), [NYC-Tron skill](../../skills/nyc-tron-ui/SKILL.md), [native feel](../EXACT_NATIVE_FEEL.md) and [no-ai-slop](https://github.com/mikevocalz/nyc-mon/blob/5ed8cf8322c685c86dbe03f4ac7b801255d1b907/skills/no-ai-slop/SKILL.md) before editing or documenting. Use [impeccable](https://github.com/mikevocalz/nyc-mon/blob/5ed8cf8322c685c86dbe03f4ac7b801255d1b907/skills/impeccable/SKILL.md) for visual and interaction review, [expo-design-system](https://github.com/expo/skills/blob/a857fb5364531d58c6e702b3398acfbf40bbaf4b/plugins/expo/skills/expo-design-system/SKILL.md) (including its native-slop reference) for design drift, and [api-design](https://github.com/mikevocalz/nyc-mon/blob/5ed8cf8322c685c86dbe03f4ac7b801255d1b907/skills/margelo/api-design/SKILL.md) for contract review. Use principal/distinguished native engineers and an independent accessibility and runtime reviewer as workstream roles. Record loaded skill revision and relevant findings with the patch. No claim of a delegated agent, compiled binary, simulator run, or device pass without evidence. No v1 release or npm publication from this branch. Keep the existing public component subpaths, behavior, app-owned tokens, state and third-party notices. General UI belongs to Tron; editor controls belong to Nitro Forge (D10).
