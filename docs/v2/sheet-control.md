# Sheet controls

A route planner can open its route details at half height, give a long results list the full window, and close after choosing a stop. Those are the same decisions an edit flow makes when it opens a form, brings a field above the keyboard, and dismisses after saving. The DVNT adoption report exposed the gap: a caller could describe snap points but could not ask Sheet to move to one.

## Use in a screen

`controllerRef` is available as soon as Sheet mounts. The existing `ref` still points to the content View, the same element that receives `className`, `style` and `testID`.

```tsx
import { useRef } from "react";
import { Button, TextInput } from "react-native";
import { Sheet, type SheetController } from "@nyc-tron/ui/components/overlays/Sheet";

const stops = ["half", "full"] as const;

export function RoutePlanner() {
  const sheet = useRef<SheetController>(null);

  return (
    <>
      <Button title="Plan a route" onPress={() => sheet.current?.present()} />
      <Sheet
        controllerRef={sheet}
        title="Plan a route"
        closeLabel="Close route planner"
        snapLabel="Route planner height"
        snapPoints={stops}
      >
        <TextInput accessibilityLabel="Destination" placeholder="Enter destination" />
        <Button title="Expand planner" onPress={() => sheet.current?.snapToIndex(1)} />
        <Button title="Done" onPress={() => sheet.current?.dismiss()} />
      </Sheet>
    </>
  );
}
```

Use `open={open}` and `onOpenChange={setOpen}` if the screen owns visibility. A command asks that owner to change `open`. It cannot override the value. Omit `open` for a controller-owned sheet. Set `defaultOpen` to start that instance open.

`present(index)` selects a stop when opening. No argument starts at the first configured stop or fits content if there are no stops. An invalid index returns `false` and leaves the current sheet alone. `snapToIndex(index)` returns `false` if the sheet is closed or the index is invalid. These are synchronous acceptance results, not animation completion signals. `dismissible={false}` disables system dismissal and keeps explicit dismissal available.

For ordinary content Sheet owns one ScrollView. For FlatList or another scrolling child, set `bodyMode="custom"` and give Sheet snap points. The child then owns scrolling and its inset policy. React Native's iOS ScrollView can use `automaticallyAdjustKeyboardInsets` in this mode. Web keeps the sheet within the visual viewport and brings a focused field back into view when that viewport shrinks.

## Platform mapping

- iOS uses Expo UI's SwiftUI `BottomSheet` and `presentationDetents` with selection. The system chooses the presentation width and runs the native transition. Custom heights and fractions are supported, subject to SwiftUI's available height and the space needed for the heading and Close control.
- Android uses Expo UI's Material 3 `ModalBottomSheet` in its own dialog window. `ModalBottomSheetRef.expand` and `partialExpand` move between its two anchors. Fractions and fixed heights map to the nearest estimate of partial (50%) or expanded (100%). Material 3 handles the dialog's IME insets. The operating system can still change the available anchors or allow a swipe past the requested partial stop.
- Web uses React Native Web's modal stack and focus trap. The grip, when it can resize the sheet, is a named vertical slider. Up and Down move by one visual stop, Home and End jump to the extremes, and a pointer drag targets the nearest stop. Escape or the backdrop closes a dismissible sheet. The grip and Close target are at least 44 CSS px tall. Nominal stops shorter than the header reserve room for Close. Dismissal restores focus to the opener.

If a native sheet closes while its controlled owner still supplies `open={true}`, Sheet waits for the platform dismissal to finish and presents a fresh surface. The same rule serializes close and reopen requests. Keep edits that must survive a native dismiss-and-present cycle in caller-owned state.

The Expo UI API references here come from the installed 58.0.28 source. The universal `src/universal/BottomSheet/types.ts` has no selection or controller. The native seams are `src/swift-ui/modifiers/presentationModifiers.ts#presentationDetents` and `src/jetpack-compose/ModalBottomSheet/index.tsx#ModalBottomSheetRef`. Android's `android/src/main/java/expo/modules/ui/ModalBottomSheetView.kt#ModalBottomSheetContent` leaves Material 3's window insets in effect.

## Design notes and review

The persistent heading gives the sheet an identity while changing height. Use a short task title and a contextual Close name. No empty or error copy is imposed on content. The panel paints `surface-raised` and `rounded-card`. The heading, glyph, grip, and keyboard outline use `text`, `text-muted`, and `focus`. Header padding and text size use the shared utility scale. Explicit lengths remain for the minimum target, the existing 16-point close glyph, the pointer drag threshold and dismissal distance, and the caller's custom detents. They represent interaction geometry, not hard-coded theme colors. There is no browser width breakpoint. The sheet stays within the available viewport and the web height transition is disabled when reduced motion is requested.

Three public references informed the design. Apple's sheet guidance informs keeping the title and action within one task surface. Material 3's modal bottom sheet is the reference for Android's two native anchors and backdrop. The shipped Gorhom modal controller is the migration reference for `present`, `dismiss`, and indexed snaps. The result keeps the native sheet character while offering a keyboard path on web. It does not replicate every Gorhom feature or promise identical custom heights on Android. Mobbin returned `INVALID_ARGUMENT` during reference lookup, so no Mobbin review is claimed. [Apple Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) · [Material 3 Bottom sheets](https://m3.material.io/components/bottom-sheets/guidelines) · [Gorhom modal methods](https://gorhom.dev/react-native-bottom-sheet/modal/methods)

The browser regression exercises both visibility modes, pointer and keyboard snaps, modal stacking, focus restoration, scroll content, and simulated visual-viewport shrink. Contrast checks sample rendered colors in light, dark and Chromium forced colors. Native IME behavior, modal-route stacking, screen-reader speech, and mounting under a spatial provider need their own host runs.
