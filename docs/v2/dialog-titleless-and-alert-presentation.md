# Dialog names, close actions and modal routes

DVNT needs a panel for content that carries its own heading or uses no visible
heading, such as a preview. The person still needs to hear what opened and
find a way out without a mouse or an outside tap. A destructive confirmation
has a different job. It should interrupt the active task, keep the underlying
route in place and start on the safe action.

## Design references

Mobbin did not return reference results. These published controls and guidelines
provided the manual review.

| Control | Reference | Pattern |
| --- | --- | --- |
| Dialog | [React Spectrum Dialog](https://react-spectrum.adobe.com/react-spectrum/Dialog.html) | A dialog without a heading needs a caller-supplied accessible name. |
| Dialog | [Primer Dialog](https://primer.style/product/components/dialog/) | Keep an explicit close affordance in the header instead of making dismissal depend on an outside click. |
| Dialog | [Material 3 dialogs](https://m3.material.io/components/dialogs/guidelines) | Keep actions reachable when content scrolls or wraps. |
| AlertDialog | [Apple HIG Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts) | Keep the native alert and use a verb for each action. |
| AlertDialog | [Radix Alert Dialog](https://www.radix-ui.com/primitives/docs/components/alert-dialog) | Treat confirmation as a blocking decision with its own name and description. |
| AlertDialog | [React Spectrum AlertDialog](https://react-spectrum.adobe.com/react-spectrum/AlertDialog.html) | Keep the destructive intent distinct from a safe Cancel action. |

## Use Dialog without a title

Give the panel an accessible name even when the title is omitted. Existing
titled dialogs still take their name from the title by default. Pass both
`title` and `accessibilityLabel` if they need to differ. A controlled dialog can wait for its title data while
closed, then supply the title when it opens. A titleless form must provide a name.

The exported `DialogProps` type now represents both forms as a union. Compose
your own props with `type MyProps = DialogProps & { /* additions */ }` rather
than extending it with a TypeScript interface.

```tsx
import { Dialog } from "@nyc-tron/ui/components/overlays/Dialog";

<Dialog
  open={inspectorOpen}
  onOpenChange={setInspectorOpen}
  accessibilityLabel="Document settings"
  showCloseButton
  closeButtonLabel="Close settings"
>
  <DocumentSettings />
</Dialog>
```

The close action is off by default to preserve existing layouts. It uses the
existing secondary Button recipe with a 44-point minimum target and inherits
the panel's `unstyled` choice. It wraps with long heading or action text.
The existing sizes (400, 560 and 720 points) and scrolling body stay in place.
An explicit Close action reports `onDismiss("action")` before requesting
`onOpenChange(false)`. Setting `dismissible={false}` blocks implicit closure
but leaves the explicit action available. `busy` disables both.

The panel, heading, description and button use the existing surface, text,
border and focus tokens. This change adds no raw colors. It retains the existing
panel spacing and size scale, rather than changing token definitions in a
behavior fix. No new motion is introduced.

## Present AlertDialog from an iOS modal route

Mount the alert in the modal route's own view tree. The app can keep
confirmation state in a shared store, so any route can request it while the
active route still owns the presenter.

The installed Expo UI SDK 58.0.28 code attaches SwiftUI's `.alert` modifier to
`AlertView.triggerContent` in `ios/Alert/Alert.swift`. The public `AlertProps`
in `src/swift-ui/Alert/index.tsx` has no presentation-controller selection.
The React Native 0.88.1 fallback also does not offer a topmost-controller
override. `RCTModalHostViewComponentView.presentViewController` in
`React/Fabric/Mounting/ComponentViews/Modal/RCTModalHostViewComponentView.mm`
presents from the mounted view's `reactViewController`. An absolute
position, z-index or root-level JS portal does not create a new native
presentation owner. The global iOS root-mount case remains open.

For a single confirmation declared at the app root, route its rendered
component to the active presentation owner with the existing Portal exports:

```tsx
import { AlertDialog } from "@nyc-tron/ui/components/overlays/AlertDialog";
import {
  Portal, PortalHost, PortalProvider,
} from "@nyc-tron/ui/components/overlays/Portal";

const confirmations = "confirmations";

function RootLayout() {
  const pending = useDraftConfirmation(state => state.pending);

  return (
    <PortalProvider>
      <AppNavigator />
      <PortalHost name={confirmations} fill={false} />
      <Portal host={confirmations}>
        <AlertDialog
          open={pending !== null}
          onOpenChange={open => { if (!open) clearDraftConfirmation(); }}
          onConfirm={() => { if (pending) deleteDraft(pending.id); }}
          title="Delete this draft?"
          confirmLabel="Delete draft"
          tone="danger"
        />
      </Portal>
    </PortalProvider>
  );
}

function FullScreenDraftRoute({ presentationReady }: { presentationReady: boolean }) {
  return (
    <>
      <DraftScreen onDeleteRequest={requestDraftConfirmation} />
      {presentationReady && <PortalHost name={confirmations} fill={false} />}
    </>
  );
}
```

Keep both hosts under the same `PortalProvider`. The last registered host of
that name renders the confirmation. These hosts can stay inline (`fill={false}`)
because the OS or the web Modal supplies the presentation layer. When the route
host unregisters, the root host takes over. Portaled content gets context from
its destination. A host switch remounts the alert, so queue requests during
navigation and close any
route-owned confirmation before removing its host. Drive `presentationReady`
from the active route's native presentation lifecycle. A mounted background
screen should not register a host, and a focus event alone does not prove
the transition has finished.

The Chromium route-portal fixture asserts the confirmation receives the modal
route host's context, creates one alert, cancels once, and leaves the route in
place. After the route host unregisters, it checks the same root request uses
the root host and still produces one alert and one Cancel. This verifies JS
ownership and browser semantics only.

To verify on an iOS simulator, use the packed library in an Expo Router app.
Open a `fullScreenModal` route and request a destructive confirmation from
inside it. Compare the unwrapped root control, the direct route-local control,
and the named Portal control declared at the root but rendered by the route.
For each, check whether the alert appears above the route, reads its name and
actions in VoiceOver, runs Cancel once, leaves the
route open and can reopen. Repeat with custom children to exercise the RN
Modal fallback. No iOS simulator or native screen reader was available for
this change.

## Browser review

The Chromium tests check the titleless panel's accessible name and description,
Tab and Shift+Tab wrapping, Enter activation, focus restoration, the rendered
44 by 44 minimum target, busy dismissal protection, the heading override and nested keyboard containment.
A held Escape key closes only the active modal when released. The parent
remains open and receives focus back at the child opener.
The modal-stack scenario checks that a root-mounted web confirmation puts
focus on Cancel and returns to the existing modal after it closes. That does
not reproduce the iOS native presentation problem.

For the fixture's palette, heading and description contrast against the panel
are 17.79:1 and 6.16:1 in light, and 13.83:1 and 7.14:1 in dark. The test checks
the rendered colors against 4.5:1. High contrast, native text scaling, RTL and
native assistive technology remain unverified. On native, a titleless panel
supplies a separate accessible heading element without making the surrounding
panel one combined focus target. The native fixture proves only the resulting
React element props. VoiceOver and TalkBack still need to verify the name is
announced and that child controls remain reachable. The explicit action and title
sit separately so a screen with a custom heading doesn't need a second heading,
while the more consequential AlertDialog retains its visible question.
