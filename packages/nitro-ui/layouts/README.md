# @nyc-tron/nitro-layouts

Adaptive layouts and hardware input for [NitroUI](https://nitro-ui.com) apps:
the NYC-Tron pane planner, navigation shell policy, fold geometry and keyboard
shortcuts, rendered with NitroUI's UIKit and Android views and bound to native
code through Nitro v1.

It is the NitroUI host for the same rules the React Native packages use.
`@nyc-tron/core/pane-plan` and `@nyc-tron/core/navigation` decide where panes and
navigation go; this package only draws them. React Native and Expo apps keep
using `@nyc-tron/panes`, `@nyc-tron/reserved-regions`,
`@nyc-tron/native-navigation` and `@nyc-tron/hardware-keys`.

## Requirements

- NitroUI 0.7.0 (`nitro-ui-renderer@0.7.0`, `nitro-ui-cli@0.7.0`) on iOS 16+ and
  Android 8+ (API 26, NitroUI's floor). Hardware keys need Android 9 (API 28).
- Pin `nitro-core` and `nitrogen` to `1.0.0-nightly.145.g8bde43445887`.
  Override NitroUI 0.7.0’s transitive core pin (`1.0.0-alpha.nightly.137`)
  in the host as shown in [the example setup](../../../tooling/v2/layouts-consumer/create.sh).
  All native modules must resolve the same core.
- Fold regions on iOS need the iOS 27.1 SDK and runtime
  (`UIView.reservedRegions`). Earlier SDKs compile and report no regions.

## Install

Install the release tarballs next to `@nyc-tron/core` (and `@nyc-tron/ui` for
keyboard maps). `nitro-ui prepare` finds `nitro.json`, generates the bindings and
links the Swift package and Kotlin sources; rebuild the app afterwards.

## Use

```tsx
import { resolveNavigationShell } from "@nyc-tron/core/navigation";
import { AdaptivePaneHost, NavigationShell, useReservedRegions } from "@nyc-tron/nitro-layouts";

function Root() {
  const route = useRoute();               // the app's router stays the owner
  const regions = useReservedRegions();   // fold divisions in window space
  const shell = resolveNavigationShell({ runtime: "native", platform: "ios", family: verifiedFamily });
  return (
    <NavigationShell shell={shell} items={sections} selectedKey={route.section} onSelect={route.go}>
      <AdaptivePaneHost
        master={<List />} detail={<Record />} inspector={<Inspector />}
        masterConfig={{ present: true, minWidth: 260, preferredWidth: 300 }}
        detailConfig={{ minWidth: 300 }}
        inspectorConfig={{ minWidth: 260, preferredWidth: 300 }}
        masterOpenOnCompact={route.masterOpen} inspectorOpen={route.inspectorOpen}
        onDismissMaster={route.closeMaster} onDismissInspector={route.closeInspector}
        regions={regions}
      />
    </NavigationShell>
  );
}
```

- `AdaptivePaneHost` keeps master, detail and inspector mounted and only moves
  their frames. Panes never sit across a separating hinge. A compact master
  overlay or an inspector sheet hides the covered pane from screen readers and
  takes focus. Wire `onLayoutChange(layout).dismissTarget` to the focused
  screen's `onAndroidBackPress` so system Back closes the top pane.
- `NavigationShell` draws the shell `resolveNavigationShell` picked: bottom tabs
  on a phone, a rail on the physical right edge of foldables, tablets and
  headsets (RTL too), a left drawer on Windows, a sidebar on macOS. It never
  stores a selection; `selectedKey` comes from the router.
- `useReservedRegions()` reads `UIView.reservedRegions` on iOS 27.1 and Jetpack
  WindowManager FoldingFeatures on Android.
- `useHardwareKeyboard({ map, onCommand })` takes a `KeyboardMap` from
  `@nyc-tron/ui/components/shell/keyboard-map`. Bindings become UIKeyCommands on
  iOS (shown in the iPad Command-key overlay) and unhandled-key matches on
  Android.
- `AccessibleView` is a NitroUI container with a label, role (`region`,
  `button`, `tab`, `header`), selection, hidden subtree and modal focus. NitroUI
  0.7.0's `View` has none of these.
- Colors come from the app's `TronTheme` through `TronNitroThemeContext`, with
  Tron's neutral presets as the fallback.

## Known gaps

- NitroUI 0.7.0 has no RTL layout direction and no window-level Back API
  outside its stack navigator; RTL is passed as `isRTL` and Back goes through
  `onAndroidBackPress`.
- `accessibilityViewIsModal` and the escape gesture are iOS behaviors. On
  Android, covered panes are hidden from TalkBack instead.
- iOS posts no reserved-region change notification, and a read during a
  fold's resize returns the previous panel's regions. A hidden observer view in
  the key window re-reads them after each layout and safe-area pass instead.
