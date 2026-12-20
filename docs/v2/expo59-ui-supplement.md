# Expo 59 UI leaf qualification

The packed kitchen sink mounts Button, Card, TextField, NavigationRail and NavigationShell. None calls Expo UI. Its existing receipts do not establish that an Expo UI-backed leaf works on SDK 59, even when Expo UI autolinks and the kitchen app builds. Every kitchen-sink run includes the SDK 59 probe. It shares those installed tarballs and does not change the existing receipt schema.

The fixture uses the published UI subpaths for Switch, Checkbox, RadioGroup, OptionPicker, Textarea, Spinner, ProgressBar, CircularProgress, ToastProvider and its viewport, Dialog, AlertDialog, Sheet, and Lightbox. The package root intentionally does not export these leaves. Both runs use those same direct leaf imports, with the surrounding Button selected through the public direct or root import. The native flows assert state after using the controls, invoke the toast's action, and check that the overlays disappear after closing. They ask for the spinner's Expo UI label, the linear bar's Expo UI label on iOS and its updated content description on Android. CircularProgress hides its inner native gauge from accessibility. That case checks the RN wrapper and owning value, not its gauge or pixels. Native Lightbox checks gallery position and dismissal, not decoded pixels. The web flow checks checked states, rendered progress values and decoding of the locally bundled gallery image. The platform-specific web and iOS fallbacks remain those of the archived package, so this probe cannot show that all three platforms use the same host.

The candidate installs the packed Core and UI package bytes. Expo and Expo UI are 59.0.0, React Native is 0.89.1, and Nitro is the pinned `.141` nightly. The existing test-only overrides and platform Nitro patches remain in force. The fixture uses the existing installed declarations. Expo UI 59 keeps the same package subpaths as 58.0.28, but there are native implementation changes, including SwiftUI Alert's move to `requireExpoUIView`/ `withModifiers` and Android dependency changes. That makes renderer execution necessary.

On Android and iOS the workflow builds and installs the existing kitchen app first. The supplemental Maestro cases execute on that same target and write a separate report under `proof/expo59-ui`. On iOS the supplemental flow is bound to the exact simulator UDID independently observed by the baseline JUnit report. A browser result is not a native result, and successful native automation is not screen-reader speech or hardware proof.

The kitchen does not install Expo Controls, Native Controls, Native Charts, Native Navigation, Hardware Keys, Platform Services, Reserved Regions, or any spatial adapter. They need their own packed compile and runtime fixtures. A core/UI pass is not an ABI claim for those packages. See the [native adapter checks](expo59-adapter-qualification.md) for the four packages under test.

## Local result

The fixture passed installed declarations and exported with Metro for web, Android, and iOS using the Core and UI archives identified at `9c19e18a`. Neither package's source changed between that candidate and the qualification harness base at `5537e446`. Chromium passed the 13 direct leaf paths with both base import modes, and the original packed web proof passed all 124 assertions on the same export. These results establish the rendered browser behavior and native JavaScript resolution. They do not establish native compilation or execution of the new Maestro cases.

## UI peer range

UI declares `@expo/ui ^59.0.0` as an optional peer and has no direct Expo
peer. Check the packed archives on SDK 59 whenever the range changes.
