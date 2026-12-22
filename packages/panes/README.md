# @nyc-tron/panes

Independent, themeable Master/Detail/Inspector host, using
`@nyc-tron/core/pane-plan`. The host preserves mounted child identities
during window resizing, fold/unfold and inspector overlays; it does not own
Expo Router, selected records or media/call/XR sessions.

**Hardware features:** always supply `container` as the actual measured
pane host in window-relative logical units when passing native `features`.
Do not pass the app's whole display bounds to a nested pane.
Features are reported, never guessed. Multiple hinges and zero-width
separating folds are handled by `@nyc-tron/core/folds`.

**Regions from the device:** pass `regions` from `useReservedRegions()` in
`@nyc-tron/reserved-regions` instead of `features`. Division regions become
fold features, and a half-opened separating fold sets `posture` (tabletop or
book) unless you pass `posture`. Camera occlusion regions stay out unless
`includeOcclusions` is set. This package does not import the hook, so a pane
host with no native fold module installs nothing native:

```tsx
import { useReservedRegions } from "@nyc-tron/reserved-regions";

const regions = useReservedRegions();
<AdaptivePaneHost {...panes} container={actualMeasuredPaneWindowRect} regions={regions} />
```

**Navigation:** this is a content-pane package, not a shell. An Android
foldable/tablet/headset keeps its physical-right navigation rail even if
this host renders only one content pane; Windows may use a left native
NavigationView; web has its existing header and compact bottom tabs.

```tsx
import { AdaptivePaneHost } from "@nyc-tron/panes/AdaptivePaneHost";

<AdaptivePaneHost
  master={<LessonList />}
  detail={<LessonDetail />}
  inspector={<LessonInspector />}
  masterConfig={{present:true,minWidth:220,preferredWidth:320}}
  detailConfig={{minWidth:440}}
  inspectorConfig={{minWidth:240,preferredWidth:310}}
  inspectorOpen={inspectorOpen}
  masterOpenOnCompact={showMaster}
  onDismissMaster={hideMaster}
  onDismissInspector={hideInspector}
  container={actualMeasuredPaneWindowRect}
  features={reportedWindowFeatures}
/>
```

**Production gates:** app-level keyboard/focus overlay behavior, native
Android/iOS/Windows/macOS compilation, Surface Duo hardware book/tabletop
and RTL acceptance, and actual XR rendering remain unverified.

## Expo Router SplitView

Use the dedicated subpath in an Expo SDK 59 app with expo-router 59,
react-native-screens 5.0.0-beta.2 or newer, expo-screen-orientation 59
and react-native-safe-area-context 5. Rebuild the native client.
These peers are optional for apps using only the inline hosts.

Put one navigator at the root or beneath a Slot. Its Content marker
configures the active file route. A second Column adds a supplementary
sidebar. Keep screen selection in the router. With stackIntegration,
the content layout must render ExperimentalStack at its root.

```tsx
import { SplitView, type SplitHostCommands } from "@nyc-tron/panes/SplitView";
import { useRef, useState } from "react";
import { Button, Text } from "react-native";

export default function Layout() {
  const ref = useRef<SplitHostCommands>(null);
  const [open, setOpen] = useState(false);
  return (
    <SplitView ref={ref} topColumnForCollapsing="primary"
      showInspector={open} onInspectorHide={() => setOpen(false)}
      columnMetrics={{minimumPrimaryColumnWidth:260, minimumSecondaryColumnWidth:320}}>
      <SplitView.Column header={{title:"Directory"}}>
        <Button title="Show detail" onPress={() => ref.current?.show("secondary")} />
        <Button title="Inspect" onPress={() => setOpen(true)} />
      </SplitView.Column>
      <SplitView.Content header={{title:"Record"}} />
      <SplitView.Inspector><Text>Details</Text></SplitView.Inspector>
    </SplitView>
  );
}
```

On iOS this is the original [Expo SDK 59 navigator](https://docs.expo.dev/versions/v59.0.0/sdk/router/split-view/).
The native inspector requires iOS 26. Android uses Expo's markers and one
Slot with Tron's pane planner. Use show to focus a column and hide to remove
a sidebar. Android Back dismisses the inspector first. A wide detail shares
space with the inspector. A narrow detail uses a modal accessibility subtree
in its own usable region. Header platform options use the native screens
android and ios fields. Platform-specific toolbar appearance differs.
Pass measured container and native regions on Android as described above.
A separating hinge takes priority over overlay and displace preferences.

## Inline selection

Import AdaptiveSplitView from @nyc-tron/panes/AdaptiveSplitView for a
non-navigating list and inline Content children. This host can live inside a
detail route. Never mount another SplitView in a SplitView route.

## QNX and Marathon

The QNX and Marathon conditions resolve SplitView to the shared AdaptiveSplitView.
The host owns navigation and supplies the selected detail as a Content child or
through the detail prop. The Expo Router Slot and its navigation commands are
specific to the Expo entry. Use the AdaptiveSplitView subpath for its inline
TypeScript contract when sharing code between hosts.
